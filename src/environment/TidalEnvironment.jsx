import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  RigidBody,
  CuboidCollider,
  CylinderCollider,
  useBeforePhysicsStep,
  useAfterPhysicsStep,
  useSpringJoint,
  interactionGroups,
} from '@react-three/rapier'
import { Vector3 } from 'three'
import { axial, faces, stakeRadius, clamp, g } from '../utils/geometry.js'
import { STEP, STORM_DURATION, initialReading, soil, flow, waveForce } from './loads.js'
import ShelterAssembly from '../components/ShelterAssembly.jsx'
import { grain } from '../utils/textures.js'
import Terrain from './Terrain.jsx'

function StakeSprings({ body, bed, anchor, k, mass }) {
  const [x, y, z] = anchor
  const damp = 1.25 * Math.sqrt(k * mass)
  useSpringJoint(bed, body, [[x - 0.3, y, z], anchor, 0.3, k, damp])
  useSpringJoint(bed, body, [[x, y - 0.3, z], anchor, 0.3, k, damp])
  useSpringJoint(bed, body, [[x, y, z - 0.3], anchor, 0.3, k, damp])
  return null
}

function Driftwood({ p, d, commands }) {
  const ref = useRef(),
    wood = useRef()
  useBeforePhysicsStep(() => {
    const b = ref.current
    if (!b) return
    const { x, y } = b.translation(),
      v = b.linvel()
    if (x > 0.52 || y < -0.5) {
      b.setEnabled(false)
      wood.current.visible = false
      return
    }
    // Floating log with linearized heave and drag towards ambient flow.
    const surface = Math.max(p.water, p.scour / 100 + x * Math.tan((p.slope * Math.PI) / 180) + 0.023)
    b.resetForces(true)
    b.addForce({ x: 2.1 * (p.velocity - v.x), y: 38 * (surface - y) - 6 * v.y, z: -v.z }, true)
  })
  return (
    <RigidBody
      ref={ref}
      ccd
      onCollisionEnter={({ other }) => {
        if (other.rigidBodyObject?.name === 'shelter') commands.current.impact = true
      }}
      colliders={false}
      gravityScale={0}
      position={[-Math.max(0.37, d.a + 0.11), Math.max(p.water, p.scour * 0.01 + 0.03), 0.02]}
      linearVelocity={[0.48, 0, 0]}
      angularDamping={1.6}
    >
      <CylinderCollider
        args={[0.135, 0.023]}
        rotation={[Math.PI / 2, 0, 0]}
        mass={0.36}
        restitution={0.23}
        collisionGroups={interactionGroups(2, [0, 1, 3])}
      />
      <group ref={wood}>
        <mesh castShadow rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.019, 0.025, 0.27, 10]} />
          <meshStandardMaterial map={grain('bamboo')} color="#865431" />
        </mesh>
        <mesh rotation-z={-0.93} position={[0.022, 0.012, 0.053]} castShadow>
          <cylinderGeometry args={[0.005, 0.012, 0.08, 7]} />
          <meshStandardMaterial color="#583d29" />
        </mesh>
      </group>
    </RigidBody>
  )
}

