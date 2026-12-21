import React, { useState } from 'react'
import { FileUp, Download, Trash2, Play } from 'lucide-react'
import { Choice, Num } from './Inputs.jsx'
import { assemble } from '../../lab/assembly.js'
import { decode } from '../../lab/workspace.js'
import { parseSite } from '../../environment/scenarios.js'
import { calibrate } from '../../lab/calibration.js'
import { evaluate } from '../../lab/compare.js'
import { download } from '../../utils/exportConfig.js'
import siteTemplate from '/site-template.csv?url'
import validationTemplate from '/validation-template.csv?url'

export default function Trials({ ws, notify, set, model, pin }) {
  const [name, rename] = useState('')
  const [compare, choose] = useState(ws.versions[0]?.name || '')
  const [horizon, span] = useState('6')
  const [progress, tick] = useState(null),
    [result, show] = useState(null)
  const [fit, record] = useState(null)
  const [error, fail] = useState('')
  const p = ws.snapshot.p
  const version = ws.versions.find((v) => v.name === compare)
  async function load(e, csv = false) {
    const input = e.currentTarget
    try {
      const file = input.files[0]
      if (!file) return
      if (file.size > 3e6) throw Error('File exceeds 3 MB')
      const text = await file.text()
      if (csv) {
        ws.loadSite(parseSite(text))
        set({ scenario: 'Site CSV' })
      } else ws.restore(decode(JSON.parse(text)))
      notify(csv ? 'Site series loaded' : 'Design imported')
      fail('')
    } catch (e) {
      fail(e.message)
    } finally {
      input.value = ''
    }
  }
  async function run() {
    tick(0)
    fail('')
    const models = [{ name: 'Current', model: assemble(p, ws.design) }]
    try {
      if (version) {
        const v = version.p
        const params = { ...p }
        for (const key of [
          'height',
          'width',
          'length',
          'thickness',
          'opening',
          'openness',
          'material',
          'insertion',
          'count',
        ])
          params[key] = v[key]
        models.push({ name: version.name, model: assemble(params, version.design) })
      }
      const output = await evaluate(models, { ...p, crown: ws.crown }, ws.data, +horizon, tick)
      show({ ...output, input: ws.snapshot, compared: version, comparison: compare })
    } catch (e) {
      fail(e.message)
    } finally {
      models.forEach((e) => e.model.dispose())
      tick(null)
    }
  }
  const options = ws.versions.map((v) => v.name)
  return (
    <>
      <section>
        <h3>Coastal replay</h3>
        <Choice
          label="Scenario"
          value={p.scenario}
          values={[
            'Manual',
            'Thunderstorm',
            'Northeast monsoon',
            'Hot low tide',
            'Flash flood',
            'Rapid ebb',
            'Spring tides',
            'Gauge replay',
            ...(ws.site ? ['Site CSV'] : []),
          ]}
          change={(scenario) => set({ scenario })}
        />
        {p.scenario === 'Gauge replay' && (
          <>
            <Choice
              label="November 2022 gauge"
              values={['Kelang', 'Penang', 'Cendering', 'Sandakan']}
              value={p.station}
              change={(station) => set({ station })}
            />
            <Num spec={['Bed above mean', 'cm', -180, 180]} value={p.bed} change={(bed) => set({ bed })} />
            <p>
              UHSLC hourly levels relative to each monthly mean. Current and waves remain independent inputs.
            </p>
          </>
        )}
        {p.scenario !== 'Site CSV' && (
          <Choice
            label="Weather source"
            values={['Manual', 'Kelang grid', 'Subang airport']}
            value={p.weather}
            change={(weather) => set({ weather })}
          />
        )}
        {(p.scenario === 'Gauge replay' || p.weather !== 'Manual') && p.scenario !== 'Site CSV' && (
          <>
            <Num spec={['Start hour · Nov', 'h', 0, 719]} value={p.hour} change={(hour) => set({ hour })} />
            <p>
              {p.weather === 'Kelang grid'
                ? 'NASA POWER hourly estimates.'
                : p.weather === 'Subang airport'
                  ? 'Inland reports. Gusts replace sustained wind when reported. Rainfall stays manual.'
                  : 'Manual weather.'}{' '}
              All timestamps use MYT.
            </p>
          </>
        )}
        <Num spec={['Timeline rate', '×', 0, 3600, 1]} value={p.rate} change={(rate) => set({ rate })} />
        <p>
          Weather and tides accelerate. Waves and rigid bodies run in simulation seconds. Edit wave and soil
          inputs in Setup.
        </p>
        <label className="upload">
          <FileUp /> Import site CSV
          <input aria-label="Import site CSV" type="file" accept=".csv" onChange={(e) => load(e, true)} />
        </label>
        <a href={siteTemplate} download>
          Download site template
        </a>
        {ws.site && <p>{ws.site.length} local records · Included in JSON only</p>}
      </section>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <section>
        <h3>Versions</h3>
        <div className="inline">
          <input
            aria-label="Version name"
            placeholder="Version name"
            maxLength={40}
            value={name}
            onChange={(e) => rename(e.target.value)}
          />
          <button
            className="primary"
            onClick={() => {
              ws.save(name)
              choose(name.trim())
            }}
          >
            Save
          </button>
        </div>
        <p>Stored in this browser. Use the JSON spec to transfer a design.</p>
        <label className="upload">
          <FileUp /> Import design JSON
          <input aria-label="Import design JSON" type="file" accept=".json" onChange={(e) => load(e)} />
        </label>
        {options.length > 0 && (
          <>
            <Choice
              label="Compare against"
              values={['Current only', ...options]}
              value={version ? compare : 'Current only'}
              change={choose}
            />
            {version && (
              <div className="inline">
                <button onClick={() => ws.restore(version)}>Load</button>
                <button onClick={() => pin(version)}>Pin ghost</button>
                <button
                  aria-label="Delete version"
                  onClick={() => {
                    ws.store(ws.versions.filter((v) => v !== version))
                    choose('')
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            )}
          </>
        )}
      </section>
      <section>
        <h3>Flume calibration</h3>
        <p>
          Use fixed-pose steady flows with this assembly, salinity and soak setting. Use separate fit and
          check rows. Keep the trial geometry fixed.
        </p>
        <label className="upload">
          <FileUp /> Check measurements
          <input
            aria-label="Check measurements"
            type="file"
            accept=".csv"
            onChange={async (e) => {
              const input = e.currentTarget,
                file = input.files[0]
              if (!file) return
              try {
                if (file.size > 50000) throw Error('CSV is too large')
                record({
                  ...calibrate(model, p, await file.text()),
                  model,
                  context: [p.salinity, p.temp, p.clog, p.scour, p.slope, p.shielding].join('/'),
                })
                fail('')
              } catch (e) {
                record(null)
                fail(e.message)
              } finally {
                input.value = ''
              }
            }}
          />
        </label>
        <a href={validationTemplate} download>
          Download validation template
        </a>
        {fit && (
          <>
            <p>
              {fit.heldOut} held-out checks · Mean absolute errors of {fit.dragError.toFixed(2)} N drag,{' '}
              {fit.insideError.toFixed(3)} m/s internal flow, {fit.netError.toFixed(2)} N net weight. Fit
              speeds {fit.minSpeed}–{fit.maxSpeed} m/s.
            </p>
            <p>
              Drag ×{fit.dragScale} · Screen resistance {fit.resistance}
            </p>
            {model === fit.model &&
            fit.context === [p.salinity, p.temp, p.clog, p.scour, p.slope, p.shielding].join('/') ? (
              <button
                className="outline full"
                onClick={() => {
                  set({ dragScale: fit.dragScale, resistance: fit.resistance })
                  notify('Check coefficients under Calibration')
                }}
              >
                Apply coefficients
              </button>
            ) : (
              <p>Inputs changed · Refit before applying.</p>
            )}
          </>
        )}
      </section>
      <section>
        <h3>Matched tests</h3>
        <Choice
          label="Duration in hours"
          values={['1', '6', '12', '24', '48', '72']}
          value={horizon}
          change={span}
        />
        <p>
          Installed pose · 15-minute samples with four phases per wave. Both designs use current
          environmental, plant, soak and age inputs.
        </p>
        <button disabled={progress !== null} className="primary full" onClick={run}>
          <Play />
          {progress !== null ? Math.floor(progress * 100) + '% complete' : 'Run comparison'}
        </button>
        {result && (
          <>
            <h3>
              {result.hours.toFixed(1)} h · {result.scenario}
            </h3>
            <table>
              <thead>
                <tr>
                  <th>Estimate</th>
                  {result.rows.map((row) => (
                    <th key={row.name}>{row.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Dry g', 'grams', 0],
                  ['Volume cm³', 'volume', 0],
                  ['Light %', 'light', 0],
                  ['Water N', 'maxForce'],
                  ['Moment N·m', 'moment'],
                  ['Anchor ratio', 'anchor'],
                  ['Strength ratio', 'strength'],
                  ['Bare m/s', 'outside'],
                  ['Inside m/s', 'inside'],
                  ['Mean m/s', 'meanInside'],
                  ['Bare bend mm', 'exposedBend', 1, 1000],
                  ['Bend mm', 'bend', 1, 1000],
                  ['Rim wet h', 'rim'],
                  ['Submerged h', 'submerged'],
                  ['Dry bed h', 'dry'],
                  ['Heat °C·h', 'heat'],
                  ['Limit at h', 'first'],
                ].map(([label, key, places = 2, factor = 1]) => (
                  <tr key={key}>
                    <td>{label}</td>
                    {result.rows.map((r) => (
                      <td key={r.name}>{r[key] === null ? '—' : (r[key] * factor).toFixed(places)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p>
              Last run · A ratio above 1 exceeds assumed capacity. Dashes indicate no sampled crossing. No
              field validation.
            </p>
            <button
              className="outline full"
              onClick={() =>
                download(JSON.stringify(result, null, 2), 'mangrove-trials.json', 'application/json')
              }
            >
              <Download />
              Results & trace
            </button>
          </>
        )}
      </section>
    </>
  )
}
