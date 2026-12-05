import { useEffect, useState } from 'react'
import { useGlow } from '../store'
import { Scene } from '../Scene'
import { dayStats, streak, today } from '../game'
import { MILESTONES, STREAK_LINES, nextMilestone, openStreak, weekStrip, type OpenResult } from '../streak'

const DAY = ['D', 'L', 'M', 'M', 'J', 'V', 'S']

/** Écran du matin : première ouverture de la journée. Affiche la série d'ouverture et les points gagnés. */
export function StreakScreen({ result, onClose }: { result: OpenResult; onClose: () => void }) {
  const { state } = useGlow()
  const date = today()
  const [shown, setShown] = useState(0)
  const total = result.base + result.bonus
  const stats = dayStats(state, date)
  const strip = weekStrip(state, date)
  const next = nextMilestone(result.n)
  const name = state.profile.mascotName || 'Mochi'
  const line = STREAK_LINES[new Date().getDate() % STREAK_LINES.length]

  // les points se comptent à l'écran
  useEffect(() => {
    let n = 0
    const t = setInterval(() => { n++; setShown(Math.min(total, n)); if (n >= total) clearInterval(t) }, 45)
    return () => clearInterval(t)
  }, [total])

  const hello = state.profile.name ? `Bonjour ${state.profile.name} !` : 'Bonjour !'

  return (
    <div className="streakscr" role="dialog" aria-label="Série du jour">
      <div className="ss-inner">
        <p className="ss-hello">{hello} ☀️</p>
        <div className="flame" aria-hidden>🔥</div>
        <div className="ss-count"><b>{result.n}</b><span>{result.n > 1 ? 'jours de suite' : 'jour'}</span></div>
        <p className="ss-sub">{result.n > 1 ? 'que tu viens prendre soin de toi' : 'C’est le début d’une belle série'}</p>

        <div className="ss-pts"><span>+{shown}</span> points{result.bonus > 0 && <em>dont {result.bonus} de bonus 🎁</em>}</div>

        <div className="ss-week">
          {strip.map((d, i) => (
            <div key={d.date} className={`ss-day ${d.opened ? 'on' : ''} ${d.paused && !d.opened ? 'off' : ''} ${i === 6 ? 'now' : ''}`}>
              <i>{d.opened ? '🔥' : d.paused ? '🌙' : ''}</i>
              <small>{DAY[new Date(d.date + 'T12:00').getDay()]}</small>
            </div>
          ))}
        </div>

        {next && <p className="ss-next">Prochain bonus : <b>{next} jours</b> (+{MILESTONES[next]} points) — encore {next - result.n} !</p>}

        <div className="ss-scene">
          <Scene compact pet={state.pet} outfit={state.settings.equipped} mood="happy" doing="none" onPet={() => {}}
            bubble={<><small className="who">{name}</small>{line}</>} />
        </div>

        <p className="ss-today">
          {stats.due > 0 ? <>Aujourd’hui : <b>{stats.due} soin{stats.due > 1 ? 's' : ''}</b> t’attendent{streak(state) > 0 ? ` · série de soins : ${streak(state)} 🌷` : ''}</> : 'Aujourd’hui, c’est repos 🌿'}
        </p>
        <button className="primary big-btn" onClick={onClose}>Commencer ma journée ✨</button>
      </div>
    </div>
  )
}

export { openStreak }
