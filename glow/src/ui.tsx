import { useState } from 'react'
import { DAYS_SHORT, SLOT_LABEL, SLOT_ORDER, describeFreq, perWeek } from './game'
import type { Category, Slot, Task } from './types'

/** Choix multiple de pastilles, avec possibilité d'ajouter ses propres valeurs. */
export function ChipSelect({ options, value, onChange, custom }: { options: string[]; value: string[]; onChange: (v: string[]) => void; custom?: string }) {
  const [txt, setTxt] = useState('')
  const all = [...options, ...value.filter((v) => !options.includes(v))]
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  const addCustom = () => {
    const t = txt.trim()
    if (t && !value.includes(t)) onChange([...value, t])
    setTxt('')
  }
  return (
    <>
      <div className="tagrow">
        {all.map((o) => <button key={o} type="button" className={`tag ${value.includes(o) ? 'on' : ''}`} onClick={() => toggle(o)}>{o}</button>)}
      </div>
      {custom && (
        <div className="row">
          <input value={txt} placeholder={custom} onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }} />
          <button type="button" className="ghost" disabled={!txt.trim()} onClick={addCustom}>+</button>
        </div>
      )}
    </>
  )
}

export type Freq = Pick<Task, 'slots' | 'everyDays' | 'weekdays' | 'timesPerWeek'>

const SLOT_PRESETS: { label: string; slots: Slot[] }[] = [
  { label: '☀️ Matin', slots: ['morning'] },
  { label: '🌙 Soir', slots: ['evening'] },
  { label: '☀️🌙 Matin et soir', slots: ['morning', 'evening'] },
  { label: 'Matin, midi et soir', slots: ['morning', 'noon', 'evening'] },
  { label: 'Dans la journée', slots: ['any'] },
]

const RHYTHMS: { id: string; label: string; every: number }[] = [
  { id: '1', label: 'Tous les jours', every: 1 },
  { id: '2', label: 'Tous les 2 jours', every: 2 },
  { id: '3', label: 'Tous les 3 jours', every: 3 },
  { id: '7', label: 'Chaque semaine', every: 7 },
  { id: '14', label: 'Toutes les 2 semaines', every: 14 },
]
const WEEK = [1, 2, 3, 4, 5, 6, 0] // lundi → dimanche