function Experiment({ p, d, parts, bom, commands, report, anchors }) {
  const body = useRef(),
    bed = useRef()
  const [released, release] = useState(false)
  const run = useRef({ ticks: 0, elapsed: Infinity, over: 0, load: 0, reading: initialReading(), window: [] })
  useBeforePhysicsStep(() => {
    const b = body.current,
      sim = run.current
    if (!b || sim.frozen) return
    const r = sim.reading
    if (commands.current.surge) {
      sim.elapsed = 0
      commands.current.surge = false
    }
    const { area, center } = flow(p, d, b.translation().y)
    const load = waveForce(p, area, sim.ticks * STEP, sim.elapsed)
    sim.load = load
    sim.elapsed += STEP
    sim.ticks++
    const pos = b.translation()
    const cp = new Vector3(0, center, 0).applyQuaternion(b.rotation()).add(pos)
    b.resetForces(true)
    b.resetTorques(true)
    // Static soil bearing supports weight until pullout. After release the
    // bed collider and gravity take over; buoyancy fades above the surface.
    const buoy = bom.buoyancy * clamp((p.water - pos.y) / Math.max(0.001, p.water))
    b.addForce({ x: 0, y: r.failed ? buoy : Math.max(bom.mass * g, buoy), z: 0 }, true)
    b.addForceAtPoint({ x: load, y: 0, z: 0 }, cp, true)
    const demand = Math.hypot(load, Math.max(0, -bom.net)) * (1 + center / (d.a + 0.08))
    sim.over = demand > anchors.strength ? sim.over + STEP : 0
    if (
      !r.failed &&
      (sim.over > 0.15 || anchors.strength <= 0 || r.tilt > 30 || r.shift > Math.max(0.04, d.depth * 0.55))
    ) {
      r.failed = true
      release(true)
    }
  })
  useAfterPhysicsStep(() => {
    const sim = run.current,
      b = body.current
    if (!b || sim.frozen) return
    const r = sim.reading,
      q = b.rotation(),
      pos = b.translation()
    r.tilt = (Math.acos(clamp(1 - 2 * (q.x * q.x + q.z * q.z), -1, 1)) * 180) / Math.PI
    r.shift = Math.hypot(pos.x, pos.y, pos.z)
    r.storm = sim.elapsed < STORM_DURATION
    r.position = { ...pos }
    r.rotation = { ...q }
    r.force = sim.load
    r.impact = !!commands.current.impact
    // Credit a load only after a further half-second without failure.
    if (!r.failed) {
      sim.window.push(r.force)
      if (sim.window.length > 30) r.peak = Math.max(r.peak, sim.window.shift())
    }
    if (r.failed && r.shift > 0.49) {
      b.setBodyType(1, true) // stop at test section boundary
      sim.frozen = true
      r.storm = false
    }
    if (sim.ticks % 6 === 0 || sim.frozen) {
      r.history = [...r.history.slice(-59), r.force]
      report({ ...r })
    }
  })
  const k = anchors.stiffness / p.count
  return (
    <>
      <RigidBody type="fixed" ref={bed} colliders={false}>
        <CuboidCollider
          position={[
            0,
            Math.min(p.scour / 100, 0) - 0.05 - Math.abs(Math.tan((p.slope * Math.PI) / 180)) * d.a * 1.2,
            0,
          ]}
          rotation={[0, 0, (p.slope * Math.PI) / 180]}
          args={[2, 0.05, 2]}
          friction={p.grip / 100}
          collisionGroups={interactionGroups(3, [0, 2])}
        />
      </RigidBody>
      <RigidBody
        name="shelter"
        ref={body}
        colliders={false}
        canSleep={false}
        linearDamping={released ? 2.1 : 3}
        angularDamping={released ? 2 : 5}
        ccd
      >
        {faces.map((a, i) => (
          <CuboidCollider
            key={i}
            args={[d.W / 2, d.H / 2, d.t / 2]}
            position={axial(a, d.a - d.t / 2, d.H / 2)}
            rotation={[0, a, 0]}
            mass={bom.masses.panel + bom.masses.collar / 6}
            collisionGroups={interactionGroups(0, [2, 3])}
          />
        ))}
        {d.stakes.map((a) => (
          <CylinderCollider
            key={a}
            args={[d.L / 2, stakeRadius]}
            position={axial(a, d.a + 0.015, d.L / 2 - d.depth)}
            mass={bom.masses.stake}
            collisionGroups={interactionGroups(1, [2])}
          />
        ))}
        <ShelterAssembly {...{ p, d, parts }} />
      </RigidBody>
      {!released &&
        k > 0 &&
        d.stakes.map((angle, i) => (
          <StakeSprings
            key={[angle, k, anchors.embed[i]].join('-')}
            bed={bed}
            body={body}
            anchor={axial(angle, d.a + 0.015, -0.5 * anchors.embed[i])}
            k={k}
            mass={bom.mass / p.count}
          />
        ))}
    </>
  )
}
export default function TidalEnvironment({ experimentKey, debris, ready, paused, ...props }) {
  const { p, d } = props
  useEffect(() => ready(false), [ready])
  const anchors = useMemo(() => soil(p, d), [d, p.grip, p.scour, p.slope])
  return (
    <>
      <Terrain p={p} d={d} paused={paused} />
      <Experiment key={experimentKey} {...props} anchors={anchors} />
      {debris > 0 && <Driftwood p={p} d={d} key={debris} commands={props.commands} />}
    </>
  )
}
