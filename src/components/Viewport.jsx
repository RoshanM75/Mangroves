import React, { useState, useLayoutEffect, useEffect, useRef, Suspense, useMemo } from 'react'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Physics } from '@react-three/rapier'
import { Vector3, CanvasTexture, Quaternion, PCFSoftShadowMap } from 'three'
import MangroveSeedling from './MangroveSeedling.jsx'
import PartHandles from './PartHandles.jsx'
import { Baseline } from './ShelterAssembly.jsx'
import TidalEnvironment from '../environment/TidalEnvironment.jsx'
import { bottomY } from '../environment/Terrain.jsx'
import { STEP } from '../environment/loads.js'

function propsTop(d) {
  return d.extents.y - d.depth
}
function CameraRig({ view, p, d, frame, axes }) {
  const { camera, size } = useThree()
  const ref = useRef()
  const top = Math.max(
    p.stem / 100 + p.spread * 0.0038,
    d.L - d.depth,
    propsTop(d),
    d.H + (p.tool ? 0.22 : 0),
    p.nesting ? d.stackHeight : 0,
  )
  const floor = bottomY(d, p)
  const focal = (top + floor) / 2 - 0.108
  const span = Math.max(1.55, top - floor + 0.55, d.extents.x * 1.6, d.extents.z * 1.6)
  useLayoutEffect(() => {
    const controls = ref.current
    const target = new Vector3(0, view === 'Top' ? 0 : focal, 0)
    const look = { Perspective: [0.19, 0.345, 1], Front: [0, 0.025, 1], Top: [0, 1, 0.00001] }[view]
    const distance =
      Math.max(view === 'Top' ? 1.29 : span, (1.13 * size.height) / size.width) /
      (2 * Math.tan((camera.fov * Math.PI) / 360))
    camera.position.fromArray(look).normalize().multiplyScalar(distance).add(target)
    controls.target.copy(target)
    controls.update()
  }, [camera, view, frame, size.width, size.height, p.nesting, p.stage])
  const inverse = useMemo(() => new Quaternion(), [])
  useFrame(() => {
    if (!axes.current) return
    inverse.copy(camera.quaternion).invert()
    ;[
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].forEach((axis, i) => {
      const v = new Vector3(...axis).applyQuaternion(inverse)
      const g = axes.current.children[i],
        x = 38 + v.x * 27,
        y = 38 - v.y * 27
      g.firstChild.setAttribute('x2', x)
      g.firstChild.setAttribute('y2', y)
      g.lastChild.setAttribute('transform', `translate(${x} ${y})`)
    })
  })
  return (
    <OrbitControls
      makeDefault
      ref={ref}
      enableDamping
      dampingFactor={0.14}
      minDistance={0.18}
      maxDistance={14}
      maxPolarAngle={Math.PI * 0.54}
    />
  )
}
function Tick({ value }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 200
    canvas.height = 58
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 200, 58)
    ctx.font = 'bold 38px monospace'
    ctx.fillStyle = '#104938'
    ctx.textAlign = 'center'
    ctx.fillText(value + ' cm', 100, 42)
    return new CanvasTexture(canvas)
  }, [value])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <sprite position-x={-0.064} scale={[0.088, 0.026, 1]}>
      <spriteMaterial map={texture} />
    </sprite>
  )
}
function Ruler({ d, p }) {
  const count = Math.ceil(Math.max(p.stem / 100, d.H) * 10)
  return (
    <group>
      <gridHelper
        args={[1.6, 32, '#219583', '#91b5b1']}
        position-y={p.xray ? 0 : Math.max(p.water, 0.01 + p.scour * 0.01) + 0.003}
      />
      <group position-x={-0.33}>
        <mesh position-y={count * 0.05}>
          <boxGeometry args={[0.002, count * 0.1, 0.002]} />
          <meshBasicMaterial color="#087966" />
        </mesh>
        {Array.from({ length: count * 10 + 1 }, (_, k) => (
          <group position-y={k * 0.01} key={k}>
            <mesh>
              <boxGeometry args={[k % 10 ? 0.008 : 0.029, 0.001, 0.001]} />
              <meshBasicMaterial color="#087966" />
            </mesh>
            {k % 10 === 0 && <Tick value={k} />}
          </group>
        ))}
      </group>
    </group>
  )
}
function Shadow({ floor }) {
  return (
    <mesh position-y={floor - 0.005} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[1.65, 1.65]} />
      <shaderMaterial
        transparent
        depthWrite={false}
        vertexShader={
          'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
        }
        fragmentShader={
          'varying vec2 v;void main(){float r=length(v-.5);gl_FragColor=vec4(.10,.18,.16,.32*(1.-smoothstep(.23,.41,r)));}'
        }
      />
    </mesh>
  )
}
export default function Viewport({ view, frame, paused, baseline, plant, fit, ...props }) {
  const axes = useRef()
  const [loading, ready] = useState(true)
  const { env: p, d } = props
  return (
    <>
      {loading && <div className="loading">Loading tidal model…</div>}
      <Canvas
        className="webgl"
        shadows={{ type: PCFSoftShadowMap }}
        dpr={[1, 1.65]}
        camera={{ fov: 28, near: 0.008, far: 40 }}
        gl={{ antialias: true, alpha: true }}
      >
        <CameraRig {...{ view, p, d, frame, axes }} />
        <Shadow floor={bottomY(d, p)} />
        <Suspense fallback={null}>
          <Physics paused={paused} timeStep={STEP} colliders={false}>
            <TidalEnvironment {...props} ready={ready} paused={paused} />
          </Physics>
          <MangroveSeedling {...{ plant, fit }} />
          {props.editor && <PartHandles editor={props.editor} model={props.model} />}
          {baseline && <Baseline {...baseline} />}
          {p.grid && <Ruler {...{ p, d }} />}
        </Suspense>
      </Canvas>
      <svg ref={axes} className="axes" viewBox="0 0 76 76">
        {['#cc6852', '#399569', '#5388c2'].map((color, i) => (
          <g key={color}>
            <line x1="38" y1="38" stroke={color} strokeWidth="1.6" />
            <g>
              <circle r="8" fill={color} />
              <text y="3.4" textAnchor="middle" fill="white">
                {'XYZ'[i]}
              </text>
            </g>
          </g>
        ))}
        <circle cx="38" cy="38" r="3" fill="#455e5a" />
      </svg>
    </>
  )
}
