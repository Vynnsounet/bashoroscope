import { useState } from 'react'
import { initialState, normalize, uid, useGlow } from '../store'
import { CATEGORY_LABEL, levelFor, streak, totalXp, today } from '../game'
import { Mascot } from '../Mascot'
import { GOALS, SKIN_TYPES } from '../rewards'
import { Reminders } from './Reminders'
import { download } from '../reminders'
import type { Category, Slot, State } from '../types'

export function Me({ replace }: { replace: (s: State) => void }) {
  const { state, update } = useGlow()
  const xp = totalXp(state)
  const lvl = levelFor(xp)
  const p = state.profile
  const setP = (patch: Partial<State['profile']>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
  const [label, setLabel] = useState('')
  const [cat, setCat] = useState<Category>('skin')
  const [slot, setSlot] = useState<Slot>('morning')
  const [every, setEvery] = useState(1)

  const add = () => {
    if (!label.trim()) return
    update((s) => ({ ...s, tasks: [...s.tasks, { id: uid(), label: label.trim(), emoji: { skin: '🧴', teeth: '🪥', shower: '🚿', hair: '💆' }[cat], category: cat, slot: cat === 'shower' || cat === 'hair' ? 'any' : slot, everyDays: every }] }))
    setLabel('')
  }

  const importFile = async (f?: File) => {
    if (!f) return
    try {
      const data = normalize(JSON.parse(await f.text()))
      if (confirm('Remplacer toutes tes données actuelles par cette sauvegarde ?')) replace({ ...data, profile: { ...data.profile, onboarded: true } })
    } catch { alert('Fichier invalide.') }
  }

  return (
    <>
      <h1 className="title">Mon profil 👤</h1>
      <section className="card profile">
        <Mascot mood="happy" outfit={state.settings.equipped} size={100} />
        <div>
          <h2>{p.name || 'Toi'}</h2>
          <p className="muted">Niveau {lvl} · {xp} XP</p>
          <p className="muted">🔥 Série : {streak(state)} jour(s)</p>
        </div>
      </section>

      <section className="card">
        <h2>À propos de moi</h2>
        <label>Prénom<input value={p.name} onChange={(e) => setP({ name: e.target.value })} placeholder="Ton prénom" /></label>
        <label>Nom de la mascotte<input value={p.mascotName} onChange={(e) => setP({ mascotName: e.target.value })} placeholder="Mochi" /></label>
        <p className="lbl">Type de peau</p>
        <div className="tagrow">
          {SKIN_TYPES.map((t) => <button key={t} className={`tag ${p.skinType === t ? 'on' : ''}`} onClick={() => setP({ skinType: p.skinType === t ? '' : t })}>{t}</button>)}
        </div>
        <p className="lbl">Objectifs</p>
        <div className="tagrow">
          {GOALS.map((g) => <button key={g} className={`tag ${p.goals.includes(g) ? 'on' : ''}`} onClick={() => setP({ goals: p.goals.includes(g) ? p.goals.filter((x) => x !== g) : [...p.goals, g] })}>{g}</button>)}
        </div>
        <label className="switch-row">
          <span><b>Suivre mon cycle</b><small>Relie ta peau à tes phases (onglet Peau)</small></span>
          <input type="checkbox" className="switch" checked={p.cycleTracking} onChange={(e) => setP({ cycleTracking: e.target.checked })} />
        </label>
        {p.cycleTracking && (
          <div className="row">
            <label>Durée du cycle (j)<input type="number" min={20} max={45} value={state.cycle.length} onChange={(e) => update((s) => ({ ...s, cycle: { ...s.cycle, length: Math.min(45, Math.max(20, Number(e.target.value) || 28)) } }))} /></label>
            <label>Durée des règles (j)<input type="number" min={2} max={10} value={state.cycle.period} onChange={(e) => update((s) => ({ ...s, cycle: { ...s.cycle, period: Math.min(10, Math.max(2, Number(e.target.value) || 5)) } }))} /></label>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Apparence</h2>
        <div className="seg">
          {([['auto', '🌗 Auto'], ['light', '☀️ Clair'], ['dark', '🌙 Sombre']] as const).map(([id, l]) => (
            <button key={id} className={state.settings.theme === id ? 'on' : ''} onClick={() => update((s) => ({ ...s, settings: { ...s.settings, theme: id } }))}>{l}</button>
          ))}
        </div>
        <p className="muted small">Les thèmes de couleur se débloquent dans l’onglet Récompenses.</p>
      </section>

      <Reminders />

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

      <section className="card">
        <h2>Mes données</h2>
        <p className="muted small">Tout est stocké sur cet appareil. Fais une sauvegarde de temps en temps (les photos ne sont pas incluses).</p>
        <div className="row">
          <button className="ghost" onClick={() => download(`glow-sauvegarde-${today()}.json`, JSON.stringify(state), 'application/json')}>⬇️ Sauvegarder</button>
          <label className="ghost filebtn">⬆️ Restaurer<input type="file" accept="application/json" hidden onChange={(e) => importFile(e.target.files?.[0])} /></label>
        </div>
      </section>

      <button className="link danger" onClick={() => { if (confirm('Tout effacer et recommencer ?')) replace(initialState()) }}>Réinitialiser mes données</button>
    </>
  )
}
