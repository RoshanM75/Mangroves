import { Matrix4, Quaternion, Vector3 } from 'three'
import { g, clamp } from '../utils/geometry.js'
import { surgePressure } from './loads.js'
import { density } from './scenarios.js'
import { immersion } from './immersion.js'

const radians = Math.PI / 180
export const toward = (deg) => new Vector3(Math.sin(deg * radians), 0, -Math.cos(deg * radians))
const up = new Vector3(0, 1, 0),
  unit = new Vector3(1, 1, 1)
export const poseOf = (reading) =>
  reading
    ? new Matrix4().compose(
        new Vector3().copy(reading.position),
        new Quaternion().copy(reading.rotation),
        unit,
      )
    : new Matrix4()
export function resistance(model, p, pose = new Matrix4()) {
  const slope = Math.tan(p.slope * radians)
  let lateral = 0,
    uplift = 0,
    moment = 0,
    weight = 0
  const supports = model.stakes.map((stake) => {
    const tip = stake.tip.clone().applyMatrix4(pose),
      head = stake.head.clone().applyMatrix4(pose)
    const length = head.distanceTo(tip)
    const a = p.scour / 100 + slope * tip.x - tip.y,
      b = p.scour / 100 + slope * head.x - head.y
    const embed =
      length * (Math.min(a, b) >= 0 ? 1 : Math.max(a, b) <= 0 ? 0 : Math.max(a, b) / Math.abs(a - b))
    const nearest = Math.min(
      Infinity,
      ...model.stakes.filter((s) => s !== stake).map((s) => s.tip.distanceTo(stake.tip)),
    )
    const group = clamp(nearest / (6 * stake.radius), 0.2, 1)
    const pressure = ((1000 * p.grip) / 65) * group
    const shear = pressure * p.lateral * embed * 2 * stake.radius
    const pull = pressure * p.adhesion * embed * 2 * Math.PI * stake.radius
    const connection = stake.material.joint * stake.retention ** 2
    const side = Math.min(shear, connection),
      axial = Math.min(pull, connection)
    const radius = Math.hypot(tip.x, tip.z)
    lateral += side
    uplift += axial
    moment += side * embed * 0.5 + axial * radius
    weight += stake.retention
    const location = stake.tip.clone().lerp(stake.head, (embed / Math.max(0.001, length)) * 0.5)
    return { id: stake.id, location, embed, side, axial }
  })
  return {
    supports,
    lateral,
    uplift,
    moment,
    stiffness: Math.min(140 * model.bom.wetMass * 35, (90 * lateral * weight) / Math.max(1, supports.length)),
  }
}

