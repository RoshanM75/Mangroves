import React, { useMemo, useEffect } from 'react'
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three'
import { axial } from '../utils/geometry.js'

const vec = (...p) => new Vector3(...p)
function branch(id, kind, points, radius, color) {
  const curve = new CatmullRomCurve3(points)
  const geometry = new TubeGeometry(curve, 48, radius, 9, false)
  return { id, kind, geometry, color, samples: curve.getPoints(Math.ceil(curve.getLength() / 0.002)), radius }
}

// Build a cupped, twisted leaf blade with a midrib, secondary veins and a
// smooth bending axis. Sample the same surface more densely for fit tests.
function blade(i, origin, theta, length, up, droop, tint) {
  const forward = vec(...axial(theta, 1)),
    side = vec(forward.z, 0, -forward.x)
  const point = (u, v) => {
    const width = length * 0.26 * Math.pow(Math.max(0, Math.sin(Math.PI * u ** 1.15)), 0.76)
    const twist = 0.37 * Math.sin(theta + 2 * u) + 0.3 * Math.cos(i)
    const y =
      length * (up * u + droop * Math.sin(Math.PI * u)) +
      width * (v * twist - 0.25 * Math.abs(v) + 0.12 * v * v)
    return origin
      .clone()
      .addScaledVector(forward, length * u)
      .addScaledVector(side, width * v + length * 0.07 * Math.sin(Math.PI * u))
      .add(vec(0, y, 0))
  }
  const positions = [],
    colors = [],
    indices = [],
    samples = []
  const cols = [-1, -0.85, -0.6, -0.32, -0.035, 0, 0.035, 0.32, 0.6, 0.85, 1]
  const steps = 64,
    base = new Color(tint)
  for (let j = 0; j <= steps; j++) {
    const u = j / steps
    cols.forEach((v, k) => {
      positions.push(...point(u, v).toArray())
      const vein = Math.pow(Math.max(0, Math.cos(70 * (u - 0.15 * Math.abs(v)))), 9)
      const color =
        v === 0
          ? new Color('#b9d355')
          : base.clone().multiplyScalar(0.72 + u * 0.42 + 0.14 * vein + 0.09 * Math.cos(v * 7 + i))
      colors.push(...color.toArray())
      if (j > 0 && k > 0) {
        const n = j * cols.length + k,
          m = n - cols.length
        indices.push(m - 1, m, n - 1, m, n, n - 1)
      }
    })
  }
  const count = Math.ceil(length / 0.0025)
  for (let j = 0; j <= count; j++) {
    for (let k = -8; k <= 8; k++) samples.push(point(j / count, k / 8))
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return { id: 'leaf' + i, kind: 'leaf', geometry, samples, radius: 0.0014 }
}

export function usePlant({ stage, stem, spread, roots, age }) {
  const plant = useMemo(() => {
    const H = stem / 100,
      R = spread / 200,
      rootR = (roots / 100) * (1 + age / 48)
    const young = stage.startsWith('Week'),
      mature = stage.startsWith('Month 6')
    const stemAt = (u) => vec(0.007 * Math.sin(u * 8) * u, H * u, 0.008 * Math.sin(u * 4))
    const parts = [
      branch(
        'stem',
        'stem',
        Array.from({ length: 10 }, (_, i) => stemAt(i / 9)),
        young ? 0.005 : 0.006,
        '#6b7c32',
      ),
    ]
    if (young) {
      // Fleshy elongated hypocotyl of a viviparous propagule.
      const length = H * 0.7
      const geometry = new SphereGeometry(1, 16, 24)
      geometry.scale(0.011, length / 2, 0.011)
      geometry.translate(0, length / 2, 0)
      parts.push({
        id: 'propagule',
        kind: 'propagule',
        geometry,
        color: '#818633',
        samples: Array.from({ length: 80 }, (_, i) => vec(0, (length * i) / 79, 0)),
        radius: 0.011,
      })
    }
    const rootCount = young ? 3 : mature ? 7 : 5
    for (let i = 0; i < rootCount; i++) {
      const theta = (i * 2 * Math.PI) / rootCount
      const base = Math.min(0.4 * H, rootR * 1.6)
      parts.push(
        branch(
          'root' + i,
          'root',
          [
            stemAt(base / H),
            vec(...axial(theta, 0.6 * rootR, base * 0.61)),
            vec(...axial(theta, rootR, 0.012)),
            vec(...axial(theta, 0.9 * rootR, -0.038)),
          ],
          0.004 + age * 0.0001,
          '#8b582d',
        ),
      )
    }
    // angle, stem fraction, radius fraction, tip rise, camber, pigmentation
    const leaves = [
      [-1.65, 0.76, 1, 0.11, 0.195, '#307335'],
      [1.15, 0.77, 1, 0.2, 0.24, '#488c29'],
      [0.13, 0.847, 0.88, 0.04, 0.21, '#286c2c'],
      [2.84, 0.84, 0.96, 0.43, 0.24, '#569533'],
      [-0.98, 0.93, 0.96, 0.51, 0.26, '#438d27'],
      [1.69, 0.94, 0.89, 0.65, 0.19, '#6daa30'],
      [-2.69, 0.99, 0.6, 1.06, 0.14, '#81b53a'],
      [0.72, 0.98, 0.53, 1.14, 0.11, '#85bd32'],
    ]
    if (mature)
      leaves.push([-1.03, 0.57, 1, -0.08, 0.21, '#326729'], [2.12, 0.59, 0.93, -0.04, 0.25, '#438237'])
    const selected = young ? leaves.slice(-2) : leaves
    selected.forEach(([theta, f, scale, up, drop, tint], i) => {
      const from = stemAt(f),
        length = R * (young ? 1 : scale)
      const start = from.clone().add(vec(...axial(theta, length * 0.13, length * 0.09)))
      parts.push(
        branch('petiole' + i, 'petiole', [from, from.clone().lerp(start, 0.5), start], 0.002, '#809531'),
      )
      parts.push(blade(i, start, theta, length * 0.87, up, drop, tint))
    })
    return parts
  }, [stage, stem, spread, roots, age])
  useEffect(() => () => plant.forEach((x) => x.geometry.dispose()), [plant])
  return plant
}

export default function MangroveSeedling({ plant, fit }) {
  return (
    <group>
      {plant.map(({ id, kind, geometry, color }) => {
        const warning =
          fit.hits.includes(id) || (fit.buried && kind === 'leaf' && fit.buriedIds?.includes(id))
        return (
          <mesh key={id} geometry={geometry} castShadow receiveShadow>
            <meshStandardMaterial
              color={warning ? '#ff1515' : color || 'white'}
              side={DoubleSide}
              vertexColors={!warning && kind === 'leaf'}
              roughness={kind === 'leaf' ? 0.43 : 0.86}
              emissive={warning ? '#ff1010' : '#000'}
              emissiveIntensity={warning ? 0.82 : 0}
            />
          </mesh>
        )
      })}
    </group>
  )
}
