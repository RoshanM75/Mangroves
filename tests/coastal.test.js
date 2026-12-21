import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BoxGeometry, Matrix4, Vector3 } from 'three'
import { defaults } from '../src/config.js'
import { assemble, access, liveClearance } from '../src/lab/assembly.js'
import { blank, shapes, kinds, patterns, sanitizeDesign, presets } from '../src/lab/design.js'
import { scenario, readRecords, density, wave, parseSite, advance } from '../src/environment/scenarios.js'
import { immersion } from '../src/environment/immersion.js'
import { loads, toward, resistance } from '../src/environment/forces.js'
import { evaluate } from '../src/lab/compare.js'
import { calibrate } from '../src/lab/calibration.js'
import { fabricationModel } from '../src/utils/cadExport.js'
import { initialReading } from '../src/environment/loads.js'
const near = (a, b, tol = 0.000001) => assert.ok(Math.abs(a - b) < tol, a + ' differs from ' + b)
const file = (name) => readFileSync('src/data/' + name + '.csv', 'utf8')
const data = readRecords(file('gauges'), file('weather'), file('subang'))
const model = assemble(defaults)
const env = (updates) => wave(scenario({ ...defaults, ...updates }, 0, data), 0)
test('exact water and sloping soil cuts, rotated off-centre box and dry limit', () => {
  const geo = new BoxGeometry(2, 4, 2).toNonIndexed()
  const direction = toward(90)
  const wet = (pose, level, bed, slope) => immersion(geo, pose, level, bed, slope, direction, direction)
  const pose = new Matrix4().makeRotationZ(Math.PI / 2).setPosition(3, 1, 0)
  const f = wet(pose, 1, -1, 0)
  near(f.volume, 8)
  near(f.centroid.x, 3)
  near(f.centroid.y, 0.5)
  near(f.area, 2)
  near(f.dry.area, 2)
  const cut = wet(new Matrix4(), 1, 0, 0.5)
  near(cut.volume, 4)
  near(cut.centroid.x, -1 / 6)
  near(cut.centroid.y, 11 / 24)
  near(wet(new Matrix4(), 0, 0, 1).volume, 1)
  near(wet(pose, -2, -1, 0).volume, 0)
  near(wet(pose, 3, -1, 0).volume, 16)
})
test('all layouts and apertures produce positive material volumes and matching CAD counts', () => {
  for (const shape of shapes)
    for (const pattern of patterns) {
      const a = assemble(defaults, { ...blank, shape, pattern })
      assert.ok(a.parts.every((part) => part.volume > 0 && Number.isFinite(part.com.y)))
      assert.equal(fabricationModel(a.d, a.parts).children.length, a.parts.length)
      assert.equal(a.walls.length, a.d.n)
      assert.ok(a.walls[0].openness >= 0 && a.walls[0].openness < 1)
      a.dispose()
    }
  const a = assemble(defaults, {
    ...blank,
    extras: kinds.map((kind, index) => ({ kind, index, id: 'Extra-' + index })),
  })
  assert.equal(a.parts.length, model.parts.length + kinds.length)
  assert.ok(a.parts.every((x) => x.volume > 0))
  a.dispose()
})
test('material uptake, pore exclusion, age, geometry removal and CAD are linked', () => {
  const mat = { ...presets['Coir Composite'], name: 'Soaked', porosity: 60, swelling: 10, absorption: 50 }
  const custom = sanitizeDesign({
    ...blank,
    recipes: [mat],
    wall: 'Soaked',
    overrides: { 'Panel-1': { removed: true }, 'Stake-1': { embed: 5 } },
  })
  const soaked = assemble({ ...defaults, soak: 100 }, custom)
  assert.equal(soaked.parts.length, 8)
  assert.ok(soaked.bom.wetMass > soaked.bom.mass)
  near(soaked.bom.mass, assemble(defaults, custom).bom.mass)
  near(soaked.walls[0].thickness, 0.0088)
  assert.ok(loads(soaked, env({})).buoyancy < loads(model, env({})).buoyancy)
  assert.ok(resistance(soaked, defaults).lateral < resistance(model, defaults).lateral)
  const old = assemble({ ...defaults, age: 24 })
  assert.ok(old.bom.mass < model.bom.mass)
  assert.ok(resistance(old, defaults).stiffness < resistance(model, defaults).stiffness)
  assert.ok(access(soaked, defaults) >= 0)
  assert.ok(liveClearance([], soaked, defaults, initialReading()).status === 'PASS')
})
test('inundation distinguishes the canopy from the rim and respects the moving assembly', () => {
  const params = env({ water: 0.5, stem: 40, crown: 0.6 })
  const a = loads(model, params).protection
  assert.equal(a.submerged, false)
  assert.equal(a.overTop, true)
  assert.equal(loads(model, { ...params, water: 0.7 }).protection.submerged, true)
  assert.equal(loads(model, params, new Matrix4().makeTranslation(0, 0.5, 0)).protection.overTop, false)
})
test('direction, speed squared, exposed stakes, wet volume, soil and wind respond independently', () => {
  const run = (v) => loads(model, env({ water: 0.25, ...v }))
  const f = run({ velocity: 0.2 }),
    double = run({ velocity: 0.4 }),
    reverse = run({ velocity: 0.2, direction: 270 })
  // The quadratic invariant holds for impermeable parts. Darcy leakage is speed dependent.
  const sealed = assemble(
    { ...defaults, material: 'HDPE' },
    { ...blank, overrides: { 'Stake-1': { material: 'HDPE' }, 'Stake-2': { material: 'HDPE' } } },
  )
  const fixed = (v) => loads(sealed, env({ water: 0.25, velocity: v })).force
  near(fixed(0.4), 4 * fixed(0.2))
  assert.ok(double.force > f.force)
  near(reverse.water.x, -f.water.x, 0.001)
  near(run({ water: 0 }).force, 0)
  near(run({ water: 0 }).buoyancy, 0)
  near(run({ velocity: 0 }).force, 0)
  assert.ok(run({ wind: 20, water: 0 }).wind.length() > 1)
  assert.ok(run({ clog: 100 }).force > run({}).force)
  assert.ok(run({ clog: 100 }).protection.inside <= run({}).protection.inside)
  const six = assemble({ ...defaults, count: 6 })
  assert.ok(loads(six, env({ water: 0.25 })).force > run({}).force)
  assert.ok(run({ scour: -14 }).anchors.uplift < run({}).anchors.uplift)
  assert.ok(run({ temp: 20, salinity: 35 }).buoyancy > run({ temp: 30, salinity: 5 }).buoyancy)
  near(density(35, 15), 1025.972, 0.01)
})
test('Malaysian hourly observations, weather, and independent current directions', () => {
  assert.equal(data.tide.length, 720)
  assert.equal(data.weather.length, 720)
  assert.equal(data.reports.length, 788)
  for (let i = 0; i < 4; i++)
    assert.equal(data.tide.filter((row) => row[i] > 0.63).length, [236, 91, 114, 109][i])
  const record = env({ scenario: 'Gauge replay', hour: 558 })
  assert.ok(record.water > 1.5)
  near(record.velocity, defaults.velocity)
  near(scenario({ ...defaults, hour: 0, weather: 'Subang airport' }, 27.7, data).wind, 13.4)
  const rows = file('current-check').trim().split('\n').slice(1)
  assert.equal(rows.length, 480)
  for (const row of rows) {
    const [time, cm, bearing, bin, speed, east, north] = row.split(',')
    const v = toward(+bearing).multiplyScalar(+cm / 100)
    near(v.x, +east)
    near(v.z, -north)
    near(v.length(), +speed)
  }
})
test('site series rejects invalid fields, interpolates directions through north and limits waves', () => {
  const text = readFileSync('public/site-template.csv', 'utf8')
  const site = parseSite(text)
  assert.throws(() => parseSite(text.replace('0.14', 'NaN')))
  assert.throws(() => parseSite(text.replace('1,0.23', '0,0.23')))
  site[0].direction = 350
  site[1].direction = 10
  const s = scenario({ ...defaults, scenario: 'Site CSV' }, 0.5, { site })
  near(s.direction % 360, 0)
  near(s.water, 0.12)
  const deep = wave(env({ water: 0.8, wave: 10 }), 1)
  assert.ok(deep.acceleration < 0)
  assert.equal(env({ wave: 110 }).limited, true)
  const changed = advance({ ...defaults, erosion: 2, wrack: 5 }, { scour: 0, clog: 0 }, 2)
  near(changed.scour, -0.4)
  near(changed.clog, 10)
})
test('matched comparisons use identical forcing and deterministic exposure samples', async () => {
  const p = { ...defaults, scenario: 'Rapid ebb' }
  const a = await evaluate(
    [
      { name: 'A', model },
      { name: 'B', model },
    ],
    p,
    data,
    2,
  )
  assert.deepEqual(a.rows[0].trace, a.rows[1].trace)
  assert.ok(a.rows[0].wet > 0 && a.rows[0].dry > 0)
  near(a.rows[0].wet + a.rows[0].dry, 2)
})
test('flume calibration keeps independent rows out of the fit', () => {
  const header = readFileSync('public/validation-template.csv', 'utf8').split('\n')[0]
  const rows = [header]
  for (const [i, velocity] of [0.15, 0.4, 0.34].entries()) {
    const f = loads(model, env({ water: 0.21, dragScale: 1.3, resistance: 3, velocity }))
    rows.push(
      [
        i < 2 ? 'fit' : 'check',
        0.21,
        velocity,
        90,
        f.force + (i === 2 ? 1 : 0),
        f.protection.inside,
        f.net,
      ].join(','),
    )
  }
  const result = calibrate(model, defaults, rows.join('\n'))
  near(result.dragScale, 1.3)
  near(result.resistance, 3)
  near(result.dragError, 1)
  near(result.insideError, 0)
})

