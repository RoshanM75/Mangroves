import { Group, Mesh, MeshStandardMaterial } from 'three'
import { sleeveGeometry } from './geometry.js'
import { download } from './exportConfig.js'

export function fabricationModel(d, parts, sleeve) {
  const group = new Group()
  group.name = 'Mangrove shelter'

  if (sleeve) {
    const mesh = new Mesh(sleeve, new MeshStandardMaterial())
    mesh.name = 'Sleeve'
    group.add(mesh)
  }
  for (const item of parts) {
    if (sleeve && !item.tip) continue
    const mesh = new Mesh(
      item.geom,
      new MeshStandardMaterial({ color: item.material.color, roughness: item.material.roughness }),
    )
    mesh.name = item.label
    group.add(mesh)
  }
  group.updateMatrixWorld(true)
  return group
}
export function canJoin(design, p) {
  return (
    design.shape === 'Hexagonal' &&
    !design.extras.length &&
    !Object.keys(design.overrides).length &&
    !design.wall &&
    !p.soak &&
    design.pattern === 'Rounded slots' &&
    !design.rows &&
    !design.columns &&
    design.shift === 12
  )
}
export async function exportCad({ d, parts, design, p, model }, format) {
  const joined = canJoin(design, p)
  const sleeve = format === 'stl' && joined ? sleeveGeometry(d) : null
  const assembly = fabricationModel(d, parts, sleeve)
  try {
    if (format === 'stl') {
      const { STLExporter } = await import('three/addons/exporters/STLExporter.js')
      assembly.rotation.x = Math.PI / 2
      assembly.scale.setScalar(1000)
      assembly.position.z = -model.bounds.min.y * 1000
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
