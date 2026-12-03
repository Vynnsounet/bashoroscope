import { useState } from 'react'
import { useGlow } from '../store'
import { HABITS, MOODS, SKIN_TAGS, SLEEP, STRESS, WATER, addDays, today } from '../game'
import { PHASES, avgCycleLength, cycleInfo } from '../cycle'
import { insights } from '../analysis'
import { Photos } from './Photos'
import type { SkinEntry } from '../types'
import { ChipSelect } from '../ui'

type Sub = 'checkin' | 'photos' | 'analyses'

function CyclePanel() {
  const { state, update } = useGlow()
  const date = today()
  const info = cycleInfo(state.cycle, date)
  const starts = [...state.cycle.starts].sort().reverse()
  const [d, setD] = useState(date)
  const add = (day: string) => update((s) => ({ ...s, cycle: { ...s.cycle, starts: s.cycle.starts.includes(day) ? s.cycle.starts : [...s.cycle.starts, day] } }))
  const next = starts.length ? addDays(starts[0], avgCycleLength(state.cycle)) : null

  return (
    <section className="card">
      <h2>Mon cycle 🌙</h2>
      {info ? (
        <div className="phase">
          <span className="big">{PHASES[info.phase].emoji}</span>
          <div><b>{PHASES[info.phase].label} · jour {info.day}</b><p className="muted small">{PHASES[info.phase].tip}</p></div>
        </div>
      ) : <p className="muted small">Indique le premier jour de tes règles pour suivre ta phase.</p>}
      {next && <p className="muted small">Prochaines règles estimées vers le {new Date(next + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}.</p>}
      <button className="primary" onClick={() => add(date)}>🌹 Mes règles ont commencé aujourd’hui</button>
      <div className="row">
        <input type="date" max={date} value={d} onChange={(e) => setD(e.target.value)} />
        <button className="ghost" onClick={() => d && add(d)}>Ajouter cette date</button>
      </div>
      {starts.length > 0 && (
        <p className="muted small">Débuts enregistrés : {starts.slice(0, 6).map((s) => (
          <button key={s} className="chipdel" title="Supprimer" onClick={() => update((st) => ({ ...st, cycle: { ...st.cycle, starts: st.cycle.starts.filter((x) => x !== s) } }))}>
            {new Date(s + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} ×
          </button>
        ))}</p>
      )}
    </section>
  )
}

function Checkin() {
  const { state, update } = useGlow()
  const date = today()
  const existing = state.skin[date]
  const [score, setScore] = useState<SkinEntry['score'] | 0>(existing?.score ?? 0)
  const [stress, setStress] = useState<SkinEntry['stress'] | 0>(existing?.stress ?? 0)
  const [tags, setTags] = useState<string[]>(existing?.tags ?? [])
  const [note, setNote] = useState(existing?.note ?? '')
  const [sleep, setSleep] = useState<number>(existing?.sleep ?? 0)
  const [water, setWater] = useState<number>(existing?.water ?? 0)
  const [habits, setHabits] = useState<string[]>(existing?.habits ?? [])
  const [saved, setSaved] = useState(false)

  const save = () => {
    if (!score) return
    update((s) => ({ ...s, skin: { ...s.skin, [date]: { score, stress: stress || undefined, tags, note, sleep: (sleep || undefined) as SkinEntry['sleep'], water: (water || undefined) as SkinEntry['water'], habits: habits.length ? habits : undefined } } }))
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  return (
    <>
      <section className="card">
        <h2>Comment est ta peau aujourd’hui ?</h2>
        <div className="moods">
          {MOODS.map((m, i) => <button key={m} className={score === i + 1 ? 'on' : ''} onClick={() => setScore((i + 1) as SkinEntry['score'])}>{m}</button>)}
        </div>
        <h2 className="sub">Et ton niveau de stress ?</h2>
        <div className="moods">
          {STRESS.map((m, i) => <button key={m} className={stress === i + 1 ? 'on' : ''} onClick={() => setStress(stress === i + 1 ? 0 : ((i + 1) as SkinEntry['stress'] & number))}>{m}</button>)}
        </div>
        <p className="lbl">Ce que je remarque aujourd’hui</p>
        <div className="tagrow">
          {[...state.profile.concerns, ...SKIN_TAGS.filter((t) => !state.profile.concerns.includes(t))].map((t) => <button key={t} className={`tag ${tags.includes(t) ? 'on' : ''}`} onClick={() => setTags((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]))}>{t}</button>)}
        </div>
        <p className="lbl">Mon hygiène de vie <small>(facultatif, pour les analyses)</small></p>
        <p className="lbl sm">😴 Sommeil cette nuit</p>
        <div className="tagrow">{SLEEP.map((l, i) => <button key={l} className={`tag ${sleep === i + 1 ? 'on' : ''}`} onClick={() => setSleep(sleep === i + 1 ? 0 : i + 1)}>{l}</button>)}</div>
        <p className="lbl sm">💧 Eau bue</p>
        <div className="tagrow">{WATER.map((l, i) => <button key={l} className={`tag ${water === i + 1 ? 'on' : ''}`} onClick={() => setWater(water === i + 1 ? 0 : i + 1)}>{l}</button>)}</div>
        <p className="lbl sm">🍽️ Aujourd’hui j’ai eu…</p>
        <ChipSelect options={HABITS} value={habits} onChange={setHabits} custom="Autre habitude…" />
        <textarea placeholder="Une petite note (sommeil, alimentation, nouveau produit…)" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        <button className="primary" disabled={!score} onClick={save}>{saved ? 'Enregistré ✓' : existing ? 'Mettre à jour' : 'Enregistrer (+5 XP)'}</button>
      </section>
      {state.profile.cycleTracking && <CyclePanel />}
    </>
  )
}

function Analyses() {
  const { state } = useGlow()
  const date = today()
  const days = Array.from({ length: 14 }, (_, i) => addDays(date, i - 13))
  const W = 300, H = 90
  const x = (i: number) => 10 + (i * (W - 20)) / 13
  const y = (v: number) => H - 10 - ((v - 1) / 4) * (H - 20)
  const path = (key: 'score' | 'stress') =>
    days.map((d, i) => ({ i, v: state.skin[d]?.[key] })).filter((p) => p.v).map((p, k) => `${k ? 'L' : 'M'}${x(p.i)},${y(p.v!)}`).join(' ')
  const skinPath = path('score'), stressPath = path('stress')
  const { items, entries } = insights(state)

  // Évolution de chaque problématique : 14 derniers jours vs 14 jours précédents
  const win = (from: number) => {
    const ds = Array.from({ length: 14 }, (_, i) => addDays(date, -from - i)).filter((d) => state.skin[d])
    return { total: ds.length, ds }
  }
  const cur = win(0), prev = win(14)
  const concernRows = state.profile.concerns.map((c) => {
    const n = cur.ds.filter((d) => state.skin[d].tags.includes(c)).length
    const m = prev.ds.filter((d) => state.skin[d].tags.includes(c)).length
    let trend: 'up' | 'down' | 'same' | null = null
    if (cur.total >= 3 && prev.total >= 3) {
      const diff = n / cur.total - m / prev.total
      trend = diff <= -0.15 ? 'down' : diff >= 0.15 ? 'up' : 'same'
    }
    return { c, n, trend }
  })

  return (
    <>
      <section className="card">
        <h2>14 derniers jours</h2>
        {skinPath ? (
          <>
            <svg viewBox={`0 0 ${W} ${H}`} className="chart">
              {[1, 3, 5].map((v) => <line key={v} x1="10" x2={W - 10} y1={y(v)} y2={y(v)} className="grid-line" />)}
              {stressPath && <path d={stressPath} className="line-stress" />}
              <path d={skinPath} className="line-skin" />
              {days.map((d, i) => state.skin[d] && <circle key={d} cx={x(i)} cy={y(state.skin[d].score)} r="4.5" className="dot-skin" />)}
            </svg>
            <p className="legend"><span className="k skin" /> Peau <span className="k stress" /> Stress</p>
          </>
        ) : <p className="muted">Fais ton premier check-in pour voir ta courbe ✨</p>}
      </section>

      {concernRows.length > 0 && (
        <section className="card">
          <h2>Mes problématiques 🎯</h2>
          {cur.total === 0 && <p className="muted small">Coche-les dans ton check-in pour suivre leur évolution.</p>}
          {concernRows.map(({ c, n, trend }) => (
            <div key={c} className="trend">
              <b>{c}</b>
              <span>
                {n}/{cur.total} jours{' '}
                {trend === 'down' && <span className="down">▼ en baisse 🎉</span>}
                {trend === 'up' && <span className="up">▲ en hausse</span>}
                {trend === 'same' && <span className="muted">≈ stable</span>}
              </span>
            </div>
          ))}
          <p className="muted small">Sur les 14 derniers jours, comparés aux 14 précédents.</p>
        </section>
      )}

      <section className="card">
        <h2>Ce que ma peau me dit 💡</h2>
        {entries < 5 && <p className="muted">Encore {5 - entries} check-in{5 - entries > 1 ? 's' : ''} pour débloquer les analyses. Plus tu en fais, plus elles deviennent précises.</p>}
        {entries >= 5 && items.length === 0 && <p className="muted">Pas encore de lien net entre ta peau, ton stress{state.profile.cycleTracking ? ' ou ton cycle' : ''}. Continue le suivi, ça demande quelques semaines de données.</p>}
        {items.map((it, i) => <p key={i} className="insight"><span>{it.emoji}</span> {it.text}</p>)}
        <p className="muted small">Ce sont des tendances sur tes propres données, pas un avis médical.</p>
      </section>

      {entries > 0 && (
        <section className="card">
          <h2>Journal</h2>
          <ul className="journal">
            {Object.entries(state.skin).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 10).map(([d, e]) => {
              const ph = state.profile.cycleTracking ? cycleInfo(state.cycle, d) : null
              return (
                <li key={d}>
                  <span className="big">{MOODS[e.score - 1]}</span>
                  <span className="grow">
                    <b>{new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}{e.stress ? ` · stress ${STRESS[e.stress - 1]}` : ''}{ph ? ` · ${PHASES[ph.phase].emoji}` : ''}</b>
                    <small>{[...e.tags, e.note].filter(Boolean).join(' · ') || '—'}</small>
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}

export function Skin() {
  const [sub, setSub] = useState<Sub>('checkin')
  return (
    <>
      <h1 className="title">Ma peau 🫧</h1>
      <div className="seg">
        {([['checkin', 'Check-in'], ['photos', 'Photos'], ['analyses', 'Analyses']] as const).map(([id, l]) => (
          <button key={id} className={sub === id ? 'on' : ''} onClick={() => setSub(id)}>{l}</button>
        ))}
      </div>
      {sub === 'checkin' && <Checkin />}
      {sub === 'photos' && <Photos />}
      {sub === 'analyses' && <Analyses />}
    </>
  )
}