test('OpenFOAM package carries metre geometry, fixed channel, resistance and stem probes', async () => {
  const { openFoamCase } = await import('../src/utils/openfoam.js')
  const { unzipSync, strFromU8 } = await import('three/addons/libs/fflate.module.js')
  const state = { ...model, model, env: env({ water: 0.25 }) }
  const files = unzipSync(openFoamCase(state))
  assert.match(strFromU8(files['system/controlDict']), /stemProbes/)
  assert.match(strFromU8(files['system/controlDict']), /type forces/)
  assert.match(strFromU8(files['system/blockMeshDict']), /0\.25\)/)
  assert.ok(files['constant/triSurface/shelter.stl'].length > 10000)
  assert.throws(() => openFoamCase({ ...state, env: env({ water: 0 }) }))
})
test('custom dry recipes require a complete mass balance', () => {
  const mat = {
    ...presets.Bamboo,
    name: 'Trial mix',
    mix: [
      { ingredient: 'Coir', percent: 70 },
      { ingredient: 'Binder', percent: 30 },
    ],
  }
  assert.equal(sanitizeDesign({ recipes: [mat] }).recipes[0].mix[0].percent, 70)
  mat.mix[1].percent = 10
  assert.throws(() => sanitizeDesign({ recipes: [mat] }))
})
