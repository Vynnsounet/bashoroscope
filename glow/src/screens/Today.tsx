import { useState } from 'react'
import { useGlow } from '../store'
import { SLOT_ORDER, SLOT_TITLE, addDays, dayStats, describeFreq, dueOccurrences, isOccDone, levelFloor, levelFor, streak, today, totalXp, CATEGORY_LABEL, type Occ } from '../game'
import { Mascot, type Mood } from '../Mascot'
import { PHASES, cycleInfo } from '../cycle'
import { stepById } from '../steps'
import { toast } from '../reminders'
import { weeklyQuests } from '../quests'

function message(ratio: number, due: number, st: number) {
  if (!due) return 'Rien de prévu aujourd’hui, profite 🍵'
  if (ratio === 1) return 'Journée parfaite ! Je suis trop fier·e de toi 💖'
  if (ratio >= 0.5) return 'Tu y es presque, encore un petit effort ✨'
  if (ratio > 0) return 'Joli début ! Continue doucement 🌱'
  return st > 2 ? `Ta série de ${st} jours compte sur toi 🔥` : 'Coucou ! On prend soin de nous aujourd’hui ? 🌷'
}

const COMEBACK = [
  'Pas de pression 🤍 Un petit soin suffit pour repartir : commence par les dents ou la douche.',
  'Les pauses font partie du chemin 🌿 Aujourd’hui, un seul geste et c’est déjà gagné.',
  'Content·e de te revoir 🌷 On repart tout doucement, sans rien rattraper.',
]

export function Today() {
  const { state, update } = useGlow()
  const [pops, setPops] = useState<{ id: string; k: number }[]>([])
  const date = today()
  const due = dueOccurrences(state, date)
  const stats = dayStats(state, date)
  const xp = totalXp(state)
  const lvl = levelFor(xp)
  const lo = levelFloor(lvl)
  const hi = levelFloor(lvl + 1)
  const st = streak(state)
  const mood: Mood = stats.complete ? 'sparkle' : stats.ratio > 0 ? 'happy' : 'sleepy'
  const mascot = state.profile.mascotName || 'Mochi'
  const cyc = state.profile.cycleTracking ? cycleInfo(state.cycle, date) : null
  const quests = weeklyQuests(state)
  const claimable = quests.filter((q) => q.progress >= q.target && !q.claimed).length

  // Retour après une pause : message doux, jamais culpabilisant
  const yesterday = dayStats(state, addDays(date, -1))
  const hadActivity = Object.values(state.log).some((l) => l.length > 0)
  const comeback = hadActivity && st === 0 && stats.done === 0 && date > state.start && !(yesterday.done > 0 && yesterday.ratio >= 0.5)
  const hint = COMEBACK[new Date().getDate() % COMEBACK.length]

  const toggle = (o: Occ) => {
    const on = isOccDone(state, date, o)
    update((s) => {
      const cur = s.log[date] ?? []
      // retirer aussi l'ancien id seul (données d'avant les rythmes multiples)
      const next = on ? cur.filter((x) => x !== o.key && !(o.slot === o.task.slots[0] && x === o.task.id)) : [...cur, o.key]
      return { ...s, log: { ...s.log, [date]: next } }
    })
    if (!on) {
      const k = Date.now()
      setPops((p) => [...p, { id: o.key, k }])
      setTimeout(() => setPops((p) => p.filter((x) => x.k !== k)), 900)
      navigator.vibrate?.(15)
      if (due.length > 0 && stats.done + 1 === due.length) toast(`Journée parfaite ! +20 XP bonus 🎉`)
    }
  }

  const dateLabel = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const name = state.profile.name

  return (
    <>
      <header className="hero card">
        <div className="hero-top">
          <div>
            <p className="muted cap">{dateLabel}</p>
            <h1>Bonjour{name ? ` ${name}` : ''} 🌸</h1>
            {cyc && <p className="muted small">{PHASES[cyc.phase].emoji} {PHASES[cyc.phase].label} · jour {cyc.day}</p>}
          </div>
          <div className="chips">
            <span className="chip fire">🔥 {st}</span>
            <span className="chip">Niv. {lvl}</span>
          </div>
        </div>
        <div className="hero-body">
          <Mascot mood={mood} outfit={state.settings.equipped} />
          <div className="bubble">
            <small className="who">{mascot}</small>
            {comeback ? hint : message(stats.ratio, due.length, st)}
          </div>
        </div>
        <div className="bar" aria-label="XP"><i style={{ width: `${((xp - lo) / (hi - lo)) * 100}%` }} /></div>
        <p className="muted small">{xp - lo} / {hi - lo} XP vers le niveau {lvl + 1}</p>
      </header>

      {claimable > 0 && (
        <p className="notice">🎯 {claimable} quête{claimable > 1 ? 's' : ''} à réclamer dans l’onglet Récompenses !</p>
      )}

      {SLOT_ORDER.map((slot) => {
        const list = due.filter((o) => o.slot === slot)
        if (!list.length) return null
        return (
          <section key={slot} className="card">
            <h2>{SLOT_TITLE[slot]}</h2>
            <ul className="tasks">
              {list.map((o) => {
                const t = o.task
                const on = isOccDone(state, date, o)
                const prod = state.products.find((p) => p.id === t.productId)
                return (
                  <li key={o.key}>
                    <button className={`task ${on ? 'done' : ''}`} onClick={() => toggle(o)}>
                      <span className="emoji">{t.emoji}</span>
                      <span className="grow">
                        <b>{t.label}</b>
                        <small>{stepById(t.step)?.label ?? CATEGORY_LABEL[t.category]}{prod?.brand ? ` · ${prod.brand}` : ''}{t.slots.length > 1 || t.everyDays > 1 || t.weekdays?.length ? ` · ${describeFreq({ ...t, slots: ['any'] })}` : ''}</small>
                      </span>
                      <span className="check">{on ? '✓' : ''}</span>
                      {pops.filter((p) => p.id === o.key).map((p) => <span key={p.k} className="pop">+10 ✨</span>)}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      {stats.complete && <p className="center muted">Bonus journée complète : +20 XP 🎉</p>}
    </>
  )
}
