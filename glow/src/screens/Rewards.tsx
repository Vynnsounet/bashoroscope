import { useGlow } from '../store'
import { badges, levelFloor, levelFor, totalXp } from '../game'
import { weeklyQuests } from '../quests'
import { PALETTES, WARDROBE } from '../rewards'
import { Mascot } from '../Mascot'
import { toast } from '../reminders'

export function Rewards() {
  const { state, update } = useGlow()
  const xp = totalXp(state)
  const lvl = levelFor(xp)
  const quests = weeklyQuests(state)
  const bs = badges(state)
  const eq = state.settings.equipped
  const setEq = (slot: 'head' | 'face' | 'fx', id: string) => update((s) => ({ ...s, settings: { ...s.settings, equipped: { ...s.settings.equipped, [slot]: id } } }))

  const claim = (id: string, reward: number) => {
    update((s) => ({ ...s, claimed: { ...s.claimed, [id]: reward } }))
    toast(`Quête réussie ! +${reward} XP 🎉`)
    navigator.vibrate?.(30)
  }

  return (
    <>
      <h1 className="title">Récompenses 🏆</h1>
      <section className="card profile">
        <Mascot mood="happy" outfit={eq} size={110} />
        <div>
          <h2>Niveau {lvl}</h2>
          <p className="muted">{xp} XP · prochain palier à {levelFloor(lvl + 1)}</p>
        </div>
      </section>

      <section className="card">
        <h2>🎯 Quêtes de la semaine</h2>
        <ul className="journal">
          {quests.map((q) => {
            const ok = q.progress >= q.target
            return (
              <li key={q.id} className="quest">
                <span className="big">{q.emoji}</span>
                <span className="grow">
                  <b>{q.title}</b>
                  <div className="bar sm"><i style={{ width: `${(q.progress / q.target) * 100}%` }} /></div>
                  <small>{q.progress} / {q.target} · +{q.reward} XP</small>
                </span>
                {q.claimed ? <span className="ok">✓</span> : <button className="ghost sm" disabled={!ok} onClick={() => claim(q.id, q.reward)}>{ok ? 'Réclamer' : '…'}</button>}
              </li>
            )
          })}
        </ul>
        <p className="muted small">De nouvelles quêtes arrivent chaque lundi.</p>
      </section>

      <section className="card">
        <h2>👗 Garde-robe de {state.profile.mascotName || 'Mochi'}</h2>
        {(['head', 'face', 'fx'] as const).map((slot) => (
          <div key={slot}>
            <h3>{slot === 'head' ? 'Sur la tête' : slot === 'face' ? 'Visage' : 'Effets'}</h3>
            <div className="items">
              {WARDROBE.filter((w) => w.slot === slot).map((w) => {
                const locked = lvl < w.level
                return (
                  <button key={w.id} disabled={locked} className={`item ${eq[slot] === w.id ? 'on' : ''}`} onClick={() => setEq(slot, w.id)}>
                    <span>{locked ? '🔒' : w.emoji}</span>
                    <small>{locked ? `Niv. ${w.level}` : w.name}</small>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>🎨 Thèmes</h2>
        <div className="items">
          {PALETTES.map((p) => {
            const locked = lvl < p.level
            return (
              <button key={p.id} disabled={locked} className={`item ${state.settings.palette === p.id ? 'on' : ''}`} onClick={() => update((s) => ({ ...s, settings: { ...s.settings, palette: p.id } }))}>
                <span className="swatch" style={{ background: locked ? '#ccc' : p.swatch }} />
                <small>{locked ? `Niv. ${p.level}` : p.name}</small>
              </button>
            )
          })}
        </div>
      </section>

      <section className="card">
        <h2>Badges</h2>
        <div className="badges">
          {bs.map((b) => (
            <div key={b.id} className={`badge ${b.got ? 'got' : ''}`}>
              <span>{b.got ? b.emoji : '🔒'}</span>
              <b>{b.name}</b>
              <small>{b.desc}</small>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
