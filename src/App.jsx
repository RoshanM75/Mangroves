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
import { useModel } from './components/ShelterAssembly.jsx'
import { defaults } from './config.js'
import { blank } from './lab/design.js'
import { liveClearance, access } from './lab/assembly.js'
import { useWorkspace } from './lab/workspace.js'
import { loads } from './environment/forces.js'
import { scenario, wave, labelTime } from './environment/scenarios.js'
import { initialReading } from './environment/loads.js'
import { exportConfig, download } from './utils/exportConfig.js'
import { exportCad } from './utils/cadExport.js'

function Header({ share, save }) {
  const [open, setOpen] = useState(false)
  return (
    <header>
      <img src={sproutUrl} alt="" />
      <h1>Mangrove Lab</h1>
      <span className="divider" />
      <span className="project">Shelter Sandbox</span>
      <span className="version">MVP 02</span>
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
            {['json', 'stl', 'glb', 'OpenFOAM'].map((f, i) => (
              <button
                key={f}
                onClick={() => {
                  setOpen(false)
                  save(f)
                }}
              >
                {i === 0 ? <FileJson /> : <Box />}
                {['Export MVP Spec (JSON)', 'Download .STL', 'Download .GLB', 'OpenFOAM case (ZIP)'][i]}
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
  const { store, p: inputs, set } = useParameters(actions)
  const ws = useWorkspace(inputs, set, notify)
  const [mode, setMode] = useState(''),
    [snap, setSnap] = useState(true)
  Object.assign(ws, { mode, setMode, snap, setSnap })
  const plant = usePlant(inputs)
  const crown = useMemo(
    () =>
      Math.max(
        ...plant.map(({ geometry }) => {
          geometry.computeBoundingBox()
          return geometry.boundingBox.max.y
        }),
      ),
    [plant],
  )
  ws.crown = crown
  const p = {
    ...inputs,
    crown,
    scenario: inputs.scenario === 'Site CSV' && !ws.site ? 'Manual' : inputs.scenario,
  }
  const { design, data } = ws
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
  const model = useModel(p, design)
  const { d, parts } = model
  const { grid, xray, explode, tool, nesting, ...physical } = p
  const experimentKey = useMemo(
    () => JSON.stringify([trial, physical, design, ws.site]),
    [trial, JSON.stringify(physical), design, ws.site],
  )
  const initial = useMemo(() => {
    const env = wave(scenario(p, 0, data), 0)
    return { env, load: loads(model, env) }
  }, [experimentKey, ws.site])
  const env = { ...(reading.env || initial.env), grid, xray, explode, tool, nesting }
  const load = reading.load || initial.load
  const bom = { ...model.bom, net: load.net, buoyancy: load.buoyancy }
  const light = useMemo(() => access(model, env), [model, p.stem, Math.round(env.clog)])
  const fit = useMemo(
    () => liveClearance(plant, model, env, reading),
    [plant, model, reading, p.slope, p.scour],
  )
  const spec = { p, d, parts, bom, reading, fit, light, design, model, load, env, site: ws.site }
  const query = ws.query
  const editing = ws.tab === 'Build' && !!mode
  const stopped = paused || editing || reading.ended
  const select = (id) => {
    ws.select(id)
    ws.open('Build')
    if (innerWidth <= 980) show('left')
  }
  useEffect(() => {
    if (ws.tab !== 'Build' || !model.parts.some((e) => e.id === ws.id)) setMode('')
  }, [ws.tab, ws.id, model])
  useEffect(() => {
    if (inputs.scenario === 'Site CSV' && !ws.site) {
      set({ scenario: 'Manual' })
      notify('Import a site CSV from Trials first')
    }
  }, [inputs.scenario, ws.site])
  useEffect(() => {
    const id = setTimeout(() => window.history.replaceState(null, '', '?' + query + location.hash), 120)
    return () => clearTimeout(id)
  }, [query])
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') {
        show('')
        expand(false)
        setMode('')
      }
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [])
  useEffect(() => {
    report(initialReading())
    launch(0)
    commands.current = {}
  }, [experimentKey, ws.site, editing])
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
    ws.restore({ p: defaults, design: blank, site: null })
    ws.open('Setup')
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
    if (env.scour / 100 >= env.water) {
      notify('Raise the water above the mud first')
      return
    }
    commands.current.surge = true
    pause(false)
    show('')
  }
  async function share() {
    if (p.scenario === 'Site CSV') return notify('Use JSON export to include local site data')
    const url = new URL(location.href)
    url.search = query
    if (url.href.length > 8000) return notify('This design needs a JSON export for reliable sharing')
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
      else if (format === 'OpenFOAM') {
        const { openFoamCase } = await import('./utils/openfoam.js')
        download(openFoamCase(spec), 'shelter-flow.zip', 'application/zip')
      } else await exportCad(spec, format)
      notify(format.toUpperCase() + ' exported')
    } catch (error) {
      notify('Export failed · ' + error.message)
    }
  }
  actions.current = {
    set,
    resetWall: () => ws.update({ wall: '' }),
    'Trigger Storm Surge': surge,
    'Reset Simulation': reset,
    'Launch Floating Debris': () => {
      if (env.water <= env.scour / 100) {
        notify('Raise the water above the mud first')
        return
      }
      if (reading.failed) {
        notify('Reset the simulation to launch debris')
        return
      }
      commands.current.impact = false
      commands.current.impulse = 0
      launch((i) => i + 1)
      setMode('')
      pause(false)
      show('')
      notify(p.object + ' launched')
    },
    'Pin Current as Baseline Ghost': () => {
      pin({ design, p })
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
        <Parameters {...{ store, ws, model, notify, set, pin, env }} reset={restore} close={close} />
        <div className="stage">
          <Viewport
            {...{
              p,
              d,
              bom,
              parts,
              model,
              env,
              data,
              select,
              selected: ws.tab === 'Build' ? ws.id : null,
              editor: editing ? ws : null,
              fit,
              plant,
              commands,
              experimentKey,
              report,
              debris,
              view,
              frame,
              paused: stopped,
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
          {editing && (
            <button className="flag panel" onClick={() => setMode('')}>
              Finish editing <X />
            </button>
          )}
          {baseline && !editing && (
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
        <Telemetry
          {...{
            p: env,
            d,
            bom,
            fit,
            light,
            reading: reading.load ? reading : { ...reading, force: load.force },
            paused: stopped,
            surge,
            reset,
            close,
            model,
            load,
            editing,
          }}
        />
      </main>
      <footer>
        <button
          onClick={() => {
            if (editing) setMode('')
            else if (reading.ended) reset()
            else pause(!paused)
          }}
          aria-label={stopped ? 'Play simulation' : 'Pause simulation'}
        >
          {stopped ? <Play /> : <Pause />}
          <span>{reading.ended ? 'Replay ended' : stopped ? 'Simulation paused' : 'Simulation running'}</span>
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
          {Math.max(0, env.water - env.scour / 100).toFixed(2)} m depth
        </span>
        <span>
          <Wind />
          {env.velocity.toFixed(2)} m/s
        </span>
        <span>
          <Sun />
          {env.scenario === 'Manual' && p.weather === 'Manual'
            ? String(Math.floor(p.time)).padStart(2, '0') +
              ':' +
              String(Math.round((p.time % 1) * 60)).padStart(2, '0')
            : labelTime(p, env.elapsed)}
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