/** Rythme d'un soin : plusieurs fois par jour (matin / midi / soir) jusqu'à une fois par semaine ou moins. */
export function FrequencyPicker({ value, onChange }: { value: Freq; onChange: (v: Freq) => void }) {
  const { slots, everyDays, weekdays } = value
  const precise = !!weekdays?.length
  const weekly = !!value.timesPerWeek
  const custom = !precise && !weekly && !RHYTHMS.some((r) => r.every === everyDays)
  const [other, setOther] = useState(false)
  const sameSlots = (a: Slot[], b: Slot[]) => a.length === b.length && a.every((x, i) => x === b[i])
  const matchesPreset = SLOT_PRESETS.some((p) => sameSlots(p.slots, slots))

  const toggleSlot = (s: Slot) => {
    let next: Slot[]
    if (s === 'any') next = ['any']
    else {
      const base = slots.filter((x) => x !== 'any')
      next = base.includes(s) ? base.filter((x) => x !== s) : [...base, s]
      if (!next.length) next = [s] // au moins un moment
      next.sort((a, b) => SLOT_ORDER.indexOf(a) - SLOT_ORDER.indexOf(b))
    }
    onChange({ ...value, slots: next })
  }
  const toggleDay = (d: number) => {
    const cur = weekdays ?? []
    const next = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]
    if (next.length) onChange({ ...value, weekdays: next })
  }
  const pw = perWeek(value)
  const pwText = pw >= 7 && Number.isInteger(pw / 7) ? `${pw / 7} fois par jour` : pw < 1 ? 'moins d’une fois par semaine' : `≈ ${Math.round(pw * 10) / 10} fois par semaine`.replace('.', ',')

  return (
    <div className="freq">
      <p className="lbl">À quel(s) moment(s) ?</p>
      <div className="tagrow">
        {SLOT_PRESETS.map((p) => <button key={p.label} type="button" className={`tag ${sameSlots(p.slots, slots) ? 'on' : ''}`} onClick={() => { setOther(false); onChange({ ...value, slots: p.slots }) }}>{p.label}</button>)}
        <button type="button" className={`tag ${other || !matchesPreset ? 'on' : ''}`} onClick={() => setOther(!other)}>Autre…</button>
      </div>
      {(other || !matchesPreset) && (
        <div className="tagrow">
          {SLOT_ORDER.map((s) => <button key={s} type="button" className={`tag ${slots.includes(s) ? 'on' : ''}`} onClick={() => toggleSlot(s)}>{SLOT_LABEL[s]}</button>)}
        </div>
      )}
      <p className="lbl">À quel rythme ?</p>
      <div className="tagrow">
        {RHYTHMS.map((r) => (
          <button key={r.id} type="button" className={`tag ${!precise && !weekly && everyDays === r.every ? 'on' : ''}`} onClick={() => onChange({ slots, everyDays: r.every, weekdays: undefined, timesPerWeek: undefined })}>{r.label}</button>
        ))}
        <button type="button" className={`tag ${weekly ? 'on' : ''}`} onClick={() => onChange({ slots, everyDays: 1, weekdays: undefined, timesPerWeek: weekly ? undefined : 3 })}>N fois / semaine</button>
        <button type="button" className={`tag ${custom ? 'on' : ''}`} onClick={() => onChange({ slots, everyDays: custom ? 1 : 4, weekdays: undefined, timesPerWeek: undefined })}>Autre rythme</button>
        <button type="button" className={`tag ${precise ? 'on' : ''}`} onClick={() => onChange({ slots, everyDays, timesPerWeek: undefined, weekdays: precise ? undefined : [new Date().getDay()] })}>Jours précis</button>
      </div>
      {weekly && (
        <div className="stepper" aria-label="Fois par semaine">
          <button type="button" aria-label="Moins" onClick={() => onChange({ ...value, timesPerWeek: Math.max(1, (value.timesPerWeek ?? 3) - 1) })}>−</button>
          <b>{value.timesPerWeek} fois par semaine</b>
          <button type="button" aria-label="Plus" onClick={() => onChange({ ...value, timesPerWeek: Math.min(7, (value.timesPerWeek ?? 3) + 1) })}>+</button>
        </div>
      )}
      {custom && (
        <div className="stepper" aria-label="Rythme en jours">
          <button type="button" aria-label="Moins" onClick={() => onChange({ ...value, everyDays: Math.max(1, everyDays - 1) })}>−</button>
          <b>Tous les {everyDays} jours</b>
          <button type="button" aria-label="Plus" onClick={() => onChange({ ...value, everyDays: Math.min(90, everyDays + 1) })}>+</button>
        </div>
      )}
      {precise && (
        <div className="dayrow">
          {WEEK.map((d) => <button key={d} type="button" className={`day ${weekdays!.includes(d) ? 'on' : ''}`} onClick={() => toggleDay(d)} aria-label={DAYS_SHORT[d]}>{DAYS_SHORT[d][0]}</button>)}
        </div>
      )}
      <p className="freq-sum">🗓 {describeFreq(value)} {!value.timesPerWeek && <small>({pwText})</small>}</p>
    </div>
  )
}

/** Pastille d'icône : l'emoji de l'étape sur un fond pastel qui suit la catégorie (même look partout). */
export function StepIcon({ emoji, category, size = 'md' }: { emoji: string; category: Category; size?: 'sm' | 'md' | 'lg' }) {
  return <span className={`sicon ${size} cat-${category}`} aria-hidden>{emoji}</span>
}
