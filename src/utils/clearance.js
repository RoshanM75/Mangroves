import { Vector3, Quaternion } from 'three'
import { PITCH, clamp } from './geometry.js'

// Hexagonal across-flats coordinates, including the rounded slot reveals.
function inSlot(x, y, h, r) {
  const dx = Math.max(0, Math.abs(x - h.x) - h.w / 2 + h.rx + r)
  const dy = Math.max(0, Math.abs(y - h.y) - h.l / 2 + h.ry + r)
  return (dx / h.rx) ** 2 + (dy / h.ry) ** 2 <= 1
}
export function hitsWall({ x, y, z }, d, r = 0) {
  if (y < -r || y > d.H + r) return false
  const angle = Math.floor(Math.atan2(x, z) / PITCH) * PITCH + PITCH * 0.5
  const radial = x * Math.sin(angle) + z * Math.cos(angle)
  if (
    y >= d.h - r &&
    radial >= d.b - r &&
    (radial <= d.b + d.t + r || (y <= d.h + d.t + r && radial <= d.a + r))
  )
    return true
  if (y > d.h + r || radial < d.a - d.t - r || radial > d.a + r) return false
  const lateral = x * Math.cos(angle) - z * Math.sin(angle)
  return !d.holes.some((h) => inSlot(lateral, y, h, r))
}
export function clearance(plant, d, p, pose) {
  const inverse = new Quaternion().copy(pose.rotation).invert()
  const point = new Vector3(),
    slope = Math.tan((p.slope * Math.PI) / 180)
  const hits = [],
    buriedIds = []
  let buried = false
  for (const part of plant) {
    let hit = false
    for (const pt of part.samples) {
      if (part.kind === 'leaf' && pt.y <= p.scour / 100 + slope * pt.x) {
        buried = true
        if (!buriedIds.includes(part.id)) buriedIds.push(part.id)
      }
      point.copy(pt).sub(pose.position).applyQuaternion(inverse)
      if (!hit && hitsWall(point, d, part.radius)) hit = true
    }
    if (hit) hits.push(part.id)
  }
  return { hits, buried, buriedIds, status: hits.length || buried ? 'COLLISION WARNING' : 'PASS' }
}
export function sunDirection(hour) {
  const a = ((hour - 6) / 12) * Math.PI
  return new Vector3(-Math.cos(a), Math.sin(a), 0.28).normalize()
}
// Irradiance-weighted rays to five interior samples over a 12-hour day.
export function dailyAccess(d, p) {
  let light = 0,
    total = 0
  const point = new Vector3()
  for (let i = 0; i < 24; i++) {
    const v = sunDirection(6.25 + 0.5 * i)
    for (let j = 0; j < 5; j++) {
      const x = j === 0 ? 0 : d.b * 0.48 * Math.sin(j * Math.PI * 0.5)
      const z = j === 0 ? 0 : d.b * 0.48 * Math.cos(j * Math.PI * 0.5)
      const base = clamp((0.65 * p.stem) / 100, 0.04, d.H - 0.02)
      let throughWall = false,
        blocked = false
      for (let distance = 0; distance < 1; distance += 0.0018) {
        point.set(x, base, z).addScaledVector(v, distance)
        if (point.y > d.H || Math.hypot(point.x, point.z) > d.a * 1.17) break
        if (hitsWall(point, d)) {
          blocked = true
          break
        }
        if (point.y < d.h && Math.hypot(point.x, point.z) >= d.a - d.t) throughWall = true
      }
      total += v.y
      if (!blocked) light += v.y * (throughWall ? 1 - p.clog / 100 : 1)
    }
  }
  return Math.round((100 * light) / total)
}
