import { solidCentroid } from '../environment/immersion.js'
import {
  Box3,
  BoxGeometry,
  CylinderGeometry,
  Euler,
  Quaternion,
  Sphere,
  ShapeUtils,
  Vector2,
  Vector3,
  DoubleSide,
  Matrix4,
  Ray,
} from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import {
  dimensions,
  measure,
  builder,
  ellipseCorners,
  axial,
  collarGeometry,
  panelGeometry,
  stakeGeometry,
  clamp,
} from '../utils/geometry.js'
import { blank, catalogue } from './design.js'

const rad = Math.PI / 180
const circle = (cx, cy, w, h, n) =>
  Array.from(
    { length: n },
    (_, k) =>
      new Vector2(
        cx + w * 0.5 * Math.cos((Math.PI * 2 * k) / n),
        cy + h * 0.5 * Math.sin((Math.PI * 2 * k) / n),
      ),
  )

// Each aperture is a real through-cut. Match inner and outer vertices, including
// the bevel at the side seam. The top radius varies linearly over the wall.
function perforated(d, design, entry, pattern, open) {
  const { a, h, t, top, n } = d
  const tan = Math.tan(Math.PI / n),
    W = 2 * (a - t) * tan
  const { edit } = entry
  const local = pattern === 'Custom hole'
  const cols = local ? 1 : design.columns || (W > 0.17 ? 3 : W > 0.06 ? 2 : 1)
  const zone = local ? h : h * (0.54 + (0.42 * open) / 0.7),
    bottom = ((h - zone) * design.shift) / 100
  const rows = local ? 1 : design.rows || Math.min(12, Math.max(2, Math.round(zone / ((W / cols) * 1.26))))
  const cw = W / cols,
    ch = zone / rows
  const loops = []
  if ((open > 0 || local) && pattern !== 'Solid') {
    const round = local || pattern === 'Circular holes',
      hex = pattern === 'Honeycomb'
    const fraction = (open * h) / zone
    const ratio = pattern === 'Vertical slots' ? 0.22 : pattern === 'Horizontal slots' ? 5 : 1.05
    const fill = fraction / (hex ? 0.64952 : round ? Math.PI / 4 : 0.9)
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        let w = Math.min(0.93 * cw, Math.sqrt(fill * cw * ch * ratio))
        let l = Math.min(0.93 * ch, (fill * ch * cw) / w)
        if (pattern === 'Horizontal slots') l = Math.min(l, 0.56 * ch)
        if (pattern === 'Vertical slots') w = Math.min(w, 0.56 * cw)
        if (round || hex)
          w = l = Math.min(
            cw * 0.91,
            ch * 0.91,
            local ? (edit.holeD ?? 20) / 1000 : Math.sqrt(fill * cw * ch),
          )
        const x = local ? ((edit.holeX ?? 50) / 100 - 0.5) * (cw - w) * 0.96 : (j + 0.5) * cw - W / 2
        const y = local ? h / 2 + ((edit.holeY ?? 32) / 100 - 0.5) * (ch - l) * 0.96 : bottom + (i + 0.5) * ch
        loops.push(
          round || hex
            ? circle(x, y, w, l, hex ? 6 : 24)
            : ellipseCorners({ x, y, w, l, rx: w * 0.29, ry: l * 0.39 }, 0)
                .flat()
                .map(([x, y]) => new Vector2(x, y)),
        )
      }
  }
  const rect = [
    [-W / 2, 0],
    [W / 2, 0],
    [W / 2, h],
    [-W / 2, h],
  ].map((v) => new Vector2(...v))
  const triangles = ShapeUtils.triangulateShape(rect, loops)
  const { tri, quad, finish } = builder()
  const vertices = [rect, ...loops].flat()
  const [front, back] = [0, t].map((inset) =>
    vertices.map(({ x, y }, k) => {
      const radius = a + ((top - a) * y) / h
      return [k < 4 ? Math.sign(x) * (radius - inset) * tan : (x * (radius - t)) / (a - t), y, radius - inset]
    }),
  )
  for (const [i, j, k] of triangles) {
    tri(front[i], front[j], front[k])
    tri(back[i], back[j], back[k], true)
  }
  let offset = 0
  for (const loop of [rect, ...loops]) {
    for (let k = 0; k < loop.length; k++) {
      const i = offset + k,
        j = offset + ((k + 1) % loop.length)
      quad(front[i], back[i], back[j], front[j], loop !== rect)
    }
    offset += loop.length
  }
  return finish()
}

