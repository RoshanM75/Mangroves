import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Object3D } from 'three'
import { grain, randomSequence } from '../utils/textures.js'
import { sunDirection } from '../utils/clearance.js'

export const RADIUS = 0.49
export function bottomY(d, p) {
  return Math.min(
    -d.depth - 0.012,
    -0.13 + p.scour * 0.01 - Math.abs(Math.tan((p.slope * Math.PI) / 180)) * RADIUS,
  )
}
function elevation(x, z) {
  const m =
    Math.sin(x * 32 + z * 24) * 0.004 + Math.sin(z * 59 + x * 42) * 0.003 + Math.sin(x * 109 - z * 85) * 0.002
  const banks =
    0.067 * Math.exp(-((x + 0.33) ** 2 + (z + 0.18) ** 2) / 0.019) +
    0.062 * Math.exp(-((x - 0.33) ** 2 + (z + 0.17) ** 2) / 0.013)
  return m + banks
}

// Concentric rings follow the top and sides without cracks at the cutaway.
function bedGeometry(floor, scour, slope, side) {
  const positions = [],
    colors = [],
    uv = [],
    indices = []
  const rand = randomSequence(),
    segments = 144,
    rings = side ? 32 : 48
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j <= segments; j++) {
      const a = (j * 2 * Math.PI) / segments,
        f = i / rings,
        r = RADIUS * (side ? 1 : f)
      const x = r * Math.cos(a),
        z = r * Math.sin(a)
      const surface = scour + slope * x + elevation(x, z) + 0.003 * (rand() - 0.5)
      let y = surface
      if (side) y = floor + (surface - floor) * f
      positions.push(x, y, z)
      if (side) uv.push((9 * j) / segments, 14 * y)
      else uv.push(x * 4, z * 4)
      const layer =
        Math.sin(y * 146 + Math.sin(a * 4) * 1.3 + Math.sin(a * 15) * 0.34) * 0.14 +
        Math.sin(y * 47 + Math.sin(a * 3) * 0.55) * 0.12
      const color = new Color(side ? '#997257' : '#ac956d')
      color.multiplyScalar((side ? 0.78 + layer + 0.19 * f : 1.16) + rand() * 0.29)
      colors.push(...color.toArray())
      if (j && i) {
        const k = i * (segments + 1) + j,
          l = k - segments - 1
        if (side) indices.push(l - 1, k - 1, k, k, l, l - 1)
        else indices.push(l - 1, l, k, k, k - 1, l - 1)
      }
    }
  const geo = new BufferGeometry()
  geo.setIndex(indices)
  for (const [k, v, size] of [
    ['position', positions, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(k, new Float32BufferAttribute(v, size))
  geo.computeVertexNormals()
  return geo
}
function Rocks({ slope, scour }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const rand = randomSequence(801),
      obj = new Object3D()
    for (let i = 0; i < 420; i++) {
      const a = rand() * Math.PI * 2,
        r = 0.17 + Math.sqrt(rand()) * 0.3
      const x = r * Math.cos(a),
        z = r * Math.sin(a),
        s = 0.002 + rand() ** 5 * 0.014
      obj.position.set(x, scour + slope * x + elevation(x, z), z)
      obj.rotation.set(rand(), a, rand())
      obj.scale.set(s * 1.3, s * 0.7, s)
      obj.updateMatrix()
      ref.current.setMatrixAt(i, obj.matrix)
      ref.current.setColorAt(i, new Color(['#635541', '#988673', '#b8aa92', '#574535'][i % 4]))
    }
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.instanceColor.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [slope, scour])
  return (
    <instancedMesh ref={ref} args={[null, null, 420]} castShadow receiveShadow>
      <dodecahedronGeometry />
      <meshStandardMaterial roughness={0.78} />
    </instancedMesh>
  )
}

function Reeds({ scour, slope }) {
  const geometry = useMemo(() => {
    const rand = randomSequence(888),
      pts = [],
      colors = []
    for (const [cx, cz] of [
      [-0.34, -0.17],
      [0.345, -0.165],
      [-0.29, -0.24],
      [0.31, -0.21],
    ]) {
      for (let i = 0; i < 55; i++) {
        const x = cx + 0.063 * (rand() - 0.5),
          z = cz + 0.072 * (rand() - 0.5)
        const y = scour + slope * x + elevation(x, z) - 0.012
        const lean = (rand() - 0.5) * 0.08,
          h = 0.035 + 0.078 * rand(),
          w = 0.001 + rand() * 0.004
        const mid = [x + lean * 0.4, y + h * 0.68, z + 0.01],
          tip = [x + lean, y + h, z + 0.02]
        const base = [x - w, y, z],
          off = [x + w, y, z],
          b = [mid[0] + w, mid[1], mid[2]]
        pts.push(...base, ...off, ...mid, ...mid, ...off, ...b, ...mid, ...b, ...tip)
        const col = new Color(['#6d862e', '#899439', '#86ac42', '#476126'][i % 4])
        for (let j = 0; j < 9; j++)
          colors.push(
            ...col
              .clone()
              .multiplyScalar(0.46 + 0.1 * j)
              .toArray(),
          )
      }
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
    geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return geo
  }, [scour, slope])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} castShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} />
    </mesh>
  )
}

