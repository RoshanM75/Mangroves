import React from 'react'
export function Choice({ label, values, value, change }) {
  return (
    <label className="unit">
      <span>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        {values.map((v) => (
          <option key={v} value={v}>
            {v || 'Inherit'}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Num({ spec, value, change }) {
  const [label, unit, min, max, step = 1] = spec
  return (
    <label className="entry">
      <span>{label}</span>
      <input
        key={value}
        aria-label={label}
        type="number"
        min={min}
        max={max}
        step={step}
        defaultValue={value}
        onBlur={(e) => {
          if (e.target.value !== '') change(Math.min(max, Math.max(min, +e.target.value)))
          e.target.value = value
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.target.blur()
        }}
      />
      <small>{unit}</small>
    </label>
  )
}
