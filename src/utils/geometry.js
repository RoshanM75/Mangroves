import { BufferGeometry, Float32BufferAttribute, LatheGeometry, Vector2, Vector3 } from 'three'
import { materials } from '../config.js'

export const PITCH = Math.PI / 3
export const faces = Array.from({ length: 6 }, (_, i) => PITCH * (i + 0.5))
export const tan30 = Math.tan(PITCH / 2)
export const stakeRadius = 0.014
export const bambooDensity = 640
export const rho = 1025
export const g = 9.81
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const axial = (angle, r, y = 0) => [Math.sin(angle) * r, y, Math.cos(angle) * r]

export function dimensions(p) {
  const material = materials[p.material]
  const remaining = 1 - (material.loss * p.age) / 24
  const a = p.width / 200,
    t = p.thickness * 0.001 * remaining,
    b = p.opening / 200
  const H = p.height * 0.01,
    h = H * 0.87,
    depth = p.insertion * 0.01,
    L = p.length * 0.01
  const stakes = Array.from({ length: p.count }, (_, i) => faces[(1 + Math.round((i * 6) / p.count)) % 6])
  const W = 2 * a * tan30
  // Aperture area is defined across the full outer face. Grow the perforated
  // region upwards as more flow is requested, reserving edge lands.
  const zone = h * (0.54 + (0.42 * p.openness) / 70)
  const cols = W > 0.18 ? 3 : 2
  const rows = Math.max(2, Math.round(zone / ((W / cols) * 1.26)))
  const cw = W / cols,
    ch = zone / rows
  const fraction = ((p.openness / 100) * h) / zone
  const rounded = clamp((p.openness - 50) / 20)
  const rx = 0.32 - 0.18 * rounded,
    ry = 0.39 - 0.23 * rounded
  const fill = fraction / (1 - (4 - Math.PI) * rx * ry)
  const fw = Math.min((1 - t / a) * 0.96, Math.sqrt(fill * 1.36))
  const fh = fill ? fill / fw : 0
  const w = cw * fw,
    l = ch * fh
  const bottom = (h - zone) * 0.12
  const holes = []
  if (w > 0)
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++)
        holes.push({
          x: ((j + 0.5) * cw - W / 2) * (1 - t / a),
          y: bottom + (i + 0.5) * ch,
          w,
          l,
          rx: w * rx,
          ry: l * ry,
        })
  const pitch = b + t <= a - t - 0.001 ? h + t : H
  return {
    material,
    remaining,
    a,
    t,
    b,
    H,
    h,
    depth,
    L,
    stakes,
    W,
    cols,
    rows,
    cw,
    ch,
    bottom,
    holes,
    zone,
    pitch,
    stackHeight: H + 4 * pitch,
    toolFits: 2 * b >= 0.095,
  }
}

function builder() {
  const points = []
  function tri(a, b, c, back = false) {
    points.push(...a, ...(back ? c : b), ...(back ? b : c))
  }
  function quad(a, b, c, d, back = false) {
    tri(a, b, c, back)
    tri(a, c, d, back)
  }
  function finish() {
    const geom = new BufferGeometry()
    geom.setAttribute('position', new Float32BufferAttribute(points, 3))
    const uv = []
    for (let i = 0; i < points.length; i += 3)
      uv.push((points[i] + points[i + 2] * 0.63) * 5, (points[i + 1] + points[i + 2] * 0.2) * 5)
    geom.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    geom.computeVertexNormals()
    return geom
  }
  return { tri, quad, finish }
}

function ellipseCorners({ x, y, w, l, rx, ry }, z) {
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([dx, dy], corner) =>
    Array.from({ length: 7 }, (_, i) => {
      const theta = Math.PI + (corner + i / 6) * Math.PI * 0.5
      return [x + dx * (w / 2 - rx) + rx * Math.cos(theta), y + dy * (l / 2 - ry) + ry * Math.sin(theta), z]
    }),
  )
}

