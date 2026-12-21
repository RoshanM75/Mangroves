import Studio, { Toolbar, History } from './Studio.jsx'
import React, { useEffect, useRef } from 'react'
import { button, folder, LevaPanel, useControls, useCreateStore } from 'leva'
import { createPlugin, useInputContext } from 'leva/plugin'
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { constrain, defaults, fields, materials, readConfig, stages, validate } from '../config.js'

const groups = {
  'Shelter geometry': ['material', 'height', 'width', 'thickness', 'opening', 'openness'],
  Anchoring: ['length', 'count', 'insertion'],
  'Seedling growth': ['stage', 'stem', 'spread', 'roots'],
  'Tidal environment': [
    'slope',
    'grip',
    'water',
    'velocity',
    'direction',
    'salinity',
    'temp',
    'wave',
    'period',
    'waveDir',
    'surge',
    'Trigger Storm Surge',
    'Reset Simulation',
  ],
  'Coastal Hazards': [
    'Launch Floating Debris',
    'object',
    'driftMass',
    'driftLength',
    'driftBearing',
    'driftSpeed',
    'clog',
    'scour',
    'erosion',
    'settling',
    'wrack',
    'time',
  ],
  'Field & Lifecycle': ['tool', 'nesting', 'age'],
  'Fabrication & Export': [
    'explode',
    'grid',
    'xray',
    'Export MVP Spec (JSON)',
    'Download .STL',
    'Download .GLB',
  ],
  'Team Compare': ['Pin Current as Baseline Ghost', 'Clear Baseline', 'Copy Share Link'],
  'Weather & replay': [
    'scenario',
    'station',
    'weather',
    'bed',
    'hour',
    'rate',
    'wind',
    'windDir',
    'rain',
    'air',
    'heatDelta',
    'heatLimit',
  ],
  Calibration: ['soak', 'lateral', 'adhesion', 'shielding', 'dragScale', 'resistance', 'flex'],
}
const theme = {
  colors: {
    elevation1: '#e3eae8',
    elevation2: 'white',
    elevation3: '#f5f8f7',
    accent1: '#daefe8',
    accent2: '#087d69',
    accent3: '#096151',
    highlight1: '#64716c',
    highlight2: '#485652',
    highlight3: '#fff',
    folderTextColor: '#1c312d',
    folderWidgetColor: '#435b54',
  },
  fonts: { mono: 'inherit', sans: 'inherit' },
  fontSizes: { root: '13px' },
  fontWeights: { folder: '700', button: '600' },
  sizes: { folderTitleHeight: '45px', rowHeight: '34px' },
  space: { sm: '0px', md: '0px', rowGap: '0px' },
  borderWidths: { folder: '0px' },
}
function MetricInput() {
  const { value, settings, onUpdate, id, label } = useInputContext()
  const { min, max, step, unit, choices, name } = settings
  if (choices)
    return (
      <label className="choice">
        <span>{label}</span>
        <div>
          {materials[value] && <i style={{ backgroundColor: materials[value].color }} />}
          <select aria-label={label} value={value} onChange={(e) => onUpdate(e.target.value)}>
            {choices.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <ChevronDown size={15} />
        </div>
      </label>
    )
  if (typeof value === 'boolean')
    return (
      <label className="switch">
        {label}
        <input
          aria-label={label}
          type="checkbox"
          checked={value}
          onChange={(e) => onUpdate(e.target.checked)}
        />
      </label>
    )
  return (
    <div className="metric">
      <div>
        <label htmlFor={id}>{label}</label>
        <div className="quantity">
          {name === 'time' ? (
            String(Math.floor(value)).padStart(2, '0') + ':' + String((value % 1) * 60).padStart(2, '0')
          ) : (
            <>
              <input
                key={value}
                type="number"
                aria-label={label + ' value'}
                min={min}
                max={max}
                step={step}
                defaultValue={value}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.target.blur()
                }}
                onBlur={(e) => {
                  if (e.target.value) onUpdate(+e.target.value)
                  e.target.value = value
                }}
              />
              {unit}
            </>
          )}
        </div>
      </div>
      <input
        id={id}
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        style={{ '--level': (100 * (value - min)) / (max - min) + '%' }}
        onChange={(e) => onUpdate(+e.target.value)}
      />
    </div>
  )
}
const metric = createPlugin({
  normalize: ({ name, initial }) => ({ value: initial, settings: { ...fields[name], name } }),
  sanitize: (v, s) => validate(s, v),
  component: MetricInput,
})
export function useParameters(actions) {
  const store = useCreateStore()
  const [values, set] = useControls(
    () => {
      const initial = readConfig(window.location.search)
      if (initial.scenario === 'Site CSV') initial.scenario = 'Manual'
      const entry = (name) => {
        if (!fields[name]) return { ...button(() => actions.current[name]()), label: name }
        const onChange =
          name === 'stage'
            ? (v, path, ctx) => {
                if (ctx.fromPanel) queueMicrotask(() => actions.current.set(stages[v]))
              }
            : name === 'material'
              ? (v, path, ctx) => {
                  if (ctx.fromPanel) queueMicrotask(() => actions.current.resetWall())
                }
              : undefined
        return metric({
          value: { name, initial: initial[name] },
          label: fields[name].label,
          transient: false,
          onChange,
        })
      }
      return Object.fromEntries(
        Object.entries(groups).map(([name, keys], index) => [
          name,
          folder(Object.fromEntries(keys.map((k) => [k.replace('.', ''), entry(k)])), {
            collapsed: index !== 0,
          }),
        ]),
      )
    },
    { store },
    [],
  )
  const p = constrain({ ...defaults, ...values })
  useEffect(() => {
    if (values.opening !== p.opening || values.insertion !== p.insertion)
      set({ opening: p.opening, insertion: p.insertion })
  }, [values.opening, p.opening, values.insertion, p.insertion, set])
  return { store, p, set }
}

export default function Parameters({ store, reset, close, ws, ...props }) {
  const panel = useRef()
  useEffect(() => {
    // Leva folder titles are clickable divs. Make them keyboard reachable too.
    const root = panel.current
    function sync() {
      root.querySelectorAll('[style*="folderWidgetColor"]').forEach((row, index) => {
        const title = row.firstElementChild
        const collapsed = row.lastElementChild.style.height === '0px'
        title.setAttribute('role', 'button')
        title.setAttribute('aria-expanded', String(!collapsed))
        title.tabIndex = 0
        title.onkeydown = (e) => {
          if (['Enter', ' '].includes(e.key)) {
            e.preventDefault()
            title.click()
          }
        }
        row.lastElementChild.inert = collapsed
        row.lastElementChild.setAttribute('aria-hidden', String(collapsed))
        row.dataset.folder = index
      })
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['style'] })
    return () => observer.disconnect()
  }, [])
  return (
    <aside className="panel parameters" ref={panel}>
      <div className="heading">
        <SlidersHorizontal />
        {ws.tab === 'Setup' ? 'Parameters' : ws.tab === 'Build' ? 'Assembly' : ws.tab}
        <span className="spacer" />
        <History ws={ws} />
        <button title="Restore defaults" aria-label="Restore defaults" onClick={reset}>
          <RotateCcw />
        </button>
        <button className="mobile" aria-label="Close parameters" onClick={close}>
          <X />
        </button>
      </div>
      <Toolbar ws={ws} />
      <div className="folders" hidden={ws.tab !== 'Setup'}>
        <LevaPanel theme={theme} store={store} fill flat titleBar={false} hideCopyButton />
      </div>
      {ws.tab !== 'Setup' && <Studio ws={ws} {...props} />}
    </aside>
  )
}
