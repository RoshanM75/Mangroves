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
// A half-sine impulse is specified at the 0.05 m² reference area.
export function surgePressure(elapsed, impulse) {
  if (elapsed < 0 || elapsed >= STORM_DURATION) return 0
  return (Math.sin((Math.PI * elapsed) / STORM_DURATION) * Math.PI * impulse) / (2 * STORM_DURATION * 0.05)
}
