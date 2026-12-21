// Editable material properties. Presets are deliberately marked as estimates.
// Permeability uses intrinsic units (10^-12 m²). Absorption excludes free pore water.
import { materials } from '../config.js'
export const properties = {
  density: ['Dry bulk density', 'kg/m³', 40, 10000, 1],
  absorption: ['Bound water gain', '%', 0, 300, 1],
  porosity: ['Flooded open pores', '%', 0, 95, 1],
  permeability: ['Permeability', '10⁻¹² m²', 0, 100000, 1],
  swelling: ['Thickness swell', '%', 0, 60, 0.1],
  modulus: ['Young’s modulus', 'MPa', 1, 220000, 1],
  tensile: ['Tensile strength', 'MPa', 0.01, 2000, 0.01],
  bend: ['Flexural strength', 'MPa', 0.01, 2000, 0.01],
  joint: ['Joint strength', 'N', 0.1, 10000, 1],
  loss: ['Loss at 24 months', 'fraction', 0, 0.95, 0.01],
  drag: ['Drag coefficient', '', 0.05, 4, 0.01],
  inertia: ['Inertia coefficient', '', 0, 4, 0.1],
  roughness: ['Roughness', '', 0, 1, 0.01],
}
const estimates = {
  'Coir Composite': [14, 10, 250, 5, 500, 5, 8, 40, 1.25],
  'Biodegradable PLA': [1, 0, 0, 0, 3000, 45, 65, 85, 1.18],
  'Bamboo Composite': [6, 3, 5, 2, 3500, 25, 42, 65, 1.2],
  'Coir Mesh': [30, 45, 30000, 8, 110, 2, 3, 22, 1.1],
  HDPE: [0, 0, 0, 0, 900, 24, 26, 95, 1.15],
  Bamboo: [8, 4, 6, 1, 11000, 70, 55, 85, 1.05],
}
export const presets = Object.fromEntries(
  Object.entries(estimates).map(([name, values]) => {
    const [absorption, porosity, permeability, swelling, modulus, tensile, bend, joint, drag] = values
    return [
      name,
      {
        name,
        source: 'Concept estimate',
        composition: name === 'Coir Composite' ? 'Coconut coir + tapioca starch' : name,
        absorption,
        porosity,
        permeability,
        swelling,
        modulus,
        tensile,
        bend,
        joint,
        drag,
        inertia: 1.6,
        ...(materials[name] || { density: 640, color: '#a8a34a', roughness: 0.65, loss: 0.2 }),
      },
    ]
  }),
)
export const shapes = ['Hexagonal', 'Square', 'Circular', 'Tapered']
export const patterns = [
  'Rounded slots',
  'Circular holes',
  'Horizontal slots',
  'Vertical slots',
  'Honeycomb',
  'Custom hole',
  'Solid',
]
export const kinds = [
  'Panel',
  'Stake',
  'Collar',
  'Reinforcement ring',
  'Cross brace',
  'Top cap',
  'Mesh insert',
  'Root guard',
  'Rib',
  'Fastener',
]
export const blank = {
  shape: shapes[0],
  top: 18,
  pattern: patterns[0],
  rows: 0,
  columns: 0,
  shift: 12,
  diameter: 28,
  bore: 0,
  recipes: [],
  overrides: {},
  extras: [],
  wall: '',
  snap: 5,
}
export const limit = (v, min, max, otherwise = 0) =>
  Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : otherwise
