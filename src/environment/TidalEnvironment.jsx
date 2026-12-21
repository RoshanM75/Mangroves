import React, { useMemo, useEffect, useRef } from 'react'
import {
  RigidBody,
  TrimeshCollider,
  CuboidCollider,
  CylinderCollider,
  useBeforePhysicsStep,
  useAfterPhysicsStep,
  interactionGroups,
} from '@react-three/rapier'
import { Vector3 } from 'three'
import { clamp } from '../utils/geometry.js'
import { initialReading, STEP, STORM_DURATION } from './loads.js'
import { scenario, advance, wave, duration } from './scenarios.js'
import { brace, massPropertiesFor } from './support.js'
import { loads, poseOf, toward } from './forces.js'
import Terrain from './Terrain.jsx'
import ShelterAssembly from '../components/ShelterAssembly.jsx'

function Driftwood({ env, d, commands }) {
  const ref = useRef()
  const [start] = React.useState(() => env)
  const direction = toward(start.direction + start.driftBearing),
    length = start.driftLength / 100
  const mass = start.driftMass,
    plastic = start.object === 'Plastic float'
  const spawn = direction.clone().multiplyScalar(-Math.max(0.38, d.a + 0.12))
  spawn.y = start.water
  const velocity = direction.clone().multiplyScalar(start.driftSpeed)
  useBeforePhysicsStep(() => {
    const b = ref.current
    if (!b || !b.isEnabled()) return
    const pos = b.translation(),
      u = b.linvel()
    if (Math.hypot(pos.x, pos.z) > 0.88 || pos.y < -0.55) {
      b.setEnabled(false)
      return
    }
    const force = toward(env.direction)
      .multiplyScalar(env.velocity)
      .sub(new Vector3().copy(u))
      .multiplyScalar(mass * 3)
    force.y = mass * (85 * (Math.max(env.water, env.scour * 0.01 + 0.023) - pos.y) - 11 * u.y)
    b.resetForces(true)
    b.addForce(force, true)
  })
  const collider = {
    mass,
    restitution: plastic ? 0.44 : 0.18,
    collisionGroups: interactionGroups(2, [0, 1, 3]),
  }
  return (
    <RigidBody
      ref={ref}
      ccd
      gravityScale={0}
      colliders={false}
      position={spawn.toArray()}
      linearVelocity={velocity.toArray()}
      rotation={[0, -Math.atan2(direction.z, direction.x), 0]}
      onCollisionEnter={({ other }) => {
        if (other.rigidBodyObject?.name === 'shelter') commands.current.impact = true
      }}
      onContactForce={({ other, totalForceMagnitude }) => {
        if (other.rigidBodyObject?.name === 'shelter')
          commands.current.impulse = (commands.current.impulse || 0) + totalForceMagnitude * STEP
      }}
    >
      {plastic ? (
        <CuboidCollider args={[0.018, 0.02, length / 2]} {...collider} />
      ) : (
        <CylinderCollider args={[length / 2, 0.023]} rotation={[Math.PI / 2, 0, 0]} {...collider} />
      )}
      <mesh castShadow rotation-x={Math.PI / 2}>
        {plastic ? (
          <boxGeometry args={[0.036, length, 0.04]} />
        ) : (
          <cylinderGeometry args={[0.02, 0.025, length, 14]} />
        )}
        <meshStandardMaterial
          color={plastic ? '#ee9032' : '#835530'}
          map={null}
          roughness={plastic ? 0.25 : 0.9}
        />
      </mesh>
    </RigidBody>
  )
}