const waterVertex = `
varying vec3 vPos;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  vPos=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const waterFragment = `
varying vec3 vPos;
uniform float t,level,bed,slope,speed,bearing;
uniform vec3 light;
uniform bool side;
float waves(vec2 p){
  p=mat2(sin(bearing),cos(bearing),-cos(bearing),sin(bearing))*p;
  p.x-=t*(.022+.11*speed);
  return sin(p.x*48.+sin(p.y*39.+t)*1.7+t)*.0024
    + sin(p.y*76.+p.x*25.-t*2.+sin(p.x*44.))*.0018
    + cos(p.y*133.-p.x*32.+sin(p.x*61.+t)*3.+t)*.00085
    + sin(286.*length(p*vec2(.55,1.))+t*3.)*.00024;
}
void main(){
  vec2 p=vPos.xz;
  float h=waves(p);
  float depth=level-bed-slope*p.x;
  if(depth<-.01 || (side && vPos.y<bed+slope*p.x-.007))discard;
  vec3 n=normalize(vec3(h-waves(p+vec2(.002,0)),.002,h-waves(p+vec2(0,.002))));
  vec3 eye=normalize(cameraPosition-vPos);
  float l=pow(max(0.,dot(n,normalize(eye+vec3(light.x*.35,.6,-.86)))),340.);
  float ripple=smoothstep(.002,.006,h);
  vec3 teal=mix(vec3(.012,.18,.18),vec3(.13,.69,.72),clamp(.45+h*58.+n.z*.45,0.,1.));
  float alpha=mix(.65,.24,smoothstep(.10,.38,depth));
  if(side){
    float waterline=(1.-smoothstep(0.,.004,level-vPos.y+h*.48));
    teal=mix(vec3(.008,.14,.14),vec3(.07,.47,.49),.94-clamp((level-vPos.y)*8.,0.,.8));
    teal+=.05*h*100.+waterline*.43;
    alpha=mix(.8,.32,smoothstep(.1,.36,depth));
  }else{
    float rim=smoothstep(.485,.49,length(p));
    teal+=.15*ripple+.66*l+rim*.42;
    alpha+=rim*.25+.06*ripple+.19*l;
  }
  gl_FragColor=vec4(teal,min(.94,alpha));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
function Water({ p, slope, scour, paused }) {
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      bearing: { value: (p.direction * Math.PI) / 180 },
      speed: { value: p.velocity },
      light: { value: sunDirection(p.time) },
      bed: { value: scour },
      slope: { value: slope },
      level: { value: p.water },
    }),
    [p.direction, p.velocity, p.time, p.water, scour, slope],
  )
  const ticks = useRef(0)
  useFrame((_, dt) => {
    if (!paused) ticks.current += Math.min(dt, 0.5)
    uniforms.t.value = ticks.current
  })
  const h = Math.max(0.001, p.water - scour + Math.abs(slope) * RADIUS + 0.012)
  const params = {
    vertexShader: waterVertex,
    fragmentShader: waterFragment,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  }
  return (
    <group position-y={p.water}>
      <mesh rotation-x={-Math.PI / 2} renderOrder={2}>
        <circleGeometry args={[RADIUS, 176]} />
        <shaderMaterial {...params} uniforms={{ ...uniforms, side: { value: false } }} />
      </mesh>
      <mesh position-y={-h * 0.5} renderOrder={1}>
        <cylinderGeometry args={[RADIUS, RADIUS, h, 176, 1, true]} />
        <shaderMaterial {...params} uniforms={{ ...uniforms, side: { value: true } }} />
      </mesh>
    </group>
  )
}

