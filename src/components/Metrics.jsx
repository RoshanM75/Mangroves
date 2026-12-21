import React from 'react'
import { labelTime } from '../environment/scenarios.js'
import { Sprout, CloudRain, Gauge } from 'lucide-react'

function Metric({ name, value, unit = '', digits = 2 }) {
  return (
    <div className="readout">
      {name}
      <span className="spacer" />
      <strong>
        {typeof value === 'number' ? value.toFixed(digits) : value} {unit}
      </strong>
    </div>
  )
}
export default function Metrics({ p, load: f, reading: r, model }) {
  const m = f.protection
  return (
    <section className="panel details">
      <div className="heading">
        <Sprout />
        Seedling protection
      </div>
      <div className="rows">
        <Metric
          name="Outside → inside"
          value={m.outside.toFixed(2) + ' → ' + m.inside.toFixed(2)}
          unit="m/s"
        />
        <Metric name="Speed reduction" value={m.wet && m.outside ? Math.round(m.attenuation) + '%' : '—'} />
        <Metric
          name="Bend · bare / guarded"
          value={(1000 * m.exposedBend).toFixed(1) + ' / ' + (1000 * m.bend).toFixed(1)}
          unit="mm"
        />
        <Metric name="Plant submerged" value={r.submergedHours || 0} unit="h" />
        <Metric name="Longest dry" value={r.longestDry || 0} unit="h" />
        <Metric name="Longest submerged" value={r.longestSubmerged || 0} unit="h" />
        <Metric name="Over rim" value={r.rimHours || 0} unit="h" />
        <Metric name="Bed exposed" value={Math.max(0, (r.hours || 0) - (r.wetHours || 0))} unit="h" />
        <Metric name="Bed change" value={p.scour} unit="cm" />
        <Metric name="Debris cover" value={p.clog} digits={1} unit="%" />
        <Metric name="Root radius" value={p.roots * (1 + p.age / 48)} digits={1} unit="cm" />
        <p>
          Estimated screen flow and small-deflection bending. Local jets and plant injury require
          measurements.
        </p>
      </div>
      <div className="heading">
        <CloudRain />
        Conditions
      </div>
      <div className="rows">
        <Metric name={p.scenario} value={labelTime(p, p.elapsed)} />
        <Metric name="Depth" value={Math.max(0, p.water - p.scour / 100)} unit="m" />
        <Metric
          name="Flow toward"
          value={Math.round(p.direction) + '° · ' + p.velocity.toFixed(2)}
          unit="m/s"
        />
        <Metric name={p.gust ? 'Gust' : 'Wind'} value={p.wind} unit="m/s" />
        <Metric name="Rainfall" value={p.rain} unit="mm/h" />
        <Metric name="Air / inside" value={p.air.toFixed(1) + ' / ' + m.heat.toFixed(1)} unit="°C" />
        <Metric name={'Heat over ' + p.heatLimit + '°C'} value={r.heatExposure || 0} unit="°C·h" />
        <Metric name="Water" value={p.temp} unit="°C" />
        <Metric name="Density" value={f.rho} digits={1} unit="kg/m³" />
        {p.limited && <p>Shallow or steep wave · outside linear theory. Height is depth-limited.</p>}
        {p.missing && <p>Weather report missing · using manual weather.</p>}
      </div>
      <div className="heading">
        <Gauge />
        Load estimates
      </div>
      <div className="rows">
        <Metric name="Wet mass" value={model.bom.wetMass * 1000} digits={0} unit="g" />
        <Metric name="Displacement" value={f.displaced * 1e6} digits={0} unit="cm³" />
        <Metric name="Wind force" value={f.wind.length()} unit="N" />
        <Metric name="East / north" value={f.water.x.toFixed(2) + ' / ' + (-f.water.z).toFixed(2)} unit="N" />
        <Metric name="Overturning" value={f.overturn} unit="N·m" />
        <Metric name="Lateral capacity" value={f.anchors.lateral} unit="N" />
        <Metric name="Pullout capacity" value={f.anchors.uplift} unit="N" />
        <Metric name="Anchor demand" value={f.anchors.lateral ? f.demand : 'Unanchored'} />
        <Metric name="Strength demand" value={f.utilisation} />
        <Metric name="Critical part" value={f.weak || '—'} />
        <p>Demand above 1 exceeds the assumed limit. All outputs require physical calibration.</p>
        {model.warnings.map((t) => (
          <p key={t}>{t}</p>
        ))}
      </div>
    </section>
  )
}