// Each mitered panel is a closed solid. Both faces have the same aperture
// coordinates, with connecting reveals and matching seams at every cell edge.
function columnEdge(j, cols, z, inner) {
  return ((2 * j) / cols - 1) * tan30 * (j === 0 || j === cols ? z : inner)
}
export function panelGeometry(d, joined = false) {
  const { a, t, h, bottom, cols, rows, ch, holes } = d
  const { tri, quad, finish } = builder()
  const levels = holes.length
    ? [0, ...Array.from({ length: rows + 1 }, (_, i) => bottom + ch * i), h]
    : [0, h]
  for (let i = 0; i < levels.length - 1; i++)
    for (let j = 0; j < cols; j++) {
      const hole = i > 0 && i <= rows ? holes[(i - 1) * cols + j] : null
      const cell = [a, a - t].map((z, back) => {
        const x0 = columnEdge(j, cols, z, a - t),
          x1 = columnEdge(j + 1, cols, z, a - t)
        const y0 = levels[i],
          y1 = levels[i + 1]
        const rect = [
          [x0, y0, z],
          [x1, y0, z],
          [x1, y1, z],
          [x0, y1, z],
        ]
        if (!hole) {
          quad(...rect, back)
          return { rect }
        }
        const arcs = ellipseCorners(hole, z)
        for (let k = 0; k < 4; k++) {
          const n = (k + 1) % 4,
            arc = arcs[k]
          for (let m = 1; m < arc.length; m++) tri(rect[k], arc[m], arc[m - 1], back)
          quad(rect[k], rect[n], arcs[n][0], arc.at(-1), back)
        }
        return { rect, loop: arcs.flat() }
      })
      const [front, back] = cell
      ;[i === 0, j === cols - 1, i === levels.length - 2, j === 0].forEach((edge, k) => {
        const n = (k + 1) % 4
        if (edge && (!joined || k === 0)) quad(front.rect[k], back.rect[k], back.rect[n], front.rect[n])
      })
      if (hole)
        front.loop.forEach((v, k) => {
          const n = (k + 1) % front.loop.length
          quad(v, front.loop[n], back.loop[n], back.loop[k])
        })
    }
  if (joined) {
    const profile = collarProfile(d)
    profile[0] = [a - t, h]
    profile.push([d.b, h], profile[0])
    for (let j = 0; j < cols; j++)
      for (let k = 1; k < profile.length - 1; k++) {
        const point = ([z, y], col) => [columnEdge(col, cols, z, y === h && z === a ? a - t : z), y, z]
        const v = profile[k],
          next = profile[k + 1]
        quad(point(v, j), point(v, j + 1), point(next, j + 1), point(next, j))
      }
  }
  return finish()
}

