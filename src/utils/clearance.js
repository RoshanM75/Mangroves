import { Vector3 } from 'three'
export function sunDirection(hour) {
  const a = ((hour - 6) / 12) * Math.PI
  return new Vector3(-Math.cos(a), Math.sin(a), 0.28).normalize()
}
