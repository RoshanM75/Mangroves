import { clamp } from '../utils/geometry.js'
const stations = ['Kelang', 'Penang', 'Cendering', 'Sandakan']
const lines = (text) =>
  text
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((r) => r.split(','))
export const epoch = Date.parse('2022-11-01T00:00:00+08:00')
export function readRecords(gaugeText, weatherText, airportText) {
  const levels = lines(gaugeText),
    grid = lines(weatherText)
  const mean = stations.map((_, i) => levels.reduce((s, row) => s + Number(row[i + 1]), 0) / levels.length)
  return {
    tide: levels.map((row) => mean.map((m, i) => Number(row[i + 1]) - m)),
    weather: grid.map(([, air, rain, wind]) => ({ air: +air, rain: +rain, wind: +wind })),
    reports: lines(airportText).map(([time, , air, speed, gust, from, code]) => ({
      hour: (Date.parse(time) - epoch) / 36e5,
      air: +air,
      wind: +(gust || speed),
      gust: !!gust,
      windDir: from ? (+from + 180) % 360 : null,
      code,
    })),
  }
}
export const csvHeader =
  'hour,water,velocity,direction,wind,windDir,rain,air,temp,salinity,wave,period,waveDir'
export function parseSite(text) {
  if (text.split(/\r?\n/)[0].trim() !== csvHeader) throw Error('Use the site template header')
  const data = lines(text),
    keys = csvHeader.split(',')
  if (data.length < 2 || data.length > 9000) throw Error('Use 2–9000 observations')
  let last = -1
  return data.map((cells, i) => {
    const values = cells.map(Number)
    if (
      cells.length !== keys.length ||
      values.some(
        (v, k) =>
          !cells[k].trim() ||
          !Number.isFinite(v) ||
          v < [0, -10, 0, 0, 0, 0, 0, -10, 0, 0, 0, 1, 0][k] ||
          v > [9000, 10, 5, 360, 70, 360, 400, 55, 45, 42, 300, 30, 360][k],
      ) ||
      values[0] <= last ||
      (!i && values[0] !== 0)
    )
      throw Error('Invalid value or time at row ' + (i + 2))
    last = values[0]
    return Object.fromEntries(keys.map((k, j) => [k, values[j]]))
  })
}
function interpolate(rows, t) {
  let a = 0,
    b = rows.length - 1
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (rows[m].hour <= t) a = m
    else b = m
  }
  const f = clamp((t - rows[a].hour) / (rows[b].hour - rows[a].hour))
  const data = {}
  for (const [key, v] of Object.entries(rows[a])) {
    const diff = rows[b][key] - v
    data[key] = v + f * (/dir/i.test(key) ? ((diff + 540) % 360) - 180 : diff)
  }
  return data
}
export const duration = (p, data) =>
  p.scenario === 'Gauge replay' || (p.weather !== 'Manual' && p.scenario !== 'Site CSV')
    ? 719 - p.hour
    : p.scenario === 'Site CSV'
      ? data?.site?.at(-1).hour || 0
      : 72