function partGeometry(entry, p, d, design, dryReference = false) {
  const { kind, edit, angle, retention, material, n } = entry
  const t = p.thickness * 0.001 * retention * (1 + (p.soak * material.swelling) / 10000)
  const pattern = edit.pattern || design.pattern
  const maxT = Math.min(d.top, d.a) * 0.35
  const wall = Math.min(maxT, t)
  const height = d.h
  let geom, anchor
  let radius = (design.diameter / 2000) * retention * (1 + (p.soak * material.swelling) / 10000)
  let depth = Math.min(d.L - 0.02, (edit.embed ?? p.insertion) / 100)
  const seat = Math.min(d.top - wall - 0.0005, d.b)
  if (kind === 'Panel' || kind === 'Mesh insert') {
    const mesh = kind === 'Mesh insert'
    const dim = { ...d, t: mesh ? Math.min(0.003, wall) : wall }
    geom =
      !mesh &&
      pattern === 'Rounded slots' &&
      n === 6 &&
      wall === d.t &&
      !design.rows &&
      !design.columns &&
      design.shift === 12
        ? panelGeometry(d)
        : perforated(
            dim,
            mesh ? { ...design, rows: 10, columns: 4 } : design,
            entry,
            mesh ? 'Horizontal slots' : pattern,
            mesh ? 0.68 : p.openness / 100,
          )
    if (mesh) geom.translate(0, 0, -d.t - 0.001)
    geom.rotateY(angle)
  } else if (kind === 'Collar') {
    geom = collarGeometry({ ...d, a: d.top, t: wall, b: seat })
  } else if (kind === 'Stake') {
    const gap =
      ((((angle + Math.PI / n) % ((2 * Math.PI) / n)) + (2 * Math.PI) / n) % ((2 * Math.PI) / n)) -
      Math.PI / n
    // Panel centres are half a sector from the polygon vertices.
    const distance = Math.max(d.a, d.top) / Math.cos(Math.PI / n - Math.abs(gap)) + radius + 0.001
    anchor = new Vector3(...axial(angle, distance))
    geom = stakeGeometry({ ...d, depth, radius, bore: design.bore }).translate(...anchor.toArray())
  } else if (kind === 'Reinforcement ring' || kind === 'Root guard') {
    const guard = kind === 'Root guard'
    const inside = guard ? Math.max(0.022, d.a - d.t - wall - 0.005) : Math.max(d.a, d.top)
    geom = collarGeometry({
      ...d,
      a: inside + wall,
      b: inside,
      t: wall * 0.55,
      h: guard ? 0.005 : height * 0.65,
      H: (guard ? 0.005 : height * 0.65) + 0.024,
    })
  } else if (kind === 'Top cap') {
    geom = collarGeometry({
      ...d,
      a: d.top,
      b: Math.min(seat * 0.6, d.top - wall),
      t: wall * 0.5,
      h: d.H,
      H: d.H + wall,
    })
  } else if (kind === 'Fastener') {
    geom = new CylinderGeometry(wall, wall, 0.033, 16)
      .rotateX(Math.PI / 2)
      .translate(0, height * 0.85, d.a)
      .rotateY(angle)
  } else if (kind === 'Cross brace') {
    geom = new BoxGeometry(2 * d.a, wall, 0.014).translate(0, height * 0.53, 0).rotateY(angle)
  } else {
    geom = new BoxGeometry(0.014, height, wall).translate(0, height / 2, d.a + wall / 2).rotateY(angle)
  }
  if (geom.index) {
    const expanded = geom.toNonIndexed()
    geom.dispose()
    geom = expanded
  }
  geom.computeBoundingBox()
  const pivot = geom.boundingBox.getCenter(new Vector3())
  const scale = new Vector3(...['sx', 'sy', 'sz'].map((key) => (edit[key] ?? 100) / 100))
  const transform = new Matrix4()
    .makeTranslation(...pivot.toArray())
    .multiply(
      new Matrix4().makeRotationFromEuler(
        new Euler((edit.pitch || 0) * rad, (edit.yaw || 0) * rad, (edit.roll || 0) * rad),
      ),
    )
    .scale(scale)
    .multiply(new Matrix4().makeTranslation(...pivot.clone().negate().toArray()))
  transform.setPosition(
    new Vector3()
      .setFromMatrixPosition(transform)
      .add(new Vector3(edit.x || 0, edit.y || 0, edit.z || 0).multiplyScalar(0.001)),
  )
  geom.applyMatrix4(transform)
  geom.computeBoundingBox()
  const box = geom.boundingBox
  const size = box.getSize(new Vector3())
  const center = box.getCenter(new Vector3())
  const metrics = measure(geom, -5)
  // Determine dry mass from the unswollen geometry. Scaling all solids by
  // the same thickness ratio breaks conservation for hollow tubes and seams.
  if (dryReference) {
    geom.dispose()
    return metrics.volume * material.density
  }
  const dryMass =
    p.soak && material.swelling
      ? partGeometry(entry, { ...p, soak: 0 }, d, design, true)
      : metrics.volume * material.density
  const mass = dryMass * (1 + (material.absorption * p.soak) / 10000)
  const tip = anchor?.clone().setY(-depth).applyMatrix4(transform)
  const head = anchor
    ?.clone()
    .setY(d.L - depth)
    .applyMatrix4(transform)
  const bvh = new MeshBVH(geom, { indirect: true })
  const indices = Uint32Array.from({ length: geom.attributes.position.count }, (_, i) => i)
  const envelope = height * (d.a + d.top) * Math.tan(Math.PI / n) * scale.x * scale.y
  const solid = metrics.volume / ((kind === 'Mesh insert' ? Math.min(0.003, wall) : wall) * scale.z)
  const openness =
    kind === 'Panel' || kind === 'Mesh insert'
      ? clamp(1 - solid / (envelope * (1 - wall / (d.a + d.top))))
      : 0
  return {
    ...entry,
    ...metrics,
    bore: design.bore,
    com: solidCentroid(geom),
    geom,
    pivot: pivot.clone().applyMatrix4(transform),
    box,
    center,
    size,
    tip,
    head,
    indices,
    bvh,
    anchor,
    radius: radius * Math.sqrt(scale.x * scale.z),
    thickness: wall * scale.z,
    mass,
    dryMass,
    openness,
    loadWidth:
      kind === 'Panel' || kind === 'Mesh insert' ? envelope / (height * scale.y) : Math.max(size.x, size.z),
  }
}

