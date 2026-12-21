import React, { useState } from 'react'
import { Copy, Trash2, RotateCcw, Plus, Eye, EyeOff, Move3d, Rotate3d, Magnet } from 'lucide-react'
import { Choice, Num } from './Inputs.jsx'
import { patterns, shapes, kinds, presets, edits } from '../../lab/design.js'
export default function Build({ ws, model, notify }) {
  const { design: d, update, select } = ws
  const current = model.list.find((x) => x.id === ws.id) || model.list[0]
  const part = model.parts.find((x) => x.id === current.id)
  const { id, edit, kind } = current
  const [addKind, choose] = useState('Reinforcement ring')
  function add(copy = false) {
    if (d.extras.length >= 24) return notify('Maximum of 24 extra parts')
    const key = 'Extra-' + (1 + Math.max(0, ...d.extras.map((e) => Number(e.id.slice(6)))))
    const config = copy ? { ...edit, removed: false, x: Math.min(900, (edit.x || 0) + d.snap) } : {}
    const extra = { kind: copy ? kind : addKind, id: key, index: copy ? current.index : 0 }
    update({ extras: [...d.extras, extra], overrides: { ...d.overrides, [key]: config } })
    select(key)
  }
  const modify = (props) => ws.edit(id, props)
  function remove() {
    if (!edit.removed && model.parts.length <= 1) return notify('Keep at least one part')
    if (id.startsWith('Extra')) {
      const overrides = { ...d.overrides }
      delete overrides[id]
      update({ extras: d.extras.filter((e) => e.id !== id), overrides })
      select(model.parts.find((e) => e.id !== id).id)
    } else modify({ removed: !edit.removed })
  }
  const number = (key, spec) => (
    <Num key={key} spec={spec} value={d[key]} change={(v) => update({ [key]: v })} />
  )
  const editField = (key, initial = 0) => (
    <Num key={key} spec={edits[key]} value={edit[key] ?? initial} change={(v) => modify({ [key]: v })} />
  )
  const pattern = edit.pattern || d.pattern
  return (
    <>
      <section>
        <h3>Body layout</h3>
        <Choice
          label="Footprint"
          values={shapes}
          value={d.shape}
          change={(shape) => {
            update({ shape })
            select('Panel-1')
          }}
        />
        {d.shape === 'Tapered' && number('top', ['Top width', 'cm', 10, 45])}
        <Choice
          label="Wall openings"
          values={patterns}
          value={d.pattern}
          change={(pattern) => update({ pattern })}
        />
        <details>
          <summary>Spacing & stake section</summary>
          {number('rows', ['Rows · 0 auto', '', 0, 12])}
          {number('columns', ['Columns · 0 auto', '', 0, 6])}
          {number('shift', ['Vertical placement', '%', 0, 100])}
          {number('diameter', ['Stake diameter', 'mm', 12, 65])}
          {number('bore', ['Open bore', '%', 0, 85])}
        </details>
      </section>
      <section>
        <h3>
          Assembly <small>{model.parts.length} active</small>
        </h3>
        <div className="part-tree">
          {model.list.map((item) => (
            <button key={item.id} aria-pressed={item.id === id} onClick={() => select(item.id)}>
              {item.edit.removed ? <EyeOff /> : <i style={{ background: item.material.color }} />}
              {item.label}
              <span>{item.material.name}</span>
            </button>
          ))}
        </div>
        <div className="inline">
          <select aria-label="Component library" value={addKind} onChange={(e) => choose(e.target.value)}>
            {kinds.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <button className="primary" onClick={() => add()}>
            <Plus /> Add
          </button>
        </div>
      </section>
      <section>
        <h3>
          {current.label}
          <span className="spacer" />
          <button title="Duplicate part" aria-label="Duplicate part" onClick={() => add(true)}>
            <Copy />
          </button>
          <button
            title="Reset part"
            aria-label="Reset part"
            onClick={() => update({ overrides: { ...d.overrides, [id]: {} } })}
          >
            <RotateCcw />
          </button>
          <button
            title={edit.removed ? 'Restore part' : 'Remove part'}
            aria-label={edit.removed ? 'Restore part' : 'Remove part'}
            onClick={remove}
          >
            {edit.removed ? <Eye /> : <Trash2 />}
          </button>
        </h3>
        {edit.removed ? (
          <button className="outline full" onClick={remove}>
            Restore part
          </button>
        ) : (
          <>
            <Choice
              label="Part material"
              values={['', ...Object.keys(presets), ...d.recipes.map((r) => r.name)]}
              value={edit.material || ''}
              change={(material) => modify({ material })}
            />
            {kind === 'Panel' && (
              <>
                <Choice
                  label="Panel opening"
                  values={['', ...patterns]}
                  value={edit.pattern || ''}
                  change={(pattern) => modify({ pattern })}
                />
                {pattern === 'Custom hole' && (
                  <>
                    {editField('holeX', 50)}
                    {editField('holeY', 32)}
                    {editField('holeD', 20)}
                  </>
                )}
                <p>Built open area · {((part?.openness || 0) * 100).toFixed(1)}%</p>
              </>
            )}
            {kind === 'Stake' && (
              <>
                {editField('bearing', Math.round((current.angle * 180) / Math.PI))}
                {editField('embed', model.p.insertion)}
              </>
            )}
            <div className="switcher">
              {[
                ['translate', Move3d, 'Move'],
                ['rotate', Rotate3d, 'Rotate'],
              ].map(([mode, Icon, name]) => (
                <button
                  key={mode}
                  aria-pressed={ws.mode === mode}
                  onClick={() => ws.setMode(ws.mode === mode ? '' : mode)}
                >
                  <Icon />
                  {name}
                </button>
              ))}
              <button
                aria-label="Toggle snapping"
                title="Snap to grid and 15°"
                aria-pressed={ws.snap}
                onClick={() => ws.setSnap(!ws.snap)}
              >
                <Magnet />
              </button>
            </div>
            {number('snap', ['Snap distance', 'mm', 1, 50])}
            {['x', 'y', 'z', 'yaw', 'pitch', 'roll'].map((key) => editField(key))}
            <details>
              <summary>Scale part</summary>
              {['sx', 'sy', 'sz'].map((key) => editField(key, 100))}
            </details>
            {part && (
              <p>
                {(part.volume * 1e6).toFixed(1)} cm³ · {(part.dryMass * 1000).toFixed(1)} g dry
              </p>
            )}
          </>
        )}
      </section>
      {model.warnings.map((t) => (
        <p className="alert" key={t}>
          {t}
        </p>
      ))}
    </>
  )
}
