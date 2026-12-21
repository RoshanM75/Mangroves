import React from 'react'
import { Undo2, Redo2, FlaskConical, SlidersHorizontal, Layers, Play } from 'lucide-react'
import Build from './studio/Build.jsx'
import Materials from './studio/Materials.jsx'
import Trials from './studio/Trials.jsx'

export function Toolbar({ ws }) {
  return (
    <nav className="studio-tabs" aria-label="Workspace">
      {[
        [SlidersHorizontal, 'Setup'],
        [Layers, 'Build'],
        [FlaskConical, 'Materials'],
        [Play, 'Trials'],
      ].map(([Icon, name]) => (
        <button key={name} aria-pressed={ws.tab === name} onClick={() => ws.open(name)}>
          <Icon />
          {name}
        </button>
      ))}
    </nav>
  )
}
export function History({ ws }) {
  return (
    <>
      <button aria-label="Undo" title="Undo" disabled={!ws.canUndo} onClick={ws.undo}>
        <Undo2 />
      </button>
      <button aria-label="Redo" title="Redo" disabled={!ws.canRedo} onClick={ws.redo}>
        <Redo2 />
      </button>
    </>
  )
}
export default function Studio(props) {
  const tab = props.ws.tab
  return (
    <div className="studio" key={tab}>
      {tab === 'Build' ? (
        <Build {...props} />
      ) : tab === 'Materials' ? (
        <Materials {...props} />
      ) : (
        <Trials {...props} />
      )}
    </div>
  )
}
