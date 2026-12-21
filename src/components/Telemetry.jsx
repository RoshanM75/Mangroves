import Metrics from './Metrics.jsx'
import React from 'react'
import {
  Activity,
  Box,
  CircleCheck,
  TriangleAlert,
  RotateCcw,
  Waves,
  Scale,
  Droplets,
  X,
  ArrowDownToLine,
  Scan,
} from 'lucide-react'

function Badge({ fail, children }) {
  const Icon = fail ? TriangleAlert : CircleCheck
  return (
    <span className={'badge' + (fail ? ' danger' : '')}>
      <Icon size={13} />
      {children}
    </span>
  )
}
function Row({ icon: Icon, label, children }) {
  return (
    <div className="readout">
      {Icon && <Icon />}
      {label}
      <span className="spacer" />
      <strong>{children}</strong>
    </div>
  )
}
function Chart({ reading }) {
  const max = Math.max(1, ...reading.history) * 1.16
  const pts = reading.history.map((n, i) => [(60 - reading.history.length + i) * 4.25, 49 - (n / max) * 46])
  const line = 'M' + (pts.length ? pts.join(' L') : '0,49')
  return (
    <div className="force">
      <Row label="Water force">{reading.force.toFixed(2)} N</Row>
      <svg
        viewBox="0 0 252 52"
        preserveAspectRatio="none"
        role="img"
        aria-label="Water force, last 6 seconds"
      >
        <defs>
          <linearGradient x1="0" x2="0" y1="0" y2="1" id="fill">
            <stop offset="0%" stopColor="#28b99c" stopOpacity=".29" />
            <stop offset="100%" stopColor="#28b99c" stopOpacity=".018" />
          </linearGradient>
        </defs>
        {[9, 29, 49].map((y) => (
          <path key={y} d={'M0 ' + y + 'H252'} stroke="#dbe5e3" strokeDasharray="3 4" />
        ))}
        <path d={line + ' L251 52 L' + (pts[0]?.[0] || 0) + ' 52Z'} fill="url(#fill)" />
        <path d={line} stroke="#0b9b84" strokeWidth="1.9" fill="none" />
      </svg>
      <div className="chart-caption">
        <span>Last 6 s</span>Peak held · {reading.peak.toFixed(2)} N
      </div>
    </div>
  )
}
export default function Telemetry({
  reading: r,
  bom,
  p,
  d,
  light,
  fit,
  paused,
  surge,
  reset,
  close,
  model,
  load,
  editing,
}) {
  const warning = fit.status !== 'PASS'
  return (
    <aside className="telemetry">
      <section className="panel">
        <div className="heading">
          <Activity />
          Telemetry
          <span className="spacer" />
          <span className={'live' + (paused ? ' paused' : '')}>{paused ? 'Paused' : 'Live'}</span>
          <button className="mobile" aria-label="Close telemetry" onClick={close}>
            <X />
          </button>
        </div>
        <div className="rows">
          <Row label="Est. stability">
            <Badge fail={r.failed || !load.anchors.lateral}>
              {r.failed ? 'TIPPED / UPROOTED' : !load.anchors.lateral ? 'UNANCHORED' : 'STABLE'}
            </Badge>
          </Row>
          {r.failure && <p className="notice">{r.failure}</p>}
          <Row label="Clearance">
            <Badge fail={warning}>{fit.status}</Badge>
          </Row>
          {warning && (
            <p className="notice">
              {fit.buried ? 'Silt reaches the lower leaves.' : 'Contact with ' + fit.hits.join(', ') + '.'}
            </p>
          )}
          <Row label="Tilt angle">{r.tilt.toFixed(1)}°</Row>
          <Row label="Anchor displacement">{(r.shift * 1000).toFixed(1)} mm</Row>
          <Row label="Daily light access">{light}%</Row>
          {r.impact && <Row label={p.object}>Impact detected</Row>}
          {r.impulse > 0 && <Row label="Contact impulse">{r.impulse.toFixed(2)} N·s</Row>}
          {p.tool && (
            <Row label="95 mm tool">
              <Badge fail={!d.toolFits}>{d.toolFits ? 'PASS' : 'TOO NARROW'}</Badge>
            </Row>
          )}
          {p.nesting && <Row label="5 sleeves · no stakes">{(d.stackHeight * 100).toFixed(1)} cm</Row>}
          {p.clog > 0 && (
            <Row label="Effective openness">
              {(
                ((model.walls.reduce((a, b) => a + b.openness, 0) * 100) / Math.max(1, model.walls.length)) *
                (1 - p.clog / 100)
              ).toFixed(1)}
              %
            </Row>
          )}
        </div>
        <Chart reading={r} />
      </section>
      <section className="panel">
        <div className="heading">
          <Box />
          Engineering
          <span className="spacer" />
          <small title="Estimated bill of materials">BOM</small>
        </div>
        <div className="rows">
          <Row icon={Scan} label="Surface area">
            {Math.round(bom.area * 1e4).toLocaleString('en-US')} cm²
          </Row>
          <Row icon={Box} label="Material volume">
            {Math.round(bom.volume * 1e6).toLocaleString('en-US')} cm³
          </Row>
          <Row icon={Scale} label="Dry weight">
            {Math.round(bom.mass * 1000).toLocaleString('en-US')} g
          </Row>
          <Row icon={Droplets} label="Buoyancy">
            {bom.buoyancy.toFixed(2)} N
          </Row>
          <Row icon={ArrowDownToLine} label="Net downward force">
            {bom.net.toFixed(2)} N
          </Row>
        </div>
      </section>
      <div className="experiment">
        <button className="primary" onClick={surge} disabled={editing || r.ended || r.storm || r.failed}>
          <Waves />
          {r.failed ? 'Test ended' : r.storm ? 'Surging…' : 'Trigger storm surge'}
        </button>
        <button className="outline" onClick={reset} aria-label="Reset Simulation" title="Reset Simulation">
          <RotateCcw />
        </button>
      </div>
      <Metrics {...{ p, load, reading: r, model }} />
    </aside>
  )
}
