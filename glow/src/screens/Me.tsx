import { useState } from 'react'
import { initialState, uid, useGlow } from '../store'
import { CATEGORY_LABEL, badges, levelFloor, levelFor, streak, totalXp } from '../game'
import { Mascot } from '../Mascot'
import type { Category, Slot } from '../types'

export function Me() {
  const { state, update } = useGlow()
  const xp = totalXp(state)
  const lvl = levelFor(xp)
  const bs = badges(state)
  const [label, setLabel] = useState('')
  const [cat, setCat] = useState<Category>('skin')
  const [slot, setSlot] = useState<Slot>('morning')
  const [every, setEvery] = useState(1)

  const add = () => {
    if (!label.trim()) return
    update((s) => ({ ...s, tasks: [...s.tasks, { id: uid(), label: label.trim(), emoji: { skin: '🧴', teeth: '🪥', shower: '🚿', hair: '💆' }[cat], category: cat, slot: cat === 'shower' || cat === 'hair' ? 'any' : slot, everyDays: every }] }))
    setLabel('')
  }

  return (
    <>
      <h1 className="title">Moi 🏆</h1>
      <section className="card profile">
        <Mascot mood="happy" level={lvl} size={110} />
        <div>
          <h2>Niveau {lvl}</h2>
          <p className="muted">{xp} XP · prochain palier à {levelFloor(lvl + 1)}</p>
          <p className="muted">🔥 Série : {streak(state)} jour(s)</p>
          <p className="muted small">{lvl < 3 ? 'Niv. 3 : un nœud pour Mochi 🎀' : lvl < 6 ? 'Niv. 6 : une couronne 👑' : lvl < 9 ? 'Niv. 9 : des étincelles ✨' : 'Mochi est au max du style 💅'}</p>
        </div>
      </section>

      <section className="card">
        <h2>Badges</h2>
        <div className="badges">
          {bs.map((b) => (
            <div key={b.id} className={`badge ${b.got ? 'got' : ''}`} title={b.desc}>
              <span>{b.got ? b.emoji : '🔒'}</span>
              <b>{b.name}</b>
              <small>{b.desc}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Ma routine</h2>
        <ul className="journal">
          {state.tasks.map((t) => (
            <li key={t.id}>
              <span className="big">{t.emoji}</span>
              <span className="grow">
                <b>{t.label}</b>
                <small>{CATEGORY_LABEL[t.category]} · {t.slot === 'morning' ? 'matin' : t.slot === 'evening' ? 'soir' : 'journée'}{t.everyDays > 1 ? ` · tous les ${t.everyDays} j` : ''}</small>
              </span>
              <button className="x" aria-label="Supprimer" onClick={() => update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== t.id) }))}>×</button>
            </li>
          ))}
        </ul>
        <h3>Ajouter un soin</h3>
        <input placeholder="Ex : Masque en tissu" value={label} onChange={(e) => setLabel(e.target.value)} />
        <div className="row">
          <select value={cat} onChange={(e) => setCat(e.target.value as Category)}>
            {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
          {(cat === 'skin' || cat === 'teeth') && (
            <select value={slot} onChange={(e) => setSlot(e.target.value as Slot)}>
              <option value="morning">Matin</option>
              <option value="evening">Soir</option>
            </select>
          )}
          <select value={every} onChange={(e) => setEvery(Number(e.target.value))}>
            <option value={1}>Chaque jour</option>
            <option value={2}>Tous les 2 j</option>
            <option value={3}>Tous les 3 j</option>
            <option value={7}>Chaque semaine</option>
          </select>
        </div>
        <button className="primary" disabled={!label.trim()} onClick={add}>Ajouter</button>
      </section>

      <button className="link danger" onClick={() => { if (confirm('Tout effacer et recommencer ?')) update(() => initialState()) }}>Réinitialiser mes données</button>
    </>
  )
}