// The body is one assembled rigid object. Use exact contact meshes and mass
// centroids, with positive box-based principal inertia for each part.
function PartCollider({ item }) {
  const massProperties = useMemo(() => massPropertiesFor(item), [item])
  return (
    <TrimeshCollider
      args={[item.geom.attributes.position.array, item.indices]}
      massProperties={massProperties}
      collisionGroups={interactionGroups(item.tip ? 1 : 0, item.tip ? [2] : [2, 3])}
    />
  )
}
function Experiment({ p, env, model, data, commands, report, select, selected }) {
  const body = useRef()
  const run = useRef({
    ticks: 0,
    hours: 0,
    pulse: Infinity,
    over: 0,
    r: initialReading(),
    pending: [],
    state: { clog: p.clog, scour: p.scour },
  })
  useBeforePhysicsStep(() => {
    const b = body.current,
      sim = run.current
    if (!b || sim.frozen) return
    const r = sim.r
    if (commands.current.surge) {
      sim.pulse = 0
      commands.current.surge = false
    }
    const dt = Math.min((p.rate * STEP) / 3600, Math.max(0, duration(p, data) - sim.hours))
    const conditions = scenario(p, sim.hours, data)
    const env = wave(advance(conditions, sim.state, dt), STEP * sim.ticks)
    const pose = poseOf({ position: b.translation(), rotation: b.rotation() })
    const load = loads(model, env, pose, b, sim.pulse)
    b.resetForces(true)
    b.resetTorques(true)
    for (const { force, at } of load.actions) b.addForceAtPoint(force, at, true)
    if (!r.failed) brace(b, load, pose, model)
    sim.over = load.demand > 1 || load.utilisation > 1 ? sim.over + STEP : 0
    if (
      !r.failed &&
      (sim.over > 0.15 ||
        !load.anchors.lateral ||
        r.tilt > 30 ||
        r.shift > Math.max(0.04, model.d.depth * 0.55))
    ) {
      r.failed = true
      r.failure =
        load.utilisation > 1
          ? 'Strength limit · ' + load.weak
          : !load.anchors.lateral
            ? 'No embedment'
            : r.tilt > 30
              ? 'Excess tilt'
              : 'Anchor capacity'
      r.firstFailureHour = sim.hours
    }
    r.hours = sim.hours
    r.env = env
    r.force = load.force
    r.load = load
    r.storm = sim.pulse < STORM_DURATION
    r.peakMoment = Math.max(r.peakMoment || 0, load.overturn)
    r.heatExposure =
      (r.heatExposure || 0) +
      dt * Math.max(0, load.protection.heat - p.heatLimit) * (load.protection.submerged ? 0 : 1)
    r.dryRun = load.protection.wet ? 0 : (r.dryRun || 0) + dt
    r.longestDry = Math.max(r.longestDry || 0, r.dryRun)
    r.submergedRun = load.protection.submerged ? (r.submergedRun || 0) + dt : 0
    r.longestSubmerged = Math.max(r.longestSubmerged || 0, r.submergedRun)
    r.wetHours = (r.wetHours || 0) + (load.protection.wet ? dt : 0)
    r.submergedHours = (r.submergedHours || 0) + (load.protection.submerged ? dt : 0)
    r.rimHours = (r.rimHours || 0) + (load.protection.overTop ? dt : 0)
    sim.hours += dt
    sim.ticks++
    sim.pulse += STEP
    if (conditions.done) {
      sim.frozen = true
      r.ended = true
    }
  })
  useAfterPhysicsStep(() => {
    const sim = run.current,
      b = body.current,
      r = sim.r
    if (!b || sim.stopped) return
    const q = b.rotation(),
      pos = b.translation()
    r.tilt = (Math.acos(clamp(1 - 2 * (q.x * q.x + q.z * q.z), -1, 1)) / Math.PI) * 180
    r.shift = Math.hypot(pos.x, pos.y, pos.z)
    r.position = { ...pos }
    r.rotation = { ...q }
    r.impact = !!commands.current.impact
    r.impulse = commands.current.impulse || 0
    if (!r.failed) {
      sim.pending.push(r.force)
      if (sim.pending.length > 30) r.peak = Math.max(r.peak, sim.pending.shift())
    }
    if (r.failed && r.shift > 0.49) sim.frozen = true
    if (sim.frozen) {
      sim.stopped = true
      b.setBodyType(1, true)
      r.storm = false
    }
    if (sim.ticks % 6 === 0 || sim.stopped || sim.ticks === 1) {
      r.history = [...r.history.slice(-59), r.force]
      report({ ...r })
    }
  })
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[2, 0.05, 2]}
          position={[
            0,
            Math.min(env.scour / 100, 0) -
              0.052 -
              Math.abs(Math.tan((p.slope * Math.PI) / 180)) * model.d.a * 1.4,
            0,
          ]}
          rotation={[0, 0, (p.slope * Math.PI) / 180]}
          friction={p.grip / 100}
          collisionGroups={interactionGroups(3, [0, 2])}
        />
      </RigidBody>
      <RigidBody
        name="shelter"
        ref={body}
        colliders={false}
        canSleep={false}
        linearDamping={3}
        angularDamping={5}
        ccd
      >
        {model.parts.map((item) => (
          <PartCollider key={item.id} item={item} />
        ))}
        <ShelterAssembly p={env} {...{ model, select, selected }} />
      </RigidBody>
    </>
  )
}
export default function TidalEnvironment({ experimentKey, debris, ready, paused, ...props }) {
  const { env, d, commands } = props
  useEffect(() => ready(false), [ready])
  return (
    <>
      <Terrain p={env} d={d} paused={paused} />
      <Experiment key={experimentKey + Boolean(props.editor)} {...props} />
      {debris > 0 && <Driftwood key={debris} {...{ env, d, commands }} />}
    </>
  )
}
