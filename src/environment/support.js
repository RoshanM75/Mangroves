import { Vector3 } from 'three'
import { clamp } from '../utils/geometry.js'
import { STEP } from './loads.js'

export function massPropertiesFor(item) {
  const {
    mass,
    com,
    size: { x, y, z },
  } = item
  return {
    mass,
    centerOfMass: com,
    principalAngularInertia: new Vector3(y * y + z * z, x * x + z * z, x * x + y * y).multiplyScalar(
      mass / 12,
    ),
    angularInertiaLocalFrame: { x: 0, y: 0, z: 0, w: 1 },
  }
}

// Include rotation in the effective mass seen at the end of each spring.
// Implicit spring/damper denominator limits impulse on very light parts.
export function brace(b, load, pose, model) {
  const { anchors, net } = load
  if (!anchors.stiffness) return
  if (net > 0) b.addForce({ x: 0, y: net, z: 0 }, true)
  const m = model.bom.wetMass,
    com = b.worldCom()
  const inertia = b.principalInertia()
  const I = Math.max(0.000001, Math.min(inertia.x, inertia.y, inertia.z))
  for (const support of anchors.supports) {
    const at = support.location.clone().applyMatrix4(pose)
    const shift = at.clone().sub(support.location)
    const weight = support.side / anchors.lateral
    if (!weight) continue
    const effective = weight / (1 / m + at.distanceToSquared(com) / I)
    const k = anchors.stiffness * weight
    const damping = 1.3 * Math.sqrt(k * effective)
    const implicit = 1 + (STEP * (damping + k * STEP)) / effective
    const spring = shift
      .multiplyScalar(-k)
      .addScaledVector(b.velocityAtPoint(at), -damping - k * STEP)
      .divideScalar(implicit)
    spring.y = clamp(spring.y, -support.axial, support.axial)
    const side = Math.hypot(spring.x, spring.z)
    if (side > support.side) {
      spring.x *= support.side / side
      spring.z *= support.side / side
    }
    b.addForceAtPoint(spring, at, true)
  }
  const q = b.rotation(),
    w = b.angvel()
  const k = anchors.moment * 6,
    c = 1.5 * Math.sqrt(k * I) + k * STEP
  const torque = new Vector3(q.x, q.y, q.z)
    .multiplyScalar(-2 * Math.sign(q.w) * k)
    .addScaledVector(w, -c)
    .divideScalar(1 + (STEP * c) / I)
  b.addTorque(torque.clampLength(0, anchors.moment), true)
}
