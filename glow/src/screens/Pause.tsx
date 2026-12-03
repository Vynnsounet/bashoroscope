import { useState } from 'react'
import { useGlow } from '../store'
import { addDays, pauseOn, today } from '../game'
import type { Pause } from '../types'

export const PAUSE_KIND: Record<Pause['kind'], { label: string; emoji: string; line: string }> = {
  rest: { label: 'Repos', emoji: '😴', line: 'Journée off : repose-toi, je garde ta série au chaud 🤍' },
  sick: { label: 'Malade', emoji: '🤒', line: 'Prends soin de toi, rien d’autre ne compte aujourd’hui 🍵' },
  travel: { label: 'Voyage', emoji: '✈️', line: 'Bon voyage ! Ta série est en pause, profite 🌍' },
}

const DURATIONS: { label: string; days: number }[] = [
  { label: 'Aujourd’hui', days: 1 }, { label: '2 jours', days: 2 }, { label: '3 jours', days: 3 }, { label: '1 semaine', days: 7 }, { label: '2 semaines', days: 14 },
]

/** Jours off : les soins ne sont plus « dus », la série et les statistiques ne sont pas pénalisées. */
export function PauseCard() {
  const { state, update } = useGlow()
  const date = today()
  const cur = pauseOn(state, date)
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<Pause['kind']>('rest')
  const [days, setDays] = useState(1)

  const start = () => {
    update((s) => ({ ...s, pauses: [...s.pauses.filter((p) => p.to < date || p.from > addDays(date, days - 1)), { from: date, to: addDays(date, days - 1), kind }] }))
    setOpen(false)
  }
  const stop = () =>
    update((s) => ({ ...s, pauses: s.pauses.flatMap((p) => (date >= p.from && date <= p.to ? (p.from < date ? [{ ...p, to: addDays(date, -1) }] : []) : [p])) }))

  if (cur) {
    const k = PAUSE_KIND[cur.kind]
    return (
      <section className="card pause on">
        <p><b>{k.emoji} Pause « {k.label.toLowerCase()} »</b> jusqu’au {new Date(cur.to + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <p className="muted small">Aucun soin n’est demandé et ta série est protégée. Coche quand même ce que tu fais, ça compte !</p>
        <button className="ghost" onClick={stop}>Reprendre maintenant</button>
      </section>
    )
  }
  return (
    <>
      <button className="link pausebtn" onClick={() => setOpen(!open)}>🛌 Journée off / pause</button>
      {open && (
        <section className="card pause">
          <h2>Mettre en pause</h2>
          <p className="muted small">Pour un jour de repos, une maladie ou un voyage. Ta série ne casse pas et les statistiques ignorent ces jours.</p>
          <div className="tagrow">{(Object.keys(PAUSE_KIND) as Pause['kind'][]).map((k) => <button key={k} className={`tag ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{PAUSE_KIND[k].emoji} {PAUSE_KIND[k].label}</button>)}</div>
          <p className="lbl">Pendant combien de temps ?</p>
          <div className="tagrow">{DURATIONS.map((d) => <button key={d.days} className={`tag ${days === d.days ? 'on' : ''}`} onClick={() => setDays(d.days)}>{d.label}</button>)}</div>
          <button className="primary" onClick={start}>Commencer la pause</button>
        </section>
      )}
    </>
  )
}
