import { useState, useRef, useEffect } from 'react'
import { catalogue, blank, readDesign, sanitizeDesign } from './design.js'
import { queryFor, readConfig, defaults } from '../config.js'
import { parseSite, csvHeader } from '../environment/scenarios.js'
import { records } from '../environment/records.js'

export function decode(raw) {
  if (!raw || (!raw.parameters && !raw.p)) throw Error('Choose a Mangrove Lab specification')
  const p = readConfig(queryFor({ ...defaults, ...(raw.parameters || raw.p) }))
  const design = sanitizeDesign(raw.design)
  const site = raw.site
    ? parseSite(
        [
          csvHeader,
          ...raw.site.map((r) =>
            csvHeader
              .split(',')
              .map((k) => r[k])
              .join(','),
          ),
        ].join('\n'),
      )
    : null
  if (p.scenario === 'Site CSV' && !site) throw Error('Missing site observations')
  if (catalogue(p, design).every((e) => e.edit.removed)) throw Error('Keep a base part in the assembly')
  return { p, design, site }
}
const storage = 'mangrove-lab:versions:2'
export function useWorkspace(p, set, notify) {
  const [design, change] = useState(() => readDesign(new URLSearchParams(location.search).get('design')))
  const [site, loadSite] = useState(null)
  const [tab, open] = useState('Setup'),
    [id, select] = useState('Panel-1')
  const [versions, saveVersions] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storage) || '[]').map((v) => ({
        ...decode(v),
        name: String(v.name),
      }))
    } catch {
      return []
    }
  })
  const history = useRef({ past: [], future: [], prev: null })
  const [revision, bump] = useState(0)
  const snapshot = { p, design, site }
  const signature = queryFor(p) + JSON.stringify(design)
  const state = history.current
  useEffect(() => {
    if (state.prev && (state.signature !== signature || state.prev.site !== site)) {
      const now = Date.now()
      if (!state.last || now - state.last > 280 || state.prev.design !== design)
        state.past = state.past.slice(-39).concat(state.prev)
      state.future = []
      state.last = now
      bump((n) => n + 1)
    }
    state.signature = signature
    state.prev = snapshot
  }, [signature, site, revision])
  function restore(v) {
    set(v.p)
    change(v.design)
    loadSite(v.site)
    select('Panel-1')
  }
  function step(dir) {
    const next = dir < 0 ? state.past.pop() : state.future.pop()
    if (!next) return
    ;(dir < 0 ? state.future : state.past).push(snapshot)
    state.prev = null
    state.last = null
    restore(next)
    bump((n) => n + 1)
  }
  useEffect(() => {
    const onKey = (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === 'z' &&
        !e.target.closest('input,select,textarea')
      ) {
        e.preventDefault()
        step(e.shiftKey ? 1 : -1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  function update(values) {
    change((current) => sanitizeDesign({ ...current, ...values }))
  }
  function edit(id, props) {
    update({ overrides: { ...design.overrides, [id]: { ...design.overrides[id], ...props } } })
  }
  function save(name) {
    if (['Current', 'Current only'].includes(name.trim())) return notify('Choose a different version name')
    if (!name.trim()) return notify('Name this version first')
    if (versions.some((v) => v.name === name.trim())) return notify('Choose a new version name')
    store([...versions, { ...snapshot, name: name.trim() }])
  }
  function store(next) {
    try {
      localStorage.setItem(storage, JSON.stringify(next))
      saveVersions(next)
      notify('Versions updated on this device')
    } catch {
      notify('Storage full or unavailable · use JSON export')
    }
  }
  const query =
    queryFor(p) +
    (JSON.stringify(design) === JSON.stringify(blank)
      ? ''
      : '&design=' + encodeURIComponent(JSON.stringify(design)))
  return {
    snapshot,
    design,
    tab,
    open,
    id,
    select,
    edit,
    update,
    site,
    data: { ...records, site },
    loadSite,
    versions,
    save,
    store,
    restore,
    query,
    undo: () => step(-1),
    redo: () => step(1),
    canUndo: !!state.past.length,
    canRedo: !!state.future.length,
  }
}
