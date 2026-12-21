// Physical defaults are concept estimates. All geometry and Rapier quantities are SI.
export const materials = {
  'Coir Composite': { color: '#c18f59', roughness: 0.94, density: 780, loss: 0.66 },
  'Biodegradable PLA': { color: '#e7dec6', roughness: 0.54, density: 1240, loss: 0.23 },
  'Bamboo Composite': { color: '#c2a15f', roughness: 0.74, density: 920, loss: 0.36 },
  'Coir Mesh': { color: '#976138', roughness: 1, density: 420, loss: 0.73 },
  HDPE: { color: '#527983', roughness: 0.32, density: 955, loss: 0 },
}
export const stages = {
  'Week 1 · Propagule': { stem: 32, spread: 12, roots: 3 },
  'Month 3 · Sapling': { stem: 62, spread: 46, roots: 7 },
  'Month 6 · Young tree': { stem: 85, spread: 68, roots: 16 },
}
function slider(label, value, min, max, step, unit = '') {
  return { label, value, min, max, step, unit }
}
const toggle = (label) => ({ label, value: false })
export const fields = {
  material: { label: 'Material', value: 'Coir Composite', choices: Object.keys(materials) },
  height: slider('Overall height', 38, 20, 80, 1, 'cm'),
  width: slider('Base diameter', 20, 16, 45, 1, 'cm'),
  thickness: slider('Wall thickness', 8, 3, 14, 0.5, 'mm'),
  opening: slider('Top opening', 14, 5, 30, 0.5, 'cm'),
  openness: slider('Slot openness', 22, 0, 70, 1, '%'),
  length: slider('Anchor stake length', 56, 28, 100, 1, 'cm'),
  count: slider('Stake count', 2, 1, 6, 1),
  insertion: slider('Stake insertion depth', 19, 0, 60, 1, 'cm'),
  soak: slider('Soak saturation', 0, 0, 100, 1, '%'),
  scenario: {
    label: 'Scenario',
    value: 'Manual',
    choices: [
      'Manual',
      'Thunderstorm',
      'Northeast monsoon',
      'Hot low tide',
      'Flash flood',
      'Rapid ebb',
      'Spring tides',
      'Gauge replay',
      'Site CSV',
    ],
  },
  station: { label: 'Tide gauge', value: 'Kelang', choices: ['Kelang', 'Penang', 'Cendering', 'Sandakan'] },
  weather: { label: 'Weather source', value: 'Manual', choices: ['Manual', 'Kelang grid', 'Subang airport'] },
  bed: slider('Bed above gauge mean', 25, -180, 180, 1, 'cm'),
  hour: slider('Start hour · Nov 2022', 528, 0, 719, 1, 'h'),
  rate: slider('Timeline speed', 120, 0, 3600, 30, '×'),
  direction: slider('Current toward', 90, 0, 359, 1, '°'),
  wind: slider('Wind speed', 0, 0, 55, 0.1, 'm/s'),
  windDir: slider('Wind toward', 90, 0, 359, 1, '°'),
  rain: slider('Rainfall', 0, 0, 200, 1, 'mm/h'),
  air: slider('Air temperature', 30, 10, 48, 0.5, '°C'),
  temp: slider('Water temperature', 28, 5, 40, 0.5, '°C'),
  salinity: slider('Practical salinity', 30, 0, 40, 0.5, ''),
  wave: slider('Wave height', 0, 0, 120, 1, 'cm'),
  period: slider('Wave period', 4, 1, 16, 0.25, 's'),
  waveDir: slider('Waves toward', 90, 0, 359, 1, '°'),
  driftMass: slider('Debris mass', 0.36, 0.03, 8, 0.01, 'kg'),
  driftLength: slider('Debris length', 27, 4, 75, 1, 'cm'),
  driftBearing: slider('Approach offset', 0, -70, 70, 1, '°'),
  driftSpeed: slider('Launch speed', 0.48, 0, 4, 0.02, 'm/s'),
  object: { label: 'Debris type', value: 'Driftwood', choices: ['Driftwood', 'Plastic float'] },
  erosion: slider('Scour rate', 0, 0, 20, 0.1, 'mm/h'),
  settling: slider('Deposition rate', 0, 0, 20, 0.1, 'mm/h'),
  wrack: slider('Wrack buildup', 0, 0, 50, 0.5, '%/h'),
  lateral: slider('Lateral pressure', 4.76, 0.01, 50, 0.01, 'kPa'),
  adhesion: slider('Shaft adhesion', 1, 0.01, 30, 0.01, 'kPa'),
  shielding: slider('Wake load factor', 35, 0, 100, 1, '%'),
  flex: slider('Stem rigidity EI', 0.08, 0.001, 10, 0.001, 'N·m²'),
  dragScale: slider('Drag multiplier', 1, 0.05, 5, 0.01, ''),
  resistance: slider('Screen resistance', 2, 0, 100, 0.1, ''),
  heatLimit: slider('Heat reference', 35, 20, 50, 0.5, '°C'),
  heatDelta: slider('Inside air offset', 0, -10, 20, 0.5, '°C'),
  stage: { label: 'Growth stage', value: 'Month 3 · Sapling', choices: Object.keys(stages) },
  stem: slider('Stem height', 62, 12, 130, 1, 'cm'),
  spread: slider('Canopy leaf spread', 46, 4, 100, 1, 'cm'),
  roots: slider('Prop root radius', 7, 1, 38, 1, 'cm'),
  slope: slider('Slope angle', 0, -15, 15, 0.5, '°'),
  grip: slider('Substrate grip', 65, 0, 100, 1, '%'),
  water: slider('Water depth', 0.06, 0, 1.5, 0.01, 'm'),
  velocity: slider('Current velocity', 0.45, 0, 3, 0.01, 'm/s'),
  surge: slider('Wave surge impulse', 12, 0, 80, 1, 'N·s'),
  clog: slider('Seaweed / wrack clogging', 0, 0, 100, 1, '%'),
  scour: slider('Mud scour / siltation', 0, -15, 15, 1, 'cm'),
  time: slider('Time of day', 10, 6, 18, 0.25, 'h'),
  age: slider('Deployment age', 0, 0, 24, 1, 'mo'),
  tool: toggle('Show hand/tool clearance'),
  nesting: toggle('Preview transport nesting (5×)'),
  explode: slider('Exploded view', 0, 0, 100, 1, '%'),
  grid: toggle('Measurement grid & ruler'),
  xray: toggle('Wireframe / X-ray'),
}

export const defaults = Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.value]))
export function validate(field, input) {
  if (field.choices) return field.choices.includes(input) ? input : field.value
  if (typeof field.value === 'boolean') return input === true || input === 'true' || input === '1'
  if (!Number.isFinite(+input) || input === '') return field.value
  const rounded = Math.round(+input / field.step) * field.step
  return +Math.max(field.min, Math.min(field.max, rounded)).toFixed(3)
}
// Preserve an accessible wall land and at least 6 cm of stake above the base.
export function constrain(p) {
  return {
    ...p,
    opening: Math.min(p.opening, Math.floor((p.width - p.thickness * 0.2 - 0.4) * 2) / 2),
    insertion: Math.min(p.insertion, p.length - 6),
  }
}
export function readConfig(search) {
  const query = new URLSearchParams(search)
  const p = { ...defaults, ...stages[validate(fields.stage, query.get('stage'))] }
  for (const [key, field] of Object.entries(fields))
    if (query.has(key)) p[key] = validate(field, query.get(key))
  return constrain(p)
}
export function queryFor(p) {
  return new URLSearchParams(Object.keys(fields).map((k) => [k, p[k]])).toString()
}
