import { scenario, wave, advance, duration } from '../environment/scenarios.js'
import { loads } from '../environment/forces.js'
import { access } from './assembly.js'

// Quasi-static screen at matched times and wave phases. Independent of frame
// rate, Rapier stepping, viewport, and edit history. Never combine runs with
// different environmental inputs in the same comparison.
export async function evaluate(models, p, data, horizon, progress = () => {}) {
  const end = Math.min(duration(p, data), horizon)
  const count = Math.max(1, Math.ceil(end * 4))
  const state = { scour: p.scour, clog: p.clog }
  const rows = models.map(({ name, model }) => ({
    name,
    grams: model.bom.mass * 1000,
    volume: model.bom.volume * 1e6,
    light: access(model, p),
    maxForce: 0,
    moment: 0,
    anchor: 0,
    strength: 0,
    inside: 0,
    outside: 0,
    bend: 0,
    exposedBend: 0,
    meanInside: 0,
    meanOutside: 0,
    submerged: 0,
    wet: 0,
    dry: 0,
    rim: 0,
    first: null,
    heat: 0,
    trace: [],
  }))
  for (let i = 0; i < count; i++) {
    const dt = end / count,
      hour = dt * i
    const conditions = advance(scenario(p, hour, data), state, dt)
    const phases = conditions.wave ? [0, 0.25, 0.5, 0.75] : [0]
    for (const phase of phases) {
      const env = wave(conditions, phase * conditions.period)
      for (const [idx, { model }] of models.entries()) {
        const r = rows[idx],
          f = loads(model, env),
          m = f.protection
        r.maxForce = Math.max(r.maxForce, f.force)
        r.moment = Math.max(r.moment, f.overturn)
        r.anchor = Math.max(r.anchor, f.demand)
        r.strength = Math.max(r.strength, f.utilisation)
        r.inside = Math.max(r.inside, m.inside)
        r.outside = Math.max(r.outside, m.outside)
        r.bend = Math.max(r.bend, m.bend)
        r.exposedBend = Math.max(r.exposedBend, m.exposedBend)
        const weight = 1 / phases.length / count
        r.meanInside += m.inside * weight
        r.meanOutside += m.outside * weight
        if (m.wet) r.wet += weight * end
        else r.dry += weight * end
        if (m.submerged) r.submerged += weight * end
        else r.heat += weight * end * Math.max(0, m.heat - env.heatLimit)
        if (m.overTop) r.rim += weight * end
        if (r.first === null && (f.demand > 1 || f.utilisation > 1 || !f.anchors.lateral)) r.first = hour
        r.trace.push({
          hour,
          phase,
          water: env.water,
          wind: env.wind,
          air: env.air,
          rain: env.rain,
          scour: env.scour,
          clog: env.clog,
          current: env.velocity,
          direction: env.direction,
          force: f.force,
          moment: f.overturn,
          buoyancy: f.buoyancy,
          inside: m.inside,
          outside: m.outside,
          anchor: f.demand,
          strength: f.utilisation,
        })
      }
    }
    if (i % 4 === 0) {
      progress(i / count)
      await new Promise((done) => setTimeout(done, 0))
    }
  }
  return {
    hours: end,
    scenario: p.scenario,
    parameters: p,
    method: 'Installed pose, 15 min maximum step, quarter-wave phases. Estimates only.',
    rows,
  }
}