export function recipe(input) {
  const data = { ...presets['Coir Composite'] }
  for (const key of ['name', 'source', 'composition', 'notes'])
    data[key] = String(input[key] ?? data[key] ?? '')
      .trim()
      .slice(0, 140)
  if (!data.name || Object.hasOwn(presets, data.name)) throw Error('Give the recipe a unique name')
  if (input.mix?.length) {
    if (!Array.isArray(input.mix) || input.mix.length > 12) throw Error('Use at most 12 ingredients')
    data.mix = input.mix.map((r) => ({
      ingredient: String(r.ingredient || '')
        .trim()
        .slice(0, 40),
      percent: limit(r.percent, 0, 100),
    }))
    const total = data.mix.reduce((s, r) => s + r.percent, 0)
    if (data.mix.some((r) => !r.ingredient || !r.percent) || Math.abs(total - 100) > 0.001)
      throw Error('Name each ingredient and make dry fractions total 100%')
  }
  if (!data.source) data.source = 'Unverified recipe'
  if (/^#[0-9a-f]{6}$/i.test(input.color)) data.color = input.color
  for (const [key, [, , min, max]] of Object.entries(properties))
    data[key] = limit(input[key], min, max, data[key])
  return data
}
export const edits = {
  x: ['X offset', 'mm', -900, 900, 1],
  y: ['Y offset', 'mm', -900, 900, 1],
  z: ['Z offset', 'mm', -900, 900, 1],
  yaw: ['Yaw', '°', -360, 360, 1],
  pitch: ['Pitch', '°', -180, 180, 1],
  roll: ['Roll', '°', -180, 180, 1],
  sx: ['Width', '%', 15, 300, 1],
  sy: ['Height', '%', 15, 300, 1],
  sz: ['Depth', '%', 15, 300, 1],
  holeX: ['Hole across', '%', 0, 100, 1],
  holeY: ['Hole height', '%', 0, 100, 1],
  holeD: ['Hole size', 'mm', 2, 300, 1],
  bearing: ['Mount angle', '°', -360, 360, 1],
  embed: ['Embedment', 'cm', 0, 95, 1],
}
const idPattern = /^(Panel|Stake|Collar|Extra)-\d{1,6}$/
export function sanitizeDesign(input = {}) {
  const out = { ...blank, overrides: {}, extras: [], recipes: (input.recipes || []).slice(0, 24).map(recipe) }
  const names = new Set([...Object.keys(presets), ...out.recipes.map((r) => r.name)])
  if (names.size !== Object.keys(presets).length + out.recipes.length) throw Error('Duplicate material')
  if (names.has(input.wall)) out.wall = input.wall
  if (shapes.includes(input.shape)) out.shape = input.shape
  if (patterns.includes(input.pattern)) out.pattern = input.pattern
  for (const [key, min, max] of [
    ['top', 10, 45],
    ['diameter', 12, 65],
    ['bore', 0, 85],
    ['rows', 0, 12],
    ['columns', 0, 6],
    ['shift', 0, 100],
    ['snap', 1, 50],
  ])
    out[key] = Math.round(limit(input[key], min, max, blank[key]))
  for (const part of (input.extras || []).slice(0, 24)) {
    if (
      !kinds.includes(part.kind) ||
      !/^Extra-\d{1,6}$/.test(part.id) ||
      out.extras.some((e) => e.id === part.id)
    )
      throw Error('Invalid part')
    out.extras.push({ id: part.id, kind: part.kind, index: Math.round(limit(part.index, 0, 23)) })
  }
  for (const [id, v] of Object.entries(input.overrides || {}).slice(0, 64)) {
    if (!idPattern.test(id)) continue
    const edit = {}
    if (v.removed === true) edit.removed = true
    if (names.has(v.material)) edit.material = v.material
    if (patterns.includes(v.pattern)) edit.pattern = v.pattern
    for (const [key, [, , min, max]] of Object.entries(edits))
      if (Number.isFinite(v[key])) edit[key] = limit(v[key], min, max)
    out.overrides[id] = edit
  }
  return out
}
export function readDesign(value) {
  try {
    return sanitizeDesign(JSON.parse(value || '{}'))
  } catch {
    return blank
  }
}
export function catalogue(p, design) {
  const n = { Hexagonal: 6, Square: 4, Circular: 24, Tapered: 8 }[design.shape]
  const entries = [
    ...Array.from({ length: n }, (_, index) => ({ id: 'Panel-' + (index + 1), kind: 'Panel', index })),
    { id: 'Collar-1', kind: 'Collar', index: 0 },
    ...Array.from({ length: p.count }, (_, index) => ({ id: 'Stake-' + (index + 1), kind: 'Stake', index })),
    ...design.extras,
  ]
  return entries.map((entry) => {
    const { id, kind, index } = entry,
      edit = design.overrides[id] || {}
    const name =
      edit.material ||
      (kind === 'Stake' ? 'Bamboo' : kind === 'Mesh insert' ? 'Coir Mesh' : design.wall || p.material)
    const material = design.recipes.find((r) => r.name === name) || presets[name]
    const retention = 1 - (p.age / 24) * material.loss
    const angle =
      edit.bearing != null
        ? (edit.bearing * Math.PI) / 180
        : kind === 'Stake'
          ? Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, p.count)
          : (Math.PI * (1 + index * 2)) / n
    return {
      ...entry,
      edit,
      material,
      retention,
      angle,
      n,
      label: id.startsWith('Extra') ? kind + ' · ' + id.slice(6) : kind + ' ' + (index + 1),
    }
  })
}
