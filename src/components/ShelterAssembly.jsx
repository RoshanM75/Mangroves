import React, { useMemo, useEffect } from 'react'
import { Color, CatmullRomCurve3, Vector3 } from 'three'
import { grain, randomSequence } from '../utils/textures.js'
import { assemble } from '../lab/assembly.js'
import { axial } from '../utils/geometry.js'

export function useModel(p, design) {
  const model = useMemo(
    () => assemble(p, design),
    [
      design,
      p.width,
      p.height,
      p.opening,
      p.thickness,
      p.openness,
      p.count,
      p.length,
      p.insertion,
      p.age,
      p.material,
      p.soak,
    ],
  )
  useEffect(() => () => model.dispose(), [model])
  return model
}
function Finish({ p, item, ghost, selected }) {
  if (ghost || p.xray)
    return (
      <meshBasicMaterial
        wireframe
        transparent
        opacity={ghost === 'stack' ? 0.13 : ghost ? 0.25 : 0.51}
        depthWrite={false}
        color={selected ? '#f67c16' : ghost === 'baseline' ? '#106ed7' : '#087568'}
      />
    )
  const { material, retention } = item
  const map =
    material.name === 'Bamboo'
      ? grain('bamboo')
      : ['HDPE', 'Biodegradable PLA'].includes(material.name)
        ? null
        : grain('fiber')
  const color = new Color(material.color).lerp(new Color('#888178'), (1 - retention) * 0.8)
  return (
    <meshStandardMaterial
      color={color}
      roughness={material.roughness}
      map={map}
      bumpMap={map}
      bumpScale={item.tip ? 0.0004 : 0.0013}
      emissive={selected ? '#bc5a09' : '#000'}
      emissiveIntensity={0.62}
    />
  )
}
function Wrack({ item, d, clog }) {
  const strands = useMemo(() => {
    const rand = randomSequence(19 + item.index)
    return Array.from({ length: Math.max(3, Math.round(65 / d.n)) }, (_, k) => {
      const point = item.center.clone()
      const angle = item.angle
      const v = new Vector3(...axial(angle, 1)),
        side = new Vector3(v.z, 0, -v.x)
      const x = (rand() - 0.5) * d.W,
        y = (rand() - 0.55) * item.size.y * 0.75
      return new CatmullRomCurve3(
        Array.from({ length: 8 }, (_, j) =>
          point
            .clone()
            .addScaledVector(side, x + 0.012 * Math.sin(j + k))
            .addScaledVector(v, 0.004 + 0.005 * rand() + item.thickness * 0.5 + ((d.top - d.a) * y) / d.h)
            .add(new Vector3(0, y + 0.025 * Math.sin(j * 0.72 + k) - 0.004 * j, 0)),
        ),
      )
    })
  }, [item, d])
  return strands.slice(0, Math.ceil((strands.length * clog) / 100)).map((path, i) => (
    <mesh key={i}>
      <tubeGeometry args={[path, 10, 0.0035, 4, false]} />
      <meshStandardMaterial color={['#4b5716', '#70782e', '#4f4e0f'][i % 3]} />
    </mesh>
  ))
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
export function Baseline({ p, design }) {
  const model = useModel(p, design)
  return <ShelterAssembly model={model} p={p} ghost="baseline" />
}
export default function ShelterAssembly({ p, model, ghost, selected, select }) {
  const { parts, d } = model
  const offset = ghost ? 0 : p.explode / 100
  return (
    <group>
      {parts.map((item) => {
        if (ghost === 'stack' && item.tip) return null
        const pos = ['Collar', 'Top cap', 'Reinforcement ring'].includes(item.kind)
          ? [0, 0.12 * offset, 0]
          : axial(item.angle, (item.tip ? 0.32 : 0.17) * offset)
        return (
          <group key={item.id} position={pos}>
            <mesh
              name={item.label}
              geometry={item.geom}
              castShadow={!ghost}
              receiveShadow={!ghost}
              onClick={
                ghost
                  ? undefined
                  : (e) => {
                      if (e.delta < 5) {
                        e.stopPropagation()
                        select(item.id)
                      }
                    }
              }
            >
              <Finish p={p} item={item} ghost={ghost} selected={!ghost && selected === item.id} />
            </mesh>
            {!ghost && p.clog > 0 && item.openness > 0 && !p.xray && (
              <Wrack item={item} d={d} clog={p.clog} />
            )}
          </group>
        )
      })}
      {!ghost && p.tool && <PlantingTool d={d} />}
      {!ghost &&
        p.nesting &&
        [1, 2, 3, 4].map((i) => (
          <group key={i} position-y={i * d.pitch}>
            <ShelterAssembly {...{ p, model }} ghost="stack" />
          </group>
        ))}
    </group>
  )
}
