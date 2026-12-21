import { fields } from '../config.js'
import { soil, flow } from '../environment/loads.js'

export function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function specification({ p, d, bom, reading, fit, light }) {
  const { history, ...telemetry } = reading
  return {
    schema: 'mangrove-shelter/v1',
    parameters: p,
    units: Object.fromEntries(Object.entries(fields).map(([key, f]) => [key, f.unit || null])),
    material: p.material,
    panelDensityKgM3: d.material.density,
    effectiveThicknessMm: d.t * 1000,
    effectiveOpennessPercent: p.openness * (1 - p.clog / 100),
    estimated: {
      surfaceAreaCm2: bom.area * 1e4,
      volumeCm3: bom.volume * 1e6,
      dryWeightG: bom.mass * 1000,
      buoyancyN: bom.buoyancy,
      netDownwardForceN: bom.net,
      dailyLightAccessPercent: light,
      stackOfFiveWithoutStakesCm: d.stackHeight * 100,
      tool95mmFits: d.toolFits,
      propRootRadiusCm: p.roots * (1 + p.age / 48),
      embedmentM: soil(p, d).embed,
      projectedDragAreaM2: flow(p, d).area,
    },
    seedlingClearance: fit,
    maximumWaveForceSurvivedN: reading.peak,
    simulation: {
      ...telemetry,
      units: 'm, N, degrees, quaternion',
      stability: reading.failed ? 'TIPPED / UPROOTED' : 'STABLE',
    },
    assumptions:
      'Concept estimates only. See README for load model, failure criterion and fabrication tolerances.',
  }
}
export function exportConfig(state) {
  download(JSON.stringify(specification(state), null, 2), 'mangrove-spec.json', 'application/json')
}
