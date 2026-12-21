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
  stage: { label: 'Growth stage', value: 'Month 3 · Sapling', choices: Object.keys(stages) },
  stem: slider('Stem height', 62, 12, 130, 1, 'cm'),
  spread: slider('Canopy leaf spread', 46, 4, 100, 1, 'cm'),
  roots: slider('Prop root radius', 7, 1, 38, 1, 'cm'),
  slope: slider('Slope angle', 0, -15, 15, 0.5, '°'),
  grip: slider('Substrate grip', 65, 0, 100, 1, '%'),
  water: slider('Water depth', 0.06, 0, 1.5, 0.01, 'm'),
  velocity: slider('Current velocity', 0.45, 0, 3, 0.05, 'm/s'),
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
