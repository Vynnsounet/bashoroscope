import { useEffect, useRef, useState } from 'react'
import { useGlow } from '../store'
import { SLOT_ORDER, SLOT_TITLE, liteOn, pauseOn, rotationPick, addDays, parse, dayStats, describeFreq, dueOccurrences, isOccDone, levelFloor, levelFor, streak, today, totalXp, CATEGORY_LABEL, type Occ } from '../game'
import { Scene } from '../Scene'
import type { Mood } from '../Mascot'
import { addBond, awayDays, bondLevel, eventFor, reactTo, rolled, seasonOf, speech, timeOfDay, type Doing } from '../companion'
import { PHASES, cycleInfo } from '../cycle'
import { stepById } from '../steps'
import { toast } from '../reminders'
import { PauseCard, PAUSE_KIND } from './Pause'
import { weeklyQuests } from '../quests'
import { expiring } from '../lifespan'
import { daysSince, manualBackup } from '../backup'
import { isNative } from '../native'
import { swapTasks } from '../routine'
import { StepIcon } from '../ui'
import { Confetti } from '../Confetti'

const COMEBACK = [
  'Pas de pression 🤍 Un petit soin suffit pour repartir : commence par les dents ou la douche.',
  'Les pauses font partie du chemin 🌿 Aujourd’hui, un seul geste et c’est déjà gagné.',
  'Content·e de te revoir 🌷 On repart tout doucement, sans rien rattraper.',
]

