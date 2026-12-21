import { Group, Mesh, MeshStandardMaterial } from 'three'
import { axial, faces, sleeveGeometry } from './geometry.js'
import { download } from './exportConfig.js'

export function fabricationModel(d, parts, sleeve) {
  const group = new Group()
  group.name = 'Mangrove shelter'
  const panel = new MeshStandardMaterial({ color: d.material.color, roughness: d.material.roughness })
  const bamboo = new MeshStandardMaterial({ color: '#aba457' })
  function add(name, geometry, material, angle = 0, offset = 0) {
    const m = new Mesh(geometry, material)
    m.name = name
    m.rotation.y = angle
    m.position.fromArray(axial(angle, offset))
    group.add(m)
  }
  if (sleeve) add('Sleeve', sleeve, panel)
  else {
    faces.forEach((angle, i) => add('Panel_' + (i + 1), parts.panel, panel, angle))
    add('Top_collar', parts.collar, panel)
  }
  d.stakes.forEach((angle, i) => add('Bamboo_stake_' + (i + 1), parts.stake, bamboo, angle, d.a + 0.015))
  group.updateMatrixWorld(true)
  return group
}
export async function exportCad({ d, parts }, format) {
  const sleeve = format === 'stl' ? sleeveGeometry(d) : null
  const assembly = fabricationModel(d, parts, sleeve)
  try {
    if (format === 'stl') {
      const { STLExporter } = await import('three/addons/exporters/STLExporter.js')
      assembly.rotation.x = Math.PI / 2
      assembly.scale.setScalar(1000)
      assembly.position.z = d.depth * 1000
      assembly.updateMatrixWorld(true)
      download(new STLExporter().parse(assembly, { binary: true }), 'shelter-mm.stl', 'model/stl')
    } else {
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
      const buffer = await new GLTFExporter().parseAsync(assembly, { binary: true })
      download(buffer, 'shelter-m.glb', 'model/gltf-binary')
    }
  } finally {
    sleeve?.dispose()
    new Set(assembly.children.map((c) => c.material)).forEach((m) => m.dispose())
  }
}
