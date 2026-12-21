import React, { useLayoutEffect, useRef } from 'react'
import { TransformControls } from '@react-three/drei'
import { Matrix4 } from 'three'

// The visual drag is provisional. Rebuild the watertight part and its collider
// once on release, giving the whole operation one undo step.
export default function PartHandles({ editor, model }) {
  const ref = useRef(),
    overlay = useRef()
  const part = model.parts.find((e) => e.id === editor.id)
  const mode = editor.mode
  useLayoutEffect(() => {
    const control = ref.current
    if (!control || !part || !mode) return
    const origin = part.pivot
    const { edit } = part
    const obj = control.object
    if (!obj) return
    obj.position.copy(origin)
    obj.rotation.set(...['pitch', 'yaw', 'roll'].map((key) => ((edit[key] || 0) * Math.PI) / 180))
    obj.updateMatrix()
    const preview = overlay.current
    preview.matrix.copy(new Matrix4().copy(obj.matrix).invert())
    preview.visible = false
    const start = () => {
      preview.visible = true
    }
    const finished = () => {
      preview.visible = false
      const delta = obj.position.clone().sub(origin)
      const values = {}
      if (mode === 'translate')
        for (const k of ['x', 'y', 'z']) values[k] = Math.round((edit[k] || 0) + delta[k] * 1000)
      else
        for (const [i, k] of ['pitch', 'yaw', 'roll'].entries())
          values[k] = Math.round((obj.rotation[['x', 'y', 'z'][i]] * 180) / Math.PI)
      editor.edit(part.id, values)
    }
    control.addEventListener('mouseDown', start)
    control.addEventListener('mouseUp', finished)
    return () => {
      control.removeEventListener('mouseDown', start)
      control.removeEventListener('mouseUp', finished)
    }
  }, [part, mode, editor.snap, editor.design.snap])
  if (!part || !mode) return null
  return (
    <TransformControls
      ref={ref}
      mode={mode}
      size={0.65}
      translationSnap={editor.snap ? editor.design.snap * 0.001 : null}
      rotationSnap={editor.snap ? Math.PI / 12 : null}
    >
      <mesh ref={overlay} matrixAutoUpdate={false} geometry={part.geom}>
        <meshBasicMaterial transparent opacity={0.6} color="#148875" depthWrite={false} />
      </mesh>
    </TransformControls>
  )
}