export function assemble(p, design = blank) {
  const list = catalogue(p, design)
  const n = list[0].n
  const d = { ...dimensions(p), n }
  d.top = design.shape === 'Tapered' ? design.top / 200 : d.a
  d.W = 2 * d.a * Math.tan(Math.PI / n)
  if (!list.some((e) => !e.edit.removed)) list[0].edit = {}
  const parts = list.filter((e) => !e.edit.removed).map((e) => partGeometry(e, p, d, design))
  const stakes = parts.filter((e) => e.tip)
  const walls = parts.filter((e) => e.kind === 'Panel')
  const bounds = new Box3(),
    sleeve = new Box3()
  for (const part of parts) {
    bounds.union(part.box)
    if (!part.tip) sleeve.union(part.box)
  }
  const warnings = []
  if (!walls.length) warnings.push('No wall panels')
  if (!stakes.length) warnings.push('No anchors')
  if (d.top < d.b + d.t) warnings.push('Rim opening limited by top width')
  const suspect = parts.filter(
    (part) =>
      parts.length > 1 &&
      !parts.some(
        (other) => part !== other && part.box.clone().expandByScalar(0.006).intersectsBox(other.box),
      ),
  )
  if (suspect.length) warnings.push('Check connection · ' + suspect.map((x) => x.label).join(', '))
  const identical = parts.some((a, i) =>
    parts
      .slice(i + 1)
      .some(
        (b) => b.kind === a.kind && b.center.distanceTo(a.center) < 1e-6 && a.size.distanceTo(b.size) < 1e-6,
      ),
  )
  if (identical) warnings.push('Coincident parts · move before fabrication')
  if (parts.some((part) => part.thickness < 0.001)) warnings.push('Wall below 1 mm')
  d.pitch =
    design.extras.length || Object.keys(design.overrides).length || n !== 6 || p.soak || design.wall
      ? Math.max(0.001, sleeve.max.y - sleeve.min.y)
      : d.pitch
  d.stackHeight = sleeve.isEmpty() ? 0 : sleeve.max.y - sleeve.min.y + 4 * d.pitch
  d.toolFits = parts.every(
    (part) => !part.bvh.intersectsSphere(new Sphere(new Vector3(0, d.H - 0.015, 0), 0.0475)),
  )
  d.depth = Math.max(0, -bounds.min.y)
  d.extents = bounds.getSize(new Vector3())
  d.stakes = stakes.map((s) => s.angle)
  const total = (key) => parts.reduce((s, item) => s + item[key], 0)
  const bom = { area: total('area'), volume: total('volume'), mass: total('dryMass'), wetMass: total('mass') }
  return {
    p,
    design,
    list,
    d,
    parts,
    warnings,
    stakes,
    walls,
    bounds,
    bom,
    dispose: () => parts.forEach((x) => x.geom.dispose()),
  }
}