export function labelTime(p, t) {
  if (p.scenario === 'Gauge replay' || (p.weather !== 'Manual' && p.scenario !== 'Site CSV')) {
    const hour = p.hour + t
    return (
      1 +
      Math.floor(hour / 24) +
      ' Nov · ' +
      String(Math.floor(hour % 24)).padStart(2, '0') +
      ':' +
      String(Math.floor(hour * 60) % 60).padStart(2, '0') +
      ' MYT'
    )
  }
  return '+' + t.toFixed(2) + ' h'
}
export function scenario(p, hours, data) {
  const t = Math.min(hours, duration(p, data)),
    hour = Math.min(719, p.hour + t)
  const s = { ...p, elapsed: t, source: p.scenario, done: t >= duration(p, data) }
  if (p.scenario !== 'Manual' || p.weather !== 'Manual') s.time = (p.time + t) % 24
  // Smooth finite weather events. These are stress tests without return periods.
  const pulse = Math.sin(Math.PI * clamp(t / 2)) ** 2
  const tide = Math.sin((2 * Math.PI * t) / 12.42)
  switch (p.scenario) {
    case 'Thunderstorm':
      s.water += 0.12 * pulse
      s.wind += 5 + 19 * pulse
      s.wave += 5 + 22 * pulse
      s.rain += 8 + 70 * pulse
      s.velocity += 0.55 * pulse
      s.air -= 5 * pulse
      break
    case 'Northeast monsoon':
      s.water += 0.25 + 0.64 * tide
      s.wind += 11 + 3 * Math.cos(t * 2)
      s.windDir = 225
      s.wave += 32
      s.waveDir = 225
      s.rain += 9 + 6 * Math.sin(t * 2)
      s.velocity += 0.28
      break
    case 'Hot low tide':
      s.water -= 0.12 + 0.23 * pulse
      s.air = Math.max(35, p.air) + 4 * pulse
      s.temp += 3 * pulse
      break
    case 'Flash flood':
      s.water += 1.4 * clamp(t)
      s.velocity += 0.8 * Math.sin(Math.PI * clamp(t))
      s.rain += 55 * (1 - clamp(t))
      break
    case 'Rapid ebb':
      s.water += 1.4 * (1 - clamp(t)) - 0.15
      s.direction = (p.direction + 180) % 360
      s.velocity += 0.6 * Math.sin(Math.PI * clamp(t))
      break
    case 'Spring tides':
      s.water += 1.1 * tide
      s.velocity *= Math.abs(Math.cos((2 * Math.PI * t) / 12.42))
      if (Math.cos((2 * Math.PI * t) / 12.42) < 0) s.direction = (s.direction + 180) % 360
      break
    case 'Gauge replay': {
      const i = Math.floor(hour),
        station = stations.indexOf(p.station)
      const at = (j) => data.tide[j][station]
      s.water = at(i) + (at(Math.min(719, i + 1)) - at(i)) * (hour - i) - p.bed / 100
      s.time = hour % 24
      break
    }
    case 'Site CSV':
      if (!data.site) throw Error('Load a local site CSV first')
      Object.assign(s, interpolate(data.site, t))
      break
  }
  if (p.scenario !== 'Site CSV') {
    if (p.weather === 'Kelang grid') Object.assign(s, data.weather[Math.floor(hour)])
    if (p.weather === 'Subang airport') {
      const report = data.reports.findLast((r) => r.hour <= hour)
      if (report && hour - report.hour < 1.5) {
        s.air = report.air
        s.wind = report.wind
        s.report = report.code
        s.gust = report.gust
        if (report.windDir != null) s.windDir = report.windDir
      } else s.missing = true
    }
  }
  s.meanWater = s.water
  return s
}
// Accumulate bed and wrack using the actual interval exposed to flow.
// Coefficients are user-entered test rates, not inferred sediment transport.
export function advance(p, state, dt) {
  const wet = p.water > state.scour / 100
  const fast = wet && p.velocity > 0.3
  state.scour = clamp(state.scour + (dt * (fast ? -p.erosion : wet ? p.settling : 0)) / 10, -30, 30)
  state.clog = clamp(state.clog + (wet ? p.wrack * dt : 0), 0, 100)
  return { ...p, ...state }
}
// UNESCO 1983 EOS-80 density at atmospheric pressure. SP and IPTS-68 temperature.
export function density(salinity, celsius) {
  const t = celsius * 1.00024,
    S = salinity
  const fresh =
    999.842594 +
    t * (0.06793952 + t * (-0.00909529 + t * (0.0001001685 + t * (-0.000001120083 + t * 0.000000006536332))))
  const A = 0.824493 + t * (-0.0040899 + t * (0.000076438 + t * (-0.00000082467 + t * 0.0000000053875)))
  return fresh + A * S + (-0.00572466 + 0.00010227 * t - 0.0000016546 * t * t) * S ** 1.5 + 0.00048314 * S * S
}
// Linear finite-depth wave at the shelter. No wave is applied on an exposed bed.
export function wave(p, seconds) {
  const depth = p.meanWater - p.scour / 100
  const height = Math.min(p.wave * 0.01, Math.max(0, 0.78 * depth))
  if (depth < 0.005 || !height) return { ...p, orbital: 0, acceleration: 0, k: 0, limited: p.wave > 0 }
  const w = (2 * Math.PI) / p.period
  let k = Math.max((w * w) / 9.81, w / Math.sqrt(9.81 * depth))
  for (let i = 0; i < 6; i++) {
    const tanh = Math.tanh(k * depth)
    k -= (k * tanh - (w * w) / 9.81) / (tanh + k * depth * (1 - tanh * tanh))
  }
  const phase = w * seconds
  const amplitude = (w * height) / 2 / Math.sinh(k * depth)
  return {
    ...p,
    water: p.meanWater + (height / 2) * Math.cos(phase),
    k,
    orbital: amplitude * Math.cos(phase),
    acceleration: -w * amplitude * Math.sin(phase),
    limited: height < p.wave * 0.01 || height / depth > 0.2,
  }
}
