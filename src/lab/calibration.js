import { loads } from '../environment/forces.js'
import { clamp } from '../utils/geometry.js'

const header = 'role,water_m,speed_m_s,toward_deg,drag_N,inside_m_s,net_down_N'
// Restrict these tests to steady flow, installed geometry and the same wet
// condition. Hold-out measurements never contribute to either fit.
export function calibrate(model, p, text) {
  const [keys, ...lines] = text.trim().split(/\r?\n/)
  if (keys !== header || lines.length > 100 || lines.length < 3)
    throw Error('Use 3 to 100 rows from the validation template')
  const samples = lines.map((row, i) => {
    const [role, ...cells] = row.split(',')
    const [water, velocity, direction, drag, inside, net] = cells.map(Number)
    if (
      !['fit', 'check'].includes(role) ||
      cells.length !== 6 ||
      cells.some((v) => !v.trim() || !Number.isFinite(+v)) ||
      water <= 0 ||
      water > 10 ||
      velocity <= 0 ||
      velocity > 5 ||
      direction < 0 ||
      direction > 360 ||
      drag <= 0 ||
      inside < 0
    )
      throw Error('Check units and fill every field on row ' + (i + 2))
    const input = { ...p, water, velocity, direction, wind: 0, meanWater: water, dragScale: 1 }
    const f = loads(model, input)
    return {
      role,
      input,
      drag,
      inside,
      net,
      raw: f.force,
      rawNet: f.net,
      cover: f.protection.cover,
      solidity: f.protection.solidity,
    }
  })
  const fit = samples.filter((x) => x.role === 'fit'),
    check = samples.filter((x) => x.role === 'check')
  if (fit.length < 2 || !check.length || !fit.some((x) => x.raw > 0 && x.solidity > 0 && x.cover > 0))
    throw Error('Use two wetted fit rows and at least one separate check row')
  const sum = (fn) => fit.reduce((s, x) => s + fn(x), 0)
  const dragScale =
    Math.round(100 * clamp(sum((x) => x.drag * x.raw) / sum((x) => x.raw * x.raw), 0.05, 5)) / 100
  let resistance = 0,
    best = Infinity
  for (let i = 0; i <= 1000; i++) {
    const error = sum((x) => {
      const loss = (i * 0.1 * x.solidity ** 2) / Math.max(0.05, 1 - x.solidity) ** 2
      return (x.input.velocity * (1 - x.cover + x.cover / Math.sqrt(1 + loss)) - x.inside) ** 2
    })
    if (error < best) {
      best = error
      resistance = i / 10
    }
  }
  const points = check.map((item) => {
    const f = loads(model, { ...item.input, resistance, dragScale })
    return {
      drag: Math.abs(f.force - item.drag),
      inside: Math.abs(f.protection.inside - item.inside),
      net: Math.abs(f.net - item.net),
    }
  })
  const mean = (key) => points.reduce((s, x) => s + x[key], 0) / check.length
  return {
    resistance,
    dragScale,
    dragError: mean('drag'),
    insideError: mean('inside'),
    netError: mean('net'),
    heldOut: check.length,
    minSpeed: Math.min(...fit.map((x) => x.input.velocity)),
    maxSpeed: Math.max(...fit.map((x) => x.input.velocity)),
  }
}
