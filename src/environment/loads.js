import { axial, clamp, rho, stakeRadius } from '../utils/geometry.js'

export const STEP = 1 / 60
export const STORM_DURATION = 1.25
export const initialReading = () => ({
  tilt: 0,
  shift: 0,
  force: 0,
  peak: 0,
  failed: false,
  storm: false,
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  history: [],
})
export function soil(p, d) {
  const slope = Math.tan((p.slope * Math.PI) / 180)
  const embed = d.stakes.map((a) =>
    clamp(d.depth + p.scour / 100 + slope * axial(a, d.a + stakeRadius)[0], 0, d.L),
  )
  const depth = embed.reduce((s, e) => s + e, 0)
  // Nominal passive pressure acting on the projected embedded stake area.
  const strength =
    (600 + (6400 * p.grip) / 100) *
    depth *
    stakeRadius *
    2 *
    d.remaining ** 2 *
    Math.cos((p.slope * Math.PI) / 180)
  const stiffness = 110 * strength
  return { embed, strength, stiffness }
}
export function flow(p, d, offset = 0) {
  if (!p.water) return { area: 0, center: 0 }
  const bottom = Math.max(0, p.scour / 100 - offset),
    top = clamp(p.water - offset, 0, d.H)
  const body = Math.max(0, Math.min(top, d.h) - bottom)
  const neck = Math.max(0, top - Math.max(d.h, bottom))
  const slots = Math.max(0, Math.min(top, d.bottom + d.zone) - Math.max(bottom, d.bottom))
  const blocked = p.clog / 100
  const open = (p.openness / 100) * (1 - blocked)
  const area = 2 * (d.a * (body - (slots * open * d.h) / d.zone) + (d.b + d.t) * neck) * (1 + 0.45 * blocked)
  return { area, center: (bottom + top) * 0.5 }
}
export function waveForce(p, area, time, elapsed) {
  const speed = p.velocity * (1 + 0.13 * Math.sin(time * 2.2) + 0.055 * Math.sin(time * 5.4))
  const pulse =
    elapsed >= 0 && elapsed < STORM_DURATION
      ? ((Math.sin((Math.PI * elapsed) / STORM_DURATION) * Math.PI) / (2 * STORM_DURATION)) * p.surge
      : 0
  return area * (0.5 * rho * 1.2 * speed ** 2 + pulse / 0.05)
}