// Join the six panels to the shoulder without hidden faces. Compute exact
// shared corner coordinates before writing the non-indexed STL triangles.
export function sleeveGeometry(d) {
  const sector = panelGeometry(d, true),
    pos = sector.attributes.position
  const points = []
  for (let j = 0; j < 6; j++)
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k),
        y = pos.getY(k),
        z = pos.getZ(k)
      const a = faces[j]
      if (Math.abs(Math.abs(x) - z * tan30) < 1e-7) {
        const angle = ((j + (x > 0 ? 1 : 0)) % 6) * PITCH
        points.push(...axial(angle, z / Math.cos(PITCH / 2), y))
      } else points.push(x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a))
    }
  sector.dispose()
  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(points, 3))
  geom.computeVertexNormals()
  return geom
}
function collarProfile({ a, t, b, h, H }) {
  const bevel = Math.min(t * 0.23, 0.002)
  return [
    [b, h],
    [a, h],
    [a, h + t - bevel],
    [a - bevel, h + t],
    [b + t, h + t],
    [b + t, H - bevel],
    [b + t - bevel, H],
    [b, H],
  ]
}
export function collarGeometry(d) {
  const { quad, finish } = builder()
  const profile = collarProfile(d)
  for (let i = 0; i < 6; i++) {
    const pt = ([r, y], side) => axial((i + side) * PITCH, r / Math.cos(PITCH / 2), y)
    profile.forEach((v, k) => {
      const next = profile[(k + 1) % profile.length]
      quad(pt(v, 0), pt(v, 1), pt(next, 1), pt(next, 0))
    })
  }
  return finish()
}
export function stakeGeometry({ L, depth }) {
  const r = stakeRadius
  const profile = [
    [0, 0],
    [r, 0.048],
  ]
  for (let y = 0.11; y < L - 0.025; y += 0.112)
    profile.push([r, y - 0.004], [r + 0.001, y - 0.002], [r + 0.001, y + 0.001], [r, y + 0.003])
  profile.push([r, L - 0.002], [r - 0.001, L], [r * 0.67, L], [r * 0.67, L - 0.015], [0, L - 0.015])
  const lathe = new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y - depth)),
    24,
  )
  // Drop the degenerate half-quads on the axis before export.
  const geo = lathe.toNonIndexed()
  lathe.dispose()
  const { tri, finish } = builder()
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 3) {
    const [u, v, w] = [0, 1, 2].map((j) => new Vector3().fromBufferAttribute(pos, i + j))
    if (u.distanceToSquared(v) * u.distanceToSquared(w) * v.distanceToSquared(w) > 1e-26)
      tri(u.toArray(), v.toArray(), w.toArray())
  }
  geo.dispose()
  return finish()
}
export function makeParts(d) {
  return { panel: panelGeometry(d), collar: collarGeometry(d), stake: stakeGeometry(d) }
}

// Divergence theorem with F=(0,y-water,0). The cut plane has zero
// flux, so submerged volume needs no reconstruction of the waterline cap.
export function measure(geom, water) {
  const pos = geom.attributes.position,
    u = new Vector3(),
    v = new Vector3(),
    n = new Vector3()
  let area = 0,
    volume = 0,
    wet = 0
  function flux(a, b, c, y) {
    n.crossVectors(u.subVectors(b, a), v.subVectors(c, a))
    return (n.y * (a.y + b.y + c.y - 3 * y)) / 6
  }
  const pts = [new Vector3(), new Vector3(), new Vector3()]
  for (let i = 0; i < pos.count; i += 3) {
    pts.forEach((p, k) => p.fromBufferAttribute(pos, i + k))
    volume += flux(...pts, 0)
    area += n.length() * 0.5
    if (!n.y) continue
    const below = []
    for (let k = 0; k < 3; k++) {
      const p = pts[k],
        q = pts[(k + 1) % 3]
      if (p.y <= water) below.push(p)
      if (p.y <= water !== q.y <= water) below.push(p.clone().lerp(q, (water - p.y) / (q.y - p.y)))
    }
    for (let k = 2; k < below.length; k++) wet += flux(below[0], below[k - 1], below[k], water)
  }
  return { area, volume, wet: Math.max(0, wet) }
}
export function bill(d, parts, p) {
  const bed = p.scour / 100
  let mass = 0,
    area = 0,
    volume = 0,
    wet = 0
  const masses = {}
  for (const [key, geom] of Object.entries(parts)) {
    const count = key === 'panel' ? 6 : key === 'stake' ? p.count : 1
    const m = measure(geom, p.water)
    const buried = measure(geom, Math.min(bed, p.water)).wet
    masses[key] = m.volume * (key === 'stake' ? bambooDensity : d.material.density)
    mass += count * masses[key]
    area += count * m.area
    volume += count * m.volume
    if (p.water > 0) wet += count * Math.max(0, m.wet - buried)
  }
  const buoyancy = wet * rho * g
  return { mass, area, volume, buoyancy, net: mass * g - buoyancy, masses }
}
