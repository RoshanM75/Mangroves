import { Vector3 } from 'three'

// Surface integral over a closed, outward-oriented triangle soup. Work in
// world space so clipping and first moments follow pitch, roll and heave.
// Reuse scratch vertices during one synchronous pass to avoid per-face GC.
const v = () => new Vector3()
const ab = v(),
  ac = v(),
  normal = v(),
  tri = [v(), v(), v()]
const pool = Array.from({ length: 32 }, v)
const buffers = Array.from({ length: 6 }, () => [])
let cursor = 0
function clip(src, dst, dist) {
  dst.length = 0
  let a = src.at(-1)
  if (!a) return dst
  let da = dist(a)
  for (const b of src) {
    const db = dist(b)
    if (da < 0 !== db < 0) dst.push(pool[cursor++].copy(a).lerp(b, da / (da - db)))
    if (db >= 0) dst.push(b)
    a = b
    da = db
  }
  return dst
}
// F=(0,y-plane,0) has divergence one and zero flux through the cap.
// Products of two linear fields integrate exactly with triangle barycentrics.
function product(x, y, z, i, j, k) {
  return ((x + y + z) * (i + j + k) + x * i + y * j + z * k) / 12
}
function flux(poly, below, sign, result) {
  const a = poly[0]
  for (let i = 2; i < poly.length; i++) {
    const b = poly[i - 1],
      c = poly[i]
    const scale = 0.5 * sign * normal.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a)).y
    if (!scale) continue
    const x = -below(a),
      y = -below(b),
      z = -below(c)
    result.volume += (scale * (x + y + z)) / 3
    result.centroid.x += scale * product(x, y, z, a.x, b.x, c.x)
    result.centroid.z += scale * product(x, y, z, a.z, b.z, c.z)
    result.centroid.y += scale * product(x, y, z, a.y - x / 2, b.y - y / 2, c.y - z / 2)
  }
}
function projection(poly, dir, result) {
  const a = poly[0]
  for (let i = 2; i < poly.length; i++) {
    const b = poly[i - 1],
      c = poly[i]
    const area = -0.5 * normal.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a)).dot(dir)
    if (area <= 0) continue
    result.area += area
    result.point
      .addScaledVector(a, area / 3)
      .addScaledVector(b, area / 3)
      .addScaledVector(c, area / 3)
  }
}
export function immersion(geometry, pose, level, bed, slope, dir, wind) {
  const below = (p) => level - p.y,
    under = (p) => bed + slope * p.x - p.y
  const flooded = (p) => level - bed - slope * p.x,
    above = (p) => -under(p),
    air = (p) => p.y - level
  const wet = { volume: 0, centroid: v(), area: 0, point: v() },
    dry = { area: 0, point: v() }
  const vertices = geometry.attributes.position.array
  for (let i = 0; i < vertices.length; i += 9) {
    cursor = 0
    for (let j = 0; j < 3; j++) tri[j].fromArray(vertices, i + j * 3).applyMatrix4(pose)
    if (wind) projection(clip(clip(tri, buffers[0], air), buffers[1], above), wind, dry)
    if (level <= bed && !slope) continue
    const patch = slope ? clip(tri, buffers[2], flooded) : tri
    if (!patch.length) continue
    const inside = clip(patch, buffers[3], below)
    if (!inside.length) continue
    flux(inside, below, 1, wet)
    flux(clip(patch, buffers[4], under), under, -1, wet)
    projection(clip(inside, buffers[5], above), dir, wet)
  }
  if (wet.volume > 1e-12) wet.centroid.divideScalar(wet.volume)
  else {
    wet.volume = 0
    wet.centroid.setScalar(0)
  }
  for (const load of [wet, dry]) if (load.area > 0) load.point.divideScalar(load.area)
  return { ...wet, dry }
}

export function solidCentroid(geometry) {
  const arr = geometry.attributes.position.array,
    center = v()
  let volume = 0
  for (let i = 0; i < arr.length; i += 9) {
    const a = tri[0].fromArray(arr, i),
      b = tri[1].fromArray(arr, i + 3),
      c = tri[2].fromArray(arr, i + 6)
    const weight = a.dot(normal.crossVectors(b, c))
    volume += weight
    center.addScaledVector(a, weight).addScaledVector(b, weight).addScaledVector(c, weight)
  }
  return center.divideScalar(4 * volume)
}