export function Today() {
  const { state, update } = useGlow()
  const [pops, setPops] = useState<{ id: string; k: number }[]>([])
  const real = today()
  const [viewed, setViewed] = useState(real)
  const date = viewed > real ? real : viewed
  const isToday = date === real
  const [order, setOrder] = useState(false)
  const lite = liteOn(state, date)
  const pick = rotationPick(state, date)
  const pickName = pick && pick !== 'rest' ? state.products.find((p) => p.id === pick)?.name : null
  const [party, setParty] = useState(0)
  const wasComplete = useRef<boolean | null>(null)
  const note = state.notes[date]
  const setNote = (patch: Partial<NonNullable<typeof note>>) =>
    update((s) => {
      const n = { ...s.notes[date], ...patch, text: patch.text ?? s.notes[date]?.text ?? '' }
      const notes = { ...s.notes }
      if (!n.text && !n.mood) delete notes[date]; else notes[date] = n
      return { ...s, notes }
    })
  const toggleLite = () => update((s) => ({ ...s, lite: s.lite.includes(date) ? s.lite.filter((d) => d !== date) : [...s.lite, date] }))
  const lateNight = isToday && new Date().getHours() < 5
  const due = dueOccurrences(state, date)
  const stats = dayStats(state, date)
  const xp = totalXp(state)
  const lvl = levelFor(xp)
  const lo = levelFloor(lvl)
  const hi = levelFloor(lvl + 1)
  const st = streak(state)
  const tod = timeOfDay()
  const mood: Mood = stats.complete ? 'sparkle' : tod === 'night' && stats.done === 0 ? 'sleep' : stats.ratio > 0 ? 'happy' : 'sleepy'
  const [react, setReact] = useState<{ text: string; doing: Doing } | null>(null)
  const rt = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(rt.current), [])
  const mascot = state.profile.mascotName || 'Mochi'
  const name0 = state.profile.name
  const cyc = state.profile.cycleTracking ? cycleInfo(state.cycle, date) : null
  const quests = weeklyQuests(state)
  const claimable = quests.filter((q) => q.progress >= q.target && !q.claimed).length

  // Retour après une pause : message doux, jamais culpabilisant
  const yesterday = dayStats(state, addDays(date, -1))
  const hadActivity = Object.values(state.log).some((l) => l.length > 0)
  const comeback = isToday && hadActivity && st === 0 && stats.done === 0 && date > state.start && !(yesterday.done > 0 && yesterday.ratio >= 0.5)
  const now = new Date()
  const greeting = speech({ mascot, user: name0, tod, season: seasonOf(now), event: eventFor(state.pet, now), ratio: stats.ratio, due: due.length, streak: st, bond: bondLevel(state.pet.bondXp).level, away: awayDays(state), hour: now.getHours() }, now.getDate() + now.getHours())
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
      const prod = state.products.find((p) => p.id === o.task.productId)
      const r = reactTo(o.task.category, o.task.step, prod?.brand, new Date().getSeconds())
      setReact(r)
      clearTimeout(rt.current)
      rt.current = setTimeout(() => setReact(null), 3200)
      const perfect = due.length > 0 && stats.done + 1 === due.length
      if (isToday) update((s) => ({ ...s, pet: addBond(rolled(s.pet), perfect ? 6 : 1) }))
      if (perfect) toast(`Journée parfaite ! +20 XP bonus 🎉`)
    }
  }

  useEffect(() => {
    if (wasComplete.current === false && stats.complete && isToday) setParty((k) => k + 1)
    wasComplete.current = stats.complete
  }, [stats.complete, isToday, date])
  useEffect(() => { wasComplete.current = null }, [date])

  const dateLabel = parse(date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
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
        <Scene
          compact pet={state.pet} outfit={state.settings.equipped} mood={react?.doing === 'none' || !react ? mood : 'happy'} doing={react?.doing ?? 'none'}
          onPet={() => update((s) => { const p = rolled(s.pet); return { ...s, pet: addBond({ ...p, petsToday: p.petsToday + 1 }, p.petsToday < 5 ? 1 : 0) } })}
          bubble={<><small className="who">{mascot}</small>{react?.text ?? (pauseOn(state, date) ? PAUSE_KIND[pauseOn(state, date)!.kind].line : comeback ? hint : greeting)}</>}
        />
        <div className="bar" aria-label="XP"><i style={{ width: `${((xp - lo) / (hi - lo)) * 100}%` }} /></div>
        <p className="muted small">{xp - lo} / {hi - lo} XP vers le niveau {lvl + 1}</p>
      </header>

      <nav className="daynav" aria-label="Choisir le jour">
        <button onClick={() => setViewed(addDays(date, -1))} disabled={date <= addDays(state.start, -7)} aria-label="Jour précédent">‹</button>
        <span className="grow"><b>{isToday ? 'Aujourd’hui' : date === addDays(real, -1) ? 'Hier' : dateLabel}</b>{!isToday && <small>Tu notes ce que tu as fait ce jour-là</small>}</span>
        {!isToday && <button className="ghost sm" onClick={() => setViewed(real)}>Aujourd’hui</button>}
        <button onClick={() => setViewed(addDays(date, 1))} disabled={isToday} aria-label="Jour suivant">›</button>
      </nav>
      {lateNight && (
        <p className="notice">🌙 Il est tard : tu veux noter ta routine sur <b>hier</b> ? <button className="link" onClick={() => setViewed(addDays(real, -1))}>Aller à hier</button></p>
      )}

      {isToday && <PauseCard />}

      {Object.keys(state.log).length > 14 && daysSince(state.backup.lastAt) > 21 && !(isNative() && state.backup.auto && state.backup.lastNote.startsWith('Enregistrée')) && (
        <p className="notice">💾 Pas de sauvegarde depuis longtemps. <button className="link" onClick={() => manualBackup(state).then(() => update((s) => ({ ...s, backup: { ...s.backup, lastAt: new Date().toISOString(), lastNote: 'Sauvegarde manuelle.' } }))).catch(() => {})}>Sauvegarder maintenant</button></p>
      )}

      {expiring(state).slice(0, 3).map(({ p, life }) => (
        <p key={p.id} className="notice">{life.state === 'expired' ? '⛔' : '⏳'} {p.name} {life.state === 'expired' ? 'est périmé : pense à le renouveler' : `est à renouveler dans ${life.days} j`}</p>
      ))}

      {claimable > 0 && (
        <p className="notice">🎯 {claimable} quête{claimable > 1 ? 's' : ''} à réclamer dans l’onglet Compagnon !</p>
      )}

      {pick && (
        <p className="notice rot">{pick === 'rest' ? '🌙 Soirée repos : pas d’actif ce soir, hydrate et c’est tout.' : `🔄 Actif de ce soir : ${pickName}`}</p>
      )}

      <div className="orderbar">
        <button className={`ghost sm ${lite ? 'on' : ''}`} onClick={toggleLite}>🌿 {lite ? 'Mode simplifié activé' : 'Mode simplifié'}</button>
        {due.length > 1 && <button className={`ghost sm ${order ? 'on' : ''}`} onClick={() => setOrder(!order)}>{order ? '✓ Terminé' : '↕️ Ordre'}</button>}
      </div>
      {lite && <p className="muted small center">Seulement l’essentiel aujourd’hui : parfait pour un voyage ou un jour de fatigue 🤍</p>}
      {order && <p className="muted small center">Place tes soins dans l’ordre où tu les fais (▲ ▼).</p>}

      {SLOT_ORDER.map((slot) => {
        const list = due.filter((o) => o.slot === slot)
        if (!list.length) return null
        return (
          <section key={slot} className="card">
            <h2>{SLOT_TITLE[slot]}</h2>
            <ul className="tasks">
              {list.map((o, i) => {
                const t = o.task
                const on = isOccDone(state, date, o)
                const prod = state.products.find((p) => p.id === t.productId)
                return (
                  <li key={o.key} className={order ? 'ordering' : ''}>
                    <button className={`task ${on ? 'done' : ''}`} onClick={() => toggle(o)}>
                      <StepIcon emoji={t.emoji} category={t.category} />
                      <span className="grow">
                        <b>{t.label}</b>
                        <small>{stepById(t.step)?.label ?? CATEGORY_LABEL[t.category]}{prod?.brand ? ` · ${prod.brand}` : ''}{t.slots.length > 1 || t.everyDays > 1 || t.weekdays?.length || t.timesPerWeek ? ` · ${describeFreq({ ...t, slots: ['any'] })}` : ''}</small>
                      </span>
                      <span className="check">{on ? '✓' : ''}</span>
                      {pops.filter((p) => p.id === o.key).map((p) => <span key={p.k} className="pop">+10 ✨</span>)}
                    </button>
                    {order && (
                      <span className="mover h">
                        <button disabled={i === 0} onClick={() => update((s) => swapTasks(s, t.id, list[i - 1].task.id))} aria-label="Monter">▲</button>
                        <button disabled={i === list.length - 1} onClick={() => update((s) => swapTasks(s, t.id, list[i + 1].task.id))} aria-label="Descendre">▼</button>
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
      {stats.complete && <p className="center muted">Bonus journée complète : +20 XP 🎉</p>}

      <section className="card journal-card">
        <h2>📝 Journal {isToday ? 'du jour' : 'de ce jour'}</h2>
        <div className="moods" role="radiogroup" aria-label="Humeur">
          {(['😞', '😕', '😐', '🙂', '😄'] as const).map((e, i) => (
            <button key={e} role="radio" aria-checked={note?.mood === i + 1} className={`mood ${note?.mood === i + 1 ? 'on' : ''}`} onClick={() => setNote({ mood: note?.mood === i + 1 ? undefined : ((i + 1) as 1 | 2 | 3 | 4 | 5) })}>{e}</button>
          ))}
        </div>
        <textarea rows={2} placeholder="Une note rapide : peau qui tiraille, nouveau produit, fatigue…" value={note?.text ?? ''} onChange={(e) => setNote({ text: e.target.value })} />
      </section>
      <Confetti burst={party} />
    </>
  )
}
