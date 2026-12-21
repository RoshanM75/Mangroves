import { fields } from '../config.js'

export function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function specification({ p, d, bom, reading, fit, light, model, design, load, env, site }) {
  const { history, load: live, env: conditions, ...telemetry } = reading

  const { actions, ...values } = load
  return {
    schema: 'mangrove-shelter/v2',
    parameters: p,
    design,
    site,
    units: Object.fromEntries(Object.entries(fields).map(([key, f]) => [key, f.unit || null])),
    assembly: model.parts.map(
      ({ id, label, material, thickness, volume, dryMass, mass, area, com, openness }) => ({
        id,
        label,
        material,
        dryMix: material.mix?.map((m) => ({ ...m, grams: dryMass * 10 * m.percent })),
        thicknessM: thickness,
        volumeM3: volume,
        areaM2: area,
        dryMassKg: dryMass,
        wetMassKg: mass,
        centerM: com,
        openness,
      }),
    ),
    estimated: {
      surfaceAreaCm2: bom.area * 1e4,
      volumeCm3: bom.volume * 1e6,
      dryWeightG: bom.mass * 1000,
      wetWeightG: bom.wetMass * 1000,
      buoyancyN: bom.buoyancy,
      netDownwardForceN: bom.net,
      dailyLightAccessPercent: light,
      stackOfFiveWithoutStakesCm: d.stackHeight * 100,
      tool95mmFits: d.toolFits,
    },
    warnings: model.warnings,
    seedlingClearance: fit,
    maximumWaveForceSurvivedN: reading.peak,
    simulation: {
      ...telemetry,
      conditions: env,
      loads: values,
      units: 'SI, degrees, hours, X east, Y up, Z south',
      stability: reading.failed ? 'LIMIT EXCEEDED' : 'STABLE',
    },
    assumptions:
      'Screening estimates only. See docs/engineering.md for calibration, time scales, data sources and limits.',
  }
}
export function exportConfig(state) {
  download(JSON.stringify(specification(state), null, 2), 'mangrove-spec.json', 'application/json')
}
