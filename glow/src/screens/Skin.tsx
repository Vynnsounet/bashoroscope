import { useState } from 'react'
import { useGlow } from '../store'
import { MOODS, SKIN_TAGS, addDays, dayStats, today } from '../game'
import type { SkinEntry } from '../types'

export function Skin() {
  const { state, update } = useGlow()
  const date = today()
  const existing = state.skin[date]
  const [score, setScore] = useState<SkinEntry['score'] | 0>(existing?.score ?? 0)
  const [tags, setTags] = useState<string[]>(existing?.tags ?? [])
  const [note, setNote] = useState(existing?.note ?? '')
  const [saved, setSaved] = useState(false)

  const save = () => {
    if (!score) return
    update((s) => ({ ...s, skin: { ...s.skin, [date]: { score, tags, note } } }))
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const days = Array.from({ length: 14 }, (_, i) => addDays(date, i - 13))
  const pts = days.map((d, i) => ({ d, i, v: state.skin[d]?.score }))
  const W = 300, H = 90
  const x = (i: number) => 10 + (i * (W - 20)) / 13
  const y = (v: number) => H - 10 - ((v - 1) / 4) * (H - 20)
  const line = pts.filter((p) => p.v).map((p, k) => `${k ? 'L' : 'M'}${x(p.i)},${y(p.v!)}`).join(' ')

  // Insight : score moyen les jours où le skincare est complet vs. non
  const skinIds = state.tasks.filter((t) => t.category === 'skin').map((t) => t.id)
  const withRoutine: number[] = [], without: number[] = []
  for (const [d, e] of Object.entries(state.skin)) {
    const done = state.log[d] ?? []
    ;(skinIds.length && skinIds.every((id) => done.includes(id) || !dayStats(state, d).due) ? withRoutine : without).push(e.score)
  }
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
  const insight = withRoutine.length >= 2 && without.length >= 2

  return (
    <>
      <h1 className="title">Ma peau 🫧</h1>
      <section className="card">
        <h2>Comment est ta peau aujourd’hui ?</h2>
        <div className="moods">
          {MOODS.map((m, i) => (
            <button key={m} className={score === i + 1 ? 'on' : ''} onClick={() => setScore((i + 1) as SkinEntry['score'])}>{m}</button>
          ))}
        </div>
        <div className="tagrow">
          {SKIN_TAGS.map((t) => (
            <button key={t} className={`tag ${tags.includes(t) ? 'on' : ''}`} onClick={() => setTags((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]))}>{t}</button>
          ))}
        </div>
        <textarea placeholder="Une petite note (stress, cycle, nouveau produit…)" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
        <button className="primary" disabled={!score} onClick={save}>{saved ? 'Enregistré ✓' : existing ? 'Mettre à jour' : 'Enregistrer (+5 XP)'}</button>
      </section>

      <section className="card">
        <h2>14 derniers jours</h2>
        {line ? (
          <svg viewBox={`0 0 ${W} ${H}`} className="chart">
            {[1, 3, 5].map((v) => <line key={v} x1="10" x2={W - 10} y1={y(v)} y2={y(v)} stroke="#f0dccb" strokeDasharray="3 4" />)}
            <path d={line} fill="none" stroke="#ff8fab" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {pts.filter((p) => p.v).map((p) => <circle key={p.d} cx={x(p.i)} cy={y(p.v!)} r="4.5" fill="#fff" stroke="#ff8fab" strokeWidth="3" />)}
          </svg>
        ) : <p className="muted">Fais ton premier check-in pour voir ta courbe ✨</p>}
        {insight && (
          <p className="insight">
            💡 Les jours où ta routine skincare est complète, ta peau est à <b>{avg(withRoutine).toFixed(1)}/5</b> en moyenne, contre <b>{avg(without).toFixed(1)}/5</b> sinon.
          </p>
        )}
      </section>

      {Object.keys(state.skin).length > 0 && (
        <section className="card">
          <h2>Journal</h2>
          <ul className="journal">
            {Object.entries(state.skin).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 10).map(([d, e]) => (
              <li key={d}>
                <span className="big">{MOODS[e.score - 1]}</span>
                <span className="grow">
                  <b>{new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</b>
                  <small>{[...e.tags, e.note].filter(Boolean).join(' · ') || '—'}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
