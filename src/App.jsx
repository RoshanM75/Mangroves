import sproutUrl from './sprout.svg'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  Box,
  ChevronDown,
  Download,
  Grid2x2,
  Layers3,
  Link2,
  Maximize,
  Minimize,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Sun,
  Waves,
  Wind,
  Focus,
  X,
  PanelTop,
  Mouse,
  FileJson,
} from 'lucide-react'
import Parameters, { useParameters } from './components/Parameters.jsx'
import Telemetry from './components/Telemetry.jsx'
import Viewport from './components/Viewport.jsx'
import { usePlant } from './components/MangroveSeedling.jsx'
import { useParts } from './components/ShelterAssembly.jsx'
import { defaults, queryFor } from './config.js'
import { dimensions, bill } from './utils/geometry.js'
import { dailyAccess, clearance } from './utils/clearance.js'
import { initialReading } from './environment/loads.js'
import { exportConfig } from './utils/exportConfig.js'
import { exportCad } from './utils/cadExport.js'

function Header({ share, save }) {
  const [open, setOpen] = useState(false)
  return (
    <header>
      <img src={sproutUrl} alt="" />
      <h1>Mangrove Lab</h1>
      <span className="divider" />
      <span className="project">Shelter Sandbox</span>
      <span className="version">MVP 01</span>
      <span className="spacer" />
      <button className="outline" onClick={share} aria-label="Share">
        <Link2 />
        <span>Share</span>
      </button>
      <div
        className="menu-wrap"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      >
        <button className="primary" onClick={() => setOpen(!open)} aria-expanded={open}>
          <Download />
          Export
          <ChevronDown size={15} />
        </button>
        {open && (
          <div className="panel menu">
            {['json', 'stl', 'glb'].map((f, i) => (
              <button
                key={f}
                onClick={() => {
                  setOpen(false)
                  save(f)
                }}
              >
                {i === 0 ? <FileJson /> : <Box />}
                {['Export MVP Spec (JSON)', 'Download .STL', 'Download .GLB'][i]}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  )
}

export default function App() {
  const actions = useRef({}),
    commands = useRef({})
  const { store, p, set } = useParameters(actions)
  const [trial, newTrial] = useState(0),
    [reading, report] = useState(initialReading)
  const [debris, launch] = useState(0),
    [paused, pause] = useState(false)
  const [baseline, pin] = useState(null),
    [view, look] = useState('Perspective')
  const [frame, focus] = useState(0),
    [drawer, show] = useState(''),
    [wide, expand] = useState(false)
  const [message, toast] = useState(''),
    timer = useRef()
  const d = useMemo(
    () => dimensions(p),
    [
      p.width,
      p.height,
      p.thickness,
      p.material,
      p.openness,
      p.opening,
      p.insertion,
      p.length,
      p.count,
      p.age,
    ],
  )
  const parts = useParts(d)
  const bom = useMemo(() => bill(d, parts, p), [d, parts, p.water, p.scour])
  const light = useMemo(() => dailyAccess(d, p), [d, p.stem, p.clog])
  const plant = usePlant(p)
  const fit = useMemo(() => clearance(plant, d, p, reading), [plant, d, p.slope, p.scour, reading])
  const spec = { p, d, parts, bom, reading, fit, light }
  const query = queryFor(p)
  useEffect(() => {
    const id = setTimeout(() => window.history.replaceState(null, '', '?' + query + location.hash), 120)
    return () => clearTimeout(id)
  }, [query])
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') {
        show('')
        expand(false)
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  const experimentKey = [
    trial,
    p.height,
    p.width,
    p.thickness,
    p.opening,
    p.openness,
    p.material,
    p.length,
    p.count,
    p.insertion,
    p.age,
  ].join('/')
  useEffect(() => {
    report(initialReading())
    launch(0)
    commands.current = {}
  }, [experimentKey])
  function notify(text) {
    clearTimeout(timer.current)
    toast(text)
    timer.current = setTimeout(() => toast(''), 3200)
  }
  function reset() {
    newTrial((i) => i + 1)
    pause(false)
  }
  function restore() {
    set(defaults)
    reset()
    pin(null)
    look('Perspective')
    focus((i) => i + 1)
    notify('Defaults restored')
  }
  function surge() {
    if (reading.failed) {
      notify('Reset the simulation to start another test')
      return
    }
    if (!p.water || p.scour / 100 >= p.water) {
      notify('Raise the water above the mud first')
      return
    }
    commands.current.surge = true
    pause(false)
    show('')
  }
  async function share() {
    const url = new URL(location.href)
    url.search = query
    try {
      await navigator.clipboard.writeText(url.href)
      notify('Configuration link copied')
    } catch {
      window.prompt('Copy configuration link', url.href)
    }
  }
  async function save(format) {
    try {
      if (format === 'json') exportConfig(spec)
      else await exportCad(spec, format)
      notify(format.toUpperCase() + ' exported')
    } catch (error) {
      notify('Export failed · ' + error.message)
    }
  }
  actions.current = {
    set,
    'Trigger Storm Surge': surge,
    'Reset Simulation': reset,
    'Launch Floating Debris': () => {
      if (!p.water || p.water <= p.scour / 100) {
        notify('Raise the water above the mud first')
        return
      }
      if (reading.failed) {
        notify('Reset the simulation to launch debris')
        return
      }
      commands.current.impact = false
      launch((i) => i + 1)
      pause(false)
      show('')
      notify('Driftwood launched')
    },
    'Pin Current as Baseline Ghost': () => {
      pin({ d, p })
      notify('Baseline pinned')
    },
    'Clear Baseline': () => pin(null),
    'Copy Share Link': share,
    'Export MVP Spec (JSON)': () => save('json'),
    'Download .STL': () => save('stl'),
    'Download .GLB': () => save('glb'),
  }
  const close = () => show('')
  return (
    <div className={'app ' + drawer + (wide ? ' wide' : '')}>
      <Header {...{ share, save }} />
      <main>
        {drawer && <div className="veil" onClick={close} />}
        <Parameters store={store} reset={restore} close={close} />
        <div className="stage">
          <Viewport
            {...{
              p,
              d,
              bom,
              parts,
              fit,
              plant,
              commands,
              experimentKey,
              report,
              debris,
              view,
              frame,
              paused,
              baseline,
            }}
          />
          <div className="views panel">
            {[
              [Box, 'Perspective'],
              [Square, 'Front'],
              [PanelTop, 'Top'],
            ].map(([Icon, name]) => (
              <button
                key={name}
                aria-pressed={view === name}
                onClick={() => {
                  look(name)
                  focus((n) => n + 1)
                }}
              >
                <Icon />
                {name}
              </button>
            ))}
          </div>
          {baseline && (
            <button className="flag panel" onClick={() => pin(null)}>
              Baseline pinned <X />
            </button>
          )}
          {message && (
            <div role="status" className="message">
              {message}
            </div>
          )}
          <div className="tools panel">
            <button
              title="Measurement grid and ruler"
              onClick={() => set({ grid: !p.grid })}
              aria-pressed={p.grid}
            >
              <Grid2x2 />
              Grid
            </button>
            <button title="Wireframe / X-Ray" onClick={() => set({ xray: !p.xray })} aria-pressed={p.xray}>
              <Box />
              X-ray
            </button>
            <button
              title="Exploded view"
              onClick={() => set({ explode: p.explode ? 0 : 100 })}
              aria-pressed={!!p.explode}
            >
              <Layers3 />
              Explode
            </button>
            <span className="divider" />
            <button title="Fit model" aria-label="Fit model" onClick={() => focus((i) => i + 1)}>
              <Focus />
            </button>
            <button title="Toggle focus mode" aria-label="Toggle focus mode" onClick={() => expand(!wide)}>
              {wide ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
        <Telemetry {...{ p, d, bom, fit, light, reading, paused, surge, reset, close }} />
      </main>
      <footer>
        <button onClick={() => pause(!paused)} aria-label={paused ? 'Play simulation' : 'Pause simulation'}>
          {paused ? <Play /> : <Pause />}
          <span>{paused ? 'Simulation paused' : 'Simulation running'}</span>
        </button>
        <button className="mobile" onClick={() => show('left')}>
          <SlidersHorizontal />
          Parameters
        </button>
        <button className="mobile" onClick={() => show('right')}>
          <Activity />
          Telemetry
        </button>
        <span className="divider" />
        <span>
          <Waves />
          {p.water.toFixed(2)} m depth
        </span>
        <span>
          <Wind />
          {p.velocity.toFixed(2)} m/s
        </span>
        <span>
          <Sun />
          {String(Math.floor(p.time)).padStart(2, '0')}:{String((p.time % 1) * 60).padStart(2, '0')}
        </span>
        <span className="spacer" />
        <span>
          <Mouse />
          Drag to orbit
        </span>
        <span>Scroll to zoom</span>
        <span>Right-drag to pan</span>
      </footer>
    </div>
  )
}
