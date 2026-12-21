import React, { useState } from 'react'
import { Plus, Trash2, Check } from 'lucide-react'
import { Choice, Num } from './Inputs.jsx'
import { properties, presets, recipe } from '../../lab/design.js'
export default function Materials({ ws, model, notify, set }) {
  const { design, update } = ws
  const current = model.list.find((e) => e.id === ws.id) || model.list[0]
  const [draft, write] = useState(() => ({ ...current.material, name: current.material.name + ' copy' }))
  const [mixError, flag] = useState('')
  const mix = draft.mix || []
  function adjust(i, changes) {
    write((current) => ({ ...current, mix: current.mix.map((r, k) => (i === k ? { ...r, ...changes } : r)) }))
  }
  const [target, assign] = useState('Selected part')
  const library = [...Object.values(presets), ...design.recipes]
  const [base, pick] = useState(current.material.name)
  function load(name) {
    pick(name)
    write({
      ...library.find((r) => r.name === name),
      name: Object.hasOwn(presets, name) ? name + ' copy' : name,
    })
  }
  function save() {
    try {
      const mat = recipe(draft)
      const recipes = design.recipes.filter((r) => r.name !== mat.name)
      if (recipes.length >= 24) throw Error('Recipe library full')
      const overrides = { ...design.overrides }
      for (const item of model.list) {
        if (
          target === 'Selected part'
            ? item.id === current.id
            : target === 'All stakes'
              ? item.kind === 'Stake'
              : item.kind === 'Panel' || item.kind === 'Collar'
        ) {
          overrides[item.id] = { ...item.edit, material: target === 'Walls & rim' ? '' : mat.name }
        }
      }
      update({
        recipes: [...recipes, mat],
        overrides,
        ...(target === 'Walls & rim' ? { wall: mat.name } : {}),
      })
      pick(mat.name)
      flag('')
      notify('Recipe saved to this design')
    } catch (e) {
      notify(e.message)
      flag(e.message)
    }
  }
  return (
    <>
      <section>
        <h3>Material library</h3>
        <Choice label="Start from" values={library.map((r) => r.name)} value={base} change={load} />
        <Choice
          label="Apply to"
          values={['Selected part', 'Walls & rim', 'All stakes']}
          value={target}
          change={assign}
        />
        {target === 'Selected part' && (
          <label className="unit">
            Part
            <select value={current.id} onChange={(e) => ws.select(e.target.value)}>
              {model.list.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <p>
          Using {current.material.name} on {current.label}. Default values are estimates.
        </p>
        <Num
          spec={['Soak saturation', '%', 0, 100]}
          value={ws.snapshot.p.soak}
          change={(soak) => set({ soak })}
        />
      </section>
      <section>
        <h3>
          Recipe{' '}
          <input
            aria-label="Recipe color"
            type="color"
            value={draft.color}
            onChange={(e) => write({ ...draft, color: e.target.value })}
          />
        </h3>
        {[
          ['name', 'Recipe name'],
          ['composition', 'Ingredients & dry fractions'],
          ['source', 'Source or sample ID'],
          ['notes', 'Process, soak time & test notes'],
        ].map(([key, title]) => (
          <label className="unit" key={key}>
            {title}
            <input
              aria-label={title}
              maxLength={140}
              value={draft[key] || ''}
              onChange={(e) => write({ ...draft, [key]: e.target.value })}
            />
          </label>
        ))}
        <details>
          <summary>Dry mix · {mix.reduce((s, r) => s + r.percent, 0).toFixed(1)}%</summary>
          {mix.map((row, i) => (
            <div key={i} className="inline ingredient">
              <input
                aria-label={'Ingredient ' + (i + 1)}
                maxLength={40}
                type="text"
                value={row.ingredient}
                onChange={(e) => adjust(i, { ingredient: e.target.value })}
              />
              <input
                aria-label={'Fraction ' + (i + 1)}
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={row.percent || ''}
                onChange={(e) => adjust(i, { percent: +e.target.value })}
              />
              %
              <button
                aria-label={'Remove ingredient ' + (i + 1)}
                onClick={() => write({ ...draft, mix: mix.filter((_, k) => i !== k) })}
              >
                <Trash2 />
              </button>
            </div>
          ))}
          <button
            disabled={mix.length >= 12}
            onClick={() => write({ ...draft, mix: mix.concat({ ingredient: '', percent: 0 }) })}
          >
            <Plus />
            Add ingredient
          </button>
          <p>
            Optional dry mass fractions. The JSON spec calculates grams per part. Measure the properties of
            the finished composite separately.
          </p>
        </details>
        {Object.entries(properties).map(([key, spec]) => (
          <Num
            key={key}
            {...{ spec }}
            value={draft[key]}
            change={(v) => write((d) => ({ ...d, [key]: v }))}
          />
        ))}
        <p>
          Enter measured wet strengths. Free water in connected pores is excluded from displacement. A
          matching name updates all uses.
        </p>
        {mixError && <p className="alert">{mixError}</p>}
        <button className="primary full" onClick={save}>
          <Check />
          Save & apply recipe
        </button>
      </section>
    </>
  )
}
