import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, BoxGeometry, Vector3 } from 'three'
import { defaults, constrain, readConfig, queryFor } from '../src/config.js'
import { dimensions, makeParts, measure, tan30, sleeveGeometry } from '../src/utils/geometry.js'
import { fabricationModel } from '../src/utils/cadExport.js'
import { assemble, liveClearance, access } from '../src/lab/assembly.js'
import { loads } from '../src/environment/forces.js'
import { wave, scenario } from '../src/environment/scenarios.js'
import { surgePressure, initialReading, STORM_DURATION } from '../src/environment/loads.js'
import { specification } from '../src/utils/exportConfig.js'

const p = defaults,
  d = dimensions(p)
const near = (actual, expected, tol = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < tol, `${actual} != ${expected}`)
function verifyClosed(geometry) {
  const pts = geometry.attributes.position
  const key = (i) => [pts.getX(i), pts.getY(i), pts.getZ(i)].map((x) => Math.round(x * 1e7)).join(',')
  const edges = new Map()
  for (let i = 0; i < pts.count; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = key(i + j),
        b = key(i + ((j + 1) % 3))
      assert.notEqual(a, b)
      const edge = a + ' / ' + b
      assert.ok(!edges.has(edge), 'Nonmanifold edge ' + edge)
      edges.set(edge, b + ' / ' + a)
    }
  for (const reverse of edges.values()) assert.ok(edges.has(reverse), 'Open edge ' + reverse)
  const m = measure(geometry, 1.8)
  assert.ok(m.volume > 0)
  near(m.volume, m.wet)
  near(measure(geometry, -1).wet, 0)
}

test('all CAD parts are watertight oriented solids across the design range', () => {
  for (const variant of [
    p,
    { ...p, width: 16, openness: 70, thickness: 14, height: 20 },
    { ...p, openness: 0, age: 24 },
    { ...p, material: 'Coir Mesh', width: 45, age: 24, height: 80, openness: 1 },
  ]) {
    const dim = dimensions(constrain(variant))
    const parts = makeParts(dim)
    for (const geom of Object.values(parts)) verifyClosed(geom)
    const sleeve = sleeveGeometry(dim)
    verifyClosed(sleeve)
    near(measure(sleeve, 1).volume, 6 * measure(parts.panel, 1).volume + measure(parts.collar, 1).volume)
    for (const h of dim.holes) {
      assert.ok(Math.abs(h.x) + h.w / 2 < (dim.a - dim.t) * tan30)
      assert.ok(h.l < dim.ch)
    }
    const solid = 2 * tan30 * (dim.a ** 2 - (dim.a - dim.t) ** 2) * dim.h * 0.5
    const removed = (variant.openness / 100) * dim.h * dim.W * dim.t
    near(measure(parts.panel, 1).volume, solid - removed, solid * 0.004)
  }
})
test('millimeter and meter conversions and buoyancy equilibrium', () => {
  const lab = assemble(p)
  const model = fabricationModel(lab.d, lab.parts)
  const box = new Box3().setFromObject(model)
  near(box.max.y, 0.38)
  near(box.min.y, -0.19)
  assert.equal(model.children.length, 9)
  const run = (water) => loads(lab, wave(scenario({ ...p, water }, 0), 0))
  const f = run(0.06),
    dry = run(0)
  near(dry.net, lab.bom.mass * 9.81)
  assert.ok(f.net < dry.net)
  assert.ok(run(1.5).net < 0)
  const spec = specification({
    ...lab,
    model: lab,
    load: f,
    reading: { ...initialReading(), peak: 54 },
    fit: { status: 'PASS' },
    light: 89,
    bom: { ...lab.bom, buoyancy: f.buoyancy, net: f.net },
  })
  assert.equal(spec.maximumWaveForceSurvivedN, 54)
  near(spec.assembly[0].thicknessM * 1000, 8)
  near(spec.estimated.volumeCm3, lab.bom.volume * 1e6)
})
test('slots, rim, displaced plant, siltation and shading', () => {
  const lab = assemble(p)
  const pt = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), Math.PI / 6)
  function testLeaf(at, parameters = p, pose = initialReading()) {
    const plant = [
      {
        kind: 'leaf',
        id: 'leaf1',
        geometry: new BoxGeometry(0.003, 0.003, 0.003).translate(...at.toArray()),
        samples: [at],
      },
    ]
    return liveClearance(plant, lab, parameters, pose)
  }
  const hole = d.holes[0]
  assert.equal(testLeaf(pt(hole.x, hole.y, d.a)).status, 'PASS')
  assert.equal(testLeaf(pt(0, d.H, d.b + 0.001)).status, 'COLLISION WARNING')
  assert.equal(testLeaf(pt(0, d.H, 0)).status, 'PASS')
  const leaf = pt(0, 0.05, 0)
  assert.equal(testLeaf(leaf).status, 'PASS')
  assert.ok(testLeaf(leaf, { ...p, scour: 8 }).buried)
  assert.deepEqual(testLeaf(leaf, p, { ...initialReading(), position: pt(0, 0, -d.a) }).hits, ['leaf1'])
  assert.ok(access(lab, p) > access(lab, { ...p, stem: 12 }))
})
test('reference half-sine surge integrates to the specified impulse', () => {
  let impulse = 0
  for (let i = 0; i < 1000; i++)
    impulse += (surgePressure((i * STORM_DURATION) / 1000, p.surge) * 0.05 * STORM_DURATION) / 1000
  near(impulse, p.surge, 0.0001)
})
test('URL round-trip, growth presets, invalid and interdependent inputs', () => {
  const values = { ...p, openness: 0, stage: 'Week 1 · Propagule', stem: 51, grid: true, slope: -4.5 }
  assert.deepEqual(readConfig(queryFor(values)), values)
  const q = readConfig(
    'stage=Week+1+%C2%B7+Propagule&water=4&height=NaN&width=16&opening=28&length=30&insertion=40',
  )
  assert.equal(q.stem, 32)
  assert.equal(q.water, 1.5)
  assert.equal(q.height, p.height)
  assert.ok(q.opening < 16)
  assert.equal(q.insertion, 24)
})