// Signed superficial velocity from Darcy-Forchheimer pressure loss in the
// porous portion. The open apertures and the porous material are parallel paths.
export function poreSpeed(velocity, part, rho, resistance) {
  const k = part.material.permeability * 1e-12
  if (!k || !velocity) return 0
  const a = (0.001 * part.thickness) / k,
    b = 0.5 * rho * resistance
  const pressure = 0.5 * rho * velocity ** 2
  return (
    Math.sign(velocity) *
    Math.min(Math.abs(velocity), (2 * pressure) / (a + Math.sqrt(a * a + 4 * b * pressure)))
  )
}
function checkStrength(item, force, lever) {
  const L = Math.max(0.001, lever),
    w = item.loadWidth,
    t = item.thickness
  const remaining = Math.max(0.02, 1 - item.openness),
    bore = (item.bore || 0) / 100
  const I = item.tip ? ((Math.PI * item.radius ** 4) / 4) * (1 - bore ** 4) : (w * remaining * t ** 3) / 12
  const moment = force * L
  const stress = (moment * (item.tip ? item.radius : t * 0.5)) / I / 1e6
  const tension =
    force / (item.tip ? Math.PI * item.radius ** 2 * (1 - bore * bore) : w * t * remaining) / 1e6
  const m = item.material
  const joint = force / (m.joint * item.retention ** 2)
  return {
    stress,
    tension,
    deflection: (force * L ** 3) / (3 * I * m.modulus * 1e6),
    ratio: Math.max(stress / m.bend, tension / m.tensile, joint),
    joint,
  }
}
export function loads(model, p, pose = new Matrix4(), motion = null, pulseTime = Infinity) {
  const rho = density(p.salinity, p.temp),
    slope = Math.tan(p.slope * radians),
    bed = p.scour / 100
  const meanWater = p.meanWater ?? p.water
  const waveDir = toward(p.waveDir),
    ambient = toward(p.direction).multiplyScalar(p.velocity)
  const surface = ambient
    .clone()
    .addScaledVector(waveDir, (p.orbital || 0) * Math.cosh((p.k || 0) * Math.max(0, meanWater - bed)))
  const wind = toward(p.windDir)
  const mud = new Vector3().setFromMatrixPosition(pose)
  mud.y = bed
  const total = new Vector3(),
    air = new Vector3(),
    torque = new Vector3(),
    cb = new Vector3(),
    cm = new Vector3()
  const anchors = resistance(model, p, pose),
    actions = [],
    items = []
  let area = 0,
    displaced = 0,
    utilisation = 0,
    weak = '',
    blocked = 0,
    rim = -Infinity
  const pointVelocity = (pt) => (motion ? new Vector3().copy(motion.velocityAtPoint(pt)) : new Vector3())
  function apply(force, at) {
    torque.add(new Vector3().subVectors(at, mud).cross(force))
    actions.push({ force, at })
  }
  for (const item of model.parts) {
    if (item.kind === 'Panel' || item.kind === 'Collar' || item.kind === 'Top cap') {
      rim = Math.max(rim, item.box.clone().applyMatrix4(pose).max.y)
    }
    const center = item.com.clone().applyMatrix4(pose)
    cm.addScaledVector(center, item.mass)
    const depth = Math.max(0, Math.min(meanWater, center.y) - bed)
    const profile = Math.cosh((p.k || 0) * depth)
    const current = ambient.clone().addScaledVector(waveDir, (p.orbital || 0) * profile)
    const relative = current.sub(pointVelocity(center))
    const dir = relative.lengthSq() ? relative.clone().normalize() : toward(p.direction)
    const patch = immersion(item.geom, pose, p.water, bed, slope, dir, p.wind ? wind : null)
    const volume = patch.volume * (1 - item.material.porosity / 100)
    displaced += volume
    cb.addScaledVector(patch.centroid, volume)
    const { material: m } = item
    const porous = poreSpeed(relative.length(), item, rho, p.resistance)
    const clog = p.clog / 100
    const effective = patch.area * (1 + (clog * item.openness) / Math.max(0.02, 1 - item.openness))
    const downstream = center.clone().sub(mud).dot(dir) > 0.004
    const shield =
      downstream && model.walls.length && model.walls.some((w) => w.center.dot(dir) < 0)
        ? p.shielding / 100
        : 1
    const permeability = relative.length() ? 1 - ((1 - clog) * porous) / relative.length() : 1
    const dragArea = effective * shield * permeability
    area += dragArea
    const force = relative
      .clone()
      .multiplyScalar(0.5 * rho * m.drag * p.dragScale * dragArea * relative.length())
    if (item.tip) force.addScaledVector(waveDir, rho * m.inertia * volume * (p.acceleration || 0) * profile)
    if (Number.isFinite(pulseTime))
      force.addScaledVector(toward(p.direction), surgePressure(pulseTime, p.surge) * dragArea)
    const at = patch.area ? patch.point : center
    apply(force, at)
    total.add(force)
    const gust = wind
      .clone()
      .multiplyScalar(
        0.5 *
          1.225 *
          m.drag *
          patch.dry.area *
          p.wind ** 2 *
          (center.clone().sub(mud).dot(wind) > 0 ? p.shielding / 100 : 1),
      )
    if (gust.lengthSq()) apply(gust, patch.dry.point)
    air.add(gust)
    const structure = checkStrength(
      item,
      force.length() + gust.length(),
      Math.max(0, at.y - bed, gust.lengthSq() ? patch.dry.point.y - bed : 0),
    )
    if (structure.ratio > utilisation) {
      utilisation = structure.ratio
      weak = item.label
    }
    if ((item.kind === 'Panel' || item.kind === 'Mesh insert') && !downstream) {
      blocked += dragArea
    }
    items.push({
      id: item.id,
      area: effective,
      volume,
      drag: force.length(),
      wind: gust.length(),
      ...structure,
    })
  }
  if (displaced > 0) cb.divideScalar(displaced)
  if (model.bom.wetMass > 0) cm.divideScalar(model.bom.wetMass)
  const buoyancy = rho * g * displaced,
    gravity = g * model.bom.wetMass
  apply(up.clone().multiplyScalar(buoyancy), cb)
  torque.add(cm.clone().sub(mud).cross(up.clone().multiplyScalar(-gravity)))
  const overturn = Math.hypot(torque.x, torque.z)
  const net = gravity - buoyancy
  const horizontal = total.clone().add(air).length()
  const ratio = (n, d) => (n > 0 ? n / Math.max(1e-8, d) : 0)
  const demand = Math.hypot(
    ratio(horizontal, anchors.lateral),
    ratio(Math.max(0, -net), anchors.uplift),
    ratio(overturn, anchors.moment),
  )
  const depth = Math.max(0, p.water - bed)
  const outside = depth ? surface.length() : 0
  const width = 2 * model.d.a * Math.min(model.d.h, depth)
  const solidity = clamp(blocked / Math.max(width, 0.00001))
  const loss = (p.resistance * solidity ** 2) / Math.max(0.05, 1 - solidity) ** 2
  const cover = clamp((model.d.h - bed) / Math.max(0.0001, Math.min(depth, p.stem / 100)))
  const inside = outside * (1 - cover + cover / Math.sqrt(1 + loss))
  const stemLength = Math.min(depth, p.stem * 0.01)
  const bend = (u) => (0.5 * rho * 1.1 * 0.012 * u * u * stemLength ** 4) / (8 * p.flex)
  const protection = {
    cover,
    solidity,
    outside,
    inside,
    attenuation: outside ? 100 * (1 - inside / outside) : 0,
    bend: bend(inside),
    exposedBend: bend(outside),
    heat: p.air + p.heatDelta,
    wet: depth > 0,
    submerged: p.water >= (p.crown ?? p.stem * 0.01),
    overTop: Number.isFinite(rim) && p.water >= rim,
    sediment: p.scour,
    clog: p.clog,
  }
  return {
    actions,
    items,
    water: total,
    wind: air,
    force: total.length(),
    area,
    rho,
    net,
    buoyancy,
    displaced,
    cb,
    cm,
    overturn,
    anchors,
    demand,
    utilisation,
    weak,
    protection,
  }
}