export default function Terrain({ p, d, paused }) {
  const scour = Math.round(p.scour * 4) / 400,
    floor = bottomY(d, { ...p, scour: scour * 100 }),
    slope = Math.tan((p.slope * Math.PI) / 180)
  const bed = useMemo(
    () => [false, true].map((side) => bedGeometry(floor, scour, slope, side)),
    [floor, scour, slope],
  )
  useEffect(() => () => bed.forEach((g) => g.dispose()), [bed])
  const sun = sunDirection(Math.min(18, Math.max(6, p.time))).multiplyScalar(2)
  const daylight = p.time >= 6 && p.time <= 18
  const cloud = Math.min(0.68, p.rain * 0.012)
  return (
    <>
      {p.rain > 0 && <Rain p={p} paused={paused} />}
      <hemisphereLight
        args={[p.air >= 35 ? '#ffe1b5' : '#fffefa', '#e2e6ee', daylight ? 1.68 - cloud : 0.45]}
      />
      <directionalLight
        position={sun}
        intensity={daylight ? (1 + (2.1 * sun.y) / 2) * (1 - cloud) : 0}
        color="#fff6da"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.0013}
        shadow-bias={-0.00012}
        shadow-camera-left={-0.95}
        shadow-camera-right={0.95}
        shadow-camera-top={1.4}
        shadow-camera-bottom={-1.4}
        shadow-camera-near={0.1}
        shadow-camera-far={5}
      />
      <directionalLight intensity={daylight ? 1.12 : 0.35} position={[1, 1, -2]} color="#ebfaff" />
      {bed.map((geo, i) => (
        <mesh key={i} geometry={geo} receiveShadow>
          <meshStandardMaterial
            side={DoubleSide}
            map={grain('mud')}
            bumpMap={grain('mud')}
            bumpScale={i ? 0.001 : 0.0025}
            vertexColors
            roughness={i ? 0.99 : 0.64}
            transparent={p.xray}
            opacity={p.xray ? 0.17 : 1}
            depthWrite={!p.xray}
          />
        </mesh>
      ))}
      {!p.xray && (
        <>
          <Rocks {...{ scour, slope }} />
          <Reeds {...{ scour, slope }} />
        </>
      )}
      {p.water > scour - Math.abs(slope) * RADIUS && !p.xray && <Water {...{ p, slope, scour, paused }} />}
    </>
  )
}

function Rain({ p, paused }) {
  const points = useMemo(() => {
    const rand = randomSequence(172)
    const points = []
    for (let i = 0; i < 600; i++) {
      const r = 0.48 * Math.sqrt(rand()),
        a = rand() * Math.PI * 2,
        y = rand()
      points.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a) * r, y + 0.027, Math.sin(a) * r)
    }
    return new Float32BufferAttribute(points, 3)
  }, [])
  const phase = useMemo(() => points.clone(), [points])
  const ref = useRef(),
    t = useRef(0)
  useFrame((_, dt) => {
    if (!paused) t.current += Math.min(0.1, dt)
    const count = Math.ceil(Math.min(p.rain * 8, 600))
    const ang = (p.windDir * Math.PI) / 180,
      lean = Math.min(0.045, p.wind * 0.002)
    for (let k = 0; k < count * 2; k += 2) {
      const y = 1.12 - ((phase.getY(k) + t.current * 1.1) % 1.12) + Math.max(0, p.water)
      points.setY(k, y)
      points.setXYZ(
        k + 1,
        points.getX(k) - lean * Math.sin(ang),
        y + 0.029,
        points.getZ(k) + lean * Math.cos(ang),
      )
    }
    points.needsUpdate = true
    ref.current.setDrawRange(0, count * 2)
  })
  return (
    <lineSegments frustumCulled={false}>
      <bufferGeometry ref={ref}>
        <primitive object={points} attach="attributes-position" />
      </bufferGeometry>
      <lineBasicMaterial color="#4287a2" transparent opacity={0.4} depthWrite={false} />
    </lineSegments>
  )
}