// Test physical meshes, so a missing wall and the holes in it really are clear.
export function liveClearance(plant, model, p, pose) {
  const inverse = new Matrix4()
    .compose(new Vector3().copy(pose.position), new Quaternion().copy(pose.rotation), new Vector3(1, 1, 1))
    .invert()
  const hits = [],
    buriedIds = []
  const slope = Math.tan(p.slope * rad)
  for (const part of plant) {
    if (part.kind === 'leaf' && part.samples.some((pt) => pt.y <= p.scour * 0.01 + slope * pt.x))
      buriedIds.push(part.id)
    if (model.parts.some((item) => item.bvh.intersectsGeometry(part.geometry, inverse))) hits.push(part.id)
  }
  return {
    hits,
    buriedIds,
    buried: !!buriedIds.length,
    status: hits.length || buriedIds.length ? 'COLLISION WARNING' : 'PASS',
  }
}
export function access(model, p) {
  const origin = new Vector3(),
    ray = new Ray()
  let light = 0,
    total = 0
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) * Math.PI) / 24
    ray.direction.set(-Math.cos(a), Math.sin(a), 0.28).normalize()
    for (let j = 0; j < 5; j++) {
      origin.fromArray(
        axial((j * Math.PI) / 2, j === 4 ? 0 : model.d.b * 0.48, Math.min(p.stem * 0.0065, model.d.H - 0.02)),
      )
      ray.origin.copy(origin)
      total += ray.direction.y
      if (!model.parts.some((item) => item.bvh.raycastFirst(ray, DoubleSide)))
        light += ray.direction.y * (origin.y + model.d.a * ray.direction.y < model.d.h ? 1 - p.clog / 100 : 1)
    }
  }
  return Math.round((100 * light) / total)
}
