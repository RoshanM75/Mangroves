import React, { useEffect, useMemo } from 'react'
import { CatmullRomCurve3, Color, Vector3 } from 'three'
import { axial, faces, makeParts, PITCH, stakeRadius } from '../utils/geometry.js'
import { grain, randomSequence } from '../utils/textures.js'

export function useParts(d) {
  const parts = useMemo(() => makeParts(d), [d])
  useEffect(() => () => Object.values(parts).forEach((g) => g.dispose()), [parts])
  return parts
}

function Finish({ d, p, bamboo = false, ghost }) {
  if (ghost || p.xray)
    return (
      <meshBasicMaterial
        wireframe
        transparent
        opacity={ghost === 'stack' ? 0.11 : ghost ? 0.24 : 0.46}
        color={ghost === 'baseline' ? '#106ed7' : '#087568'}
        depthWrite={false}
      />
    )
  const organic = !['Biodegradable PLA', 'HDPE'].includes(p.material)
  const map = bamboo ? grain('bamboo') : organic ? grain('fiber') : null
  const color = new Color(bamboo ? '#a8a34a' : d.material.color).lerp(
    new Color('#888178'),
    (1 - d.remaining) * 0.83,
  )
  return (
    <meshStandardMaterial
      color={color}
      roughness={bamboo ? 0.65 : d.material.roughness}
      map={map}
      bumpMap={map}
      bumpScale={bamboo ? 0.0004 : 0.0013}
    />
  )
}

function PanelSet({ p, d, parts, ghost, offset }) {
  return (
    <>
      {faces.map((angle, i) => (
        <mesh
          name={'Panel ' + (i + 1)}
          castShadow={!ghost}
          receiveShadow
          key={i}
          geometry={parts.panel}
          rotation-y={angle}
          position={axial(angle, offset * 0.17)}
        >
          <Finish {...{ p, d, ghost }} />
        </mesh>
      ))}
      <mesh
        name="Collar"
        geometry={parts.collar}
        castShadow={!ghost}
        receiveShadow
        position-y={offset * 0.075}
      >
        <Finish {...{ p, d, ghost }} />
      </mesh>
    </>
  )
}
function Anchors({ p, d, parts, ghost, offset }) {
  return d.stakes.map((angle, i) => (
    <group key={i} position={axial(angle, d.a + stakeRadius + 0.001 + offset * 0.32)}>
      <mesh name={'Bamboo stake ' + (i + 1)} geometry={parts.stake} castShadow={!ghost} receiveShadow>
        <Finish {...{ p, d, ghost }} bamboo />
      </mesh>
      {!ghost &&
        !p.xray &&
        Array.from({ length: Math.floor((d.L - 0.025) / 0.112) }, (_, k) => (
          <mesh key={k} position-y={0.11 + k * 0.112 - d.depth}>
            <cylinderGeometry args={[0.0151, 0.0151, 0.0025, 24]} />
            <meshStandardMaterial color="#626027" />
          </mesh>
        ))}
    </group>
  ))
}
// Removable lashings are field hardware, excluded from fabrication solids.
function Lashings({ d }) {
  const curve = useMemo(() => {
    const path = []
    for (const a of faces) {
      path.push(new Vector3(...axial(a - PITCH / 2, (d.a + 0.001) * 1.155)))
      if (d.stakes.includes(a)) {
        const center = new Vector3(...axial(a, d.a + 0.015))
        for (let k = -3; k <= 3; k++)
          path.push(center.clone().add(new Vector3(...axial(a + k * 0.57, 0.016))))
      } else path.push(new Vector3(...axial(a, d.a + 0.001)))
    }
    return new CatmullRomCurve3(path, true, 'catmullrom', 0.15)
  }, [d])
  const high = Math.min(d.h - 0.015, d.L - d.depth - 0.018)
  return (high > 0.09 ? [0.034, high] : [high]).map((y) => (
    <group key={y} position-y={y}>
      {[-1, 0, 1].map((i) => (
        <mesh castShadow key={i} position-y={i * 0.003}>
          <tubeGeometry args={[curve, 144, 0.00155, 5, true]} />
          <meshStandardMaterial roughness={0.97} color={i ? '#77522d' : '#4f351f'} />
        </mesh>
      ))}
    </group>
  ))
}

function Wrack({ p, d, offset }) {
  const strands = useMemo(() => {
    const rand = randomSequence()
    return faces.flatMap((a, i) =>
      Array.from({ length: 28 }, (_, k) => {
        const y = d.bottom + d.zone * rand(),
          x = d.W * (rand() - 0.5)
        const points = Array.from(
          { length: 7 },
          (_, j) =>
            new Vector3(
              x + 0.01 * Math.sin(j + k),
              y + 0.032 * Math.sin(j * 0.67 + i) - 0.008 * j,
              d.a + 0.004 + 0.008 * rand(),
            ),
        )
        return { a, curve: new CatmullRomCurve3(points), color: ['#534d13', '#354916', '#787023'][k % 3], k }
      }),
    )
  }, [d])
  return strands.map(
    ({ a, curve, color, k }, i) =>
      k < p.clog * 0.28 && (
        <group key={i} rotation-y={a} position={axial(a, offset * 0.17)}>
          <mesh castShadow>
            <tubeGeometry args={[curve, 12, 0.0045, 5, false]} />
            <meshStandardMaterial color={color} roughness={0.49} />
          </mesh>
        </group>
      ),
  )
}
function PlantingTool({ d }) {
  return (
    <group position-y={d.H}>
      <mesh position-y={0.08}>
        <cylinderGeometry args={[0.018, 0.013, 0.23, 16]} />
        <meshStandardMaterial color="#5c4031" />
      </mesh>
      <mesh position-y={-0.036} scale={[0.0475, 0.088, 0.012]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={d.toolFits ? '#93c6cc' : '#ff1717'} metalness={0.35} />
      </mesh>
    </group>
  )
}

export function Baseline({ d, p }) {
  const parts = useParts(d)
  return <ShelterAssembly {...{ d, p, parts }} ghost="baseline" />
}
export default function ShelterAssembly({ p, d, parts, ghost }) {
  const offset = ghost ? 0 : p.explode / 100
  return (
    <group>
      <PanelSet {...{ d, p, parts, ghost, offset }} />
      <Anchors {...{ d, p, parts, ghost, offset }} />
      {!ghost && (
        <>
          {!p.xray && !offset && <Lashings d={d} />}
          {p.tool && <PlantingTool d={d} />}
          {p.clog > 0 && <Wrack {...{ p, d, offset }} />}
          {p.nesting &&
            [1, 2, 3, 4].map((k) => (
              <group key={k} position-y={d.pitch * k}>
                <PanelSet {...{ d, p, parts }} ghost="stack" offset={0} />
              </group>
            ))}
        </>
      )}
    </group>
  )
}
