import { useState } from 'react'
import { initialState, normalize, uid, useGlow } from '../store'
import { CATEGORY_LABEL, addDays, describeFreq, levelFor, streak, totalXp, today } from '../game'
import { Mascot } from '../Mascot'
import { CONCERNS, GOALS, SKIN_TYPES } from '../rewards'
import { daysSince, manualBackup, readBackup } from '../backup'
import { isNative } from '../native'
import { FAMILY_NAMES } from './ProductExtras'
import { ChipSelect, FrequencyPicker, type Freq } from '../ui'
import { patchTask as patchTaskIn } from '../routine'
import { stepsFor, stepById, inferStep, CATEGORY_EMOJI, type Step } from '../steps'
import { Reminders } from './Reminders'
import { download } from '../reminders'
import type { Category, State, Task } from '../types'

interface Suggestion { step: string; label?: string; freq: { slots: Task['slots']; everyDays: number; weekdays?: number[]; timesPerWeek?: number } }
const SUGGESTIONS: Suggestion[] = [
  { step: 'bodyscrub', freq: { slots: ['any'], everyDays: 1, timesPerWeek: 1 } },
  { step: 'intimate', freq: { slots: ['any'], everyDays: 1 } },
  { step: 'body', freq: { slots: ['evening'], everyDays: 1 } },
  { step: 'hands', freq: { slots: ['any'], everyDays: 1 } },
  { step: 'deodorant', freq: { slots: ['morning'], everyDays: 1 } },
  { step: 'shaving', freq: { slots: ['any'], everyDays: 1, timesPerWeek: 2 } },
  { step: 'mouthwash', freq: { slots: ['evening'], everyDays: 1 } },
  { step: 'floss', freq: { slots: ['evening'], everyDays: 1 } },
  { step: 'conditioner', freq: { slots: ['any'], everyDays: 2 } },
  { step: 'hairmask', freq: { slots: ['any'], everyDays: 7 } },
  { step: 'hairserum', freq: { slots: ['any'], everyDays: 1 } },
  { step: 'hairoil', freq: { slots: ['any'], everyDays: 7 } },
  { step: 'leavein', freq: { slots: ['any'], everyDays: 2 } },
  { step: 'scalp', freq: { slots: ['any'], everyDays: 7 } },
  { step: 'hairtreat', freq: { slots: ['evening'], everyDays: 1 } },
  { step: 'bodyoil', freq: { slots: ['evening'], everyDays: 1, timesPerWeek: 3 } },
  { step: 'feet', freq: { slots: ['evening'], everyDays: 7 } },
  { step: 'exfoliant', freq: { slots: ['evening'], everyDays: 1, timesPerWeek: 2 } },
  { step: 'facemask', freq: { slots: ['evening'], everyDays: 7 } },
  { step: 'eyes', freq: { slots: ['morning', 'evening'], everyDays: 1 } },
  { step: 'lips', freq: { slots: ['any'], everyDays: 1 } },
  { step: 'toner', freq: { slots: ['morning', 'evening'], everyDays: 1 } },
  { step: 'makeup', freq: { slots: ['evening'], everyDays: 1 } },
]

export function Me({ replace }: { replace: (s: State) => void }) {
  const { state, update } = useGlow()
  const xp = totalXp(state)
  const lvl = levelFor(xp)
  const p = state.profile
  const setP = (patch: Partial<State['profile']>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))
  const [label, setLabel] = useState('')
  const [cat, setCat] = useState<Category>('skin')
  const [freq, setFreq] = useState<Freq>({ slots: ['morning'], everyDays: 1 })
  const [editId, setEditId] = useState<string | null>(null)
  const patchTask = (id: string, patch: Partial<Task>) => update((s) => patchTaskIn(s, id, patch))

  const [step, setStep] = useState('')
  const add = () => {
    if (!label.trim()) return
    const st = step || inferStep(cat, label)
    update((s) => ({ ...s, tasks: [...s.tasks, { id: uid(), label: label.trim(), emoji: stepById(st)?.emoji ?? CATEGORY_EMOJI[cat], category: cat, step: st, ...freq }] }))
    setLabel('')
    setStep('')
  }
  const suggested = SUGGESTIONS.filter((x) => !state.tasks.some((t) => t.step === x.step))
  const addSuggestion = (x: Suggestion) => {
    const id = uid()
    const st = stepById(x.step) as Step
    update((s) => ({ ...s, tasks: [...s.tasks, { id, label: x.label ?? st.label, emoji: st.emoji, category: st.category, step: st.id, ...x.freq }] }))
    setEditId(id)
  }

  const [busy, setBusy] = useState(false)
  const doBackup = async () => {
    setBusy(true)
    try {
      await manualBackup(state)
      update((s) => ({ ...s, backup: { ...s.backup, lastAt: new Date().toISOString(), lastNote: 'Envoyée / téléchargée manuellement.' } }))
    } catch { alert('La sauvegarde a échoué.') }
    setBusy(false)
  }
  const importFile = async (f?: File) => {
    if (!f) return
    try {
      const data = await readBackup(await f.text())
      if (confirm('Remplacer toutes tes données actuelles par cette sauvegarde ?')) replace({ ...data, profile: { ...data.profile, onboarded: true } })
    } catch { alert('Fichier invalide.') }
  }

  return (
    <>
      <h1 className="title">Mon profil 👤</h1>
      <section className="card profile">
        <Mascot mood="happy" outfit={state.settings.equipped} species={state.pet.species} fur={state.pet.fur} size={100} />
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
        <p className="lbl">Ingrédients à éviter <small>(on te prévient sur les produits concernés)</small></p>
        <ChipSelect options={FAMILY_NAMES} value={p.avoid} onChange={(v) => setP({ avoid: v })} custom="Autre ingrédient (ex : huile de coco)…" />
        <p className="lbl">Mes problématiques de peau <small>(plusieurs possibles)</small></p>
        <ChipSelect options={CONCERNS} value={p.concerns} onChange={(v) => setP({ concerns: v })} custom="Autre problématique…" />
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
        <label className="check-row"><input type="checkbox" checked={state.settings.seasonal} onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, seasonal: e.target.checked } }))} /><span>🍂 Thème de saison <small>(les couleurs suivent le printemps, l’été, l’automne, l’hiver)</small></span></label>
        <p className="muted small">Les thèmes de couleur se débloquent dans l’onglet Compagnon.</p>
      </section>

      <section className="card">
        <h2>Mode simplifié 🌿</h2>
        <p className="muted small">Voyage, maladie, grosse fatigue : pendant ces jours, seul l’essentiel est demandé (nettoyer, hydrater, SPF, dents, douche). Ta routine complète n’est pas modifiée et tes jours simplifiés comptent pour ta série.</p>
        <div className="row">
          {[1, 3, 7].map((n) => (
            <button key={n} className="ghost" onClick={() => update((s) => ({ ...s, lite: [...new Set([...s.lite, ...Array.from({ length: n }, (_, i) => addDays(today(), i))])] }))}>{n === 1 ? 'Aujourd’hui' : `${n} jours`}</button>
          ))}
        </div>
        {state.lite.filter((d) => d >= today()).length > 0 && (
          <button className="link" onClick={() => update((s) => ({ ...s, lite: s.lite.filter((d) => d < today()) }))}>Arrêter le mode simplifié ({state.lite.filter((d) => d >= today()).length} jour(s) prévu(s))</button>
        )}
      </section>

      <Reminders />

      <section className="card">
        <h2>Ma routine</h2>
        <ul className="journal">
          {state.tasks.map((t) => (
            <li key={t.id} className="taskedit">
              <div className="row nowrap">
                <span className="big">{t.emoji}</span>
                <span className="grow">
                  <b>{t.label}</b>
                  <small>{stepById(t.step)?.label ?? CATEGORY_LABEL[t.category]} · {describeFreq(t)}</small>
                </span>
                <button className="x" aria-label="Modifier" onClick={() => setEditId(editId === t.id ? null : t.id)}>✏️</button>
                <button className="x" aria-label="Supprimer" onClick={() => update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== t.id) }))}>×</button>
              </div>
              {editId === t.id && (
                <div className="editpanel">
                  <input value={t.label} onChange={(e) => patchTask(t.id, { label: e.target.value })} aria-label="Nom du soin" />
                  <label>Étape de routine
                    <select value={t.step ?? ''} onChange={(e) => patchTask(t.id, { step: e.target.value || undefined })}>
                      <option value="">Non précisée</option>
                      {stepsFor(t.category).map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
                    </select>
                  </label>
                  <FrequencyPicker value={t} onChange={(f) => patchTask(t.id, f)} />
                </div>
              )}
            </li>
          ))}
        </ul>
        {suggested.length > 0 && (
          <>
            <h3>Suggestions</h3>
            <p className="muted small">Un geste en plus ? Touche pour l’ajouter, puis règle son rythme.</p>
            <div className="tagrow suggest">
              {suggested.map((x) => <button key={x.step} type="button" className="tag" onClick={() => addSuggestion(x)}>{stepById(x.step)?.emoji} {x.label ?? stepById(x.step)?.label}</button>)}
            </div>
          </>
        )}
        <h3>Ajouter un soin</h3>
        <input placeholder="Ex : Masque en tissu" value={label} onChange={(e) => setLabel(e.target.value)} />
        <select value={cat} onChange={(e) => { const c = e.target.value as Category; setCat(c); setStep(''); if (c === 'shower' || c === 'hair') setFreq({ ...freq, slots: ['any'] }) }}>
          {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
        </select>
        <label>Étape de routine
          <select value={step} onChange={(e) => setStep(e.target.value)}>
            <option value="">Automatique</option>
            {stepsFor(cat).map((st) => <option key={st.id} value={st.id}>{st.label}</option>)}
          </select>
        </label>
        <FrequencyPicker value={freq} onChange={setFreq} />
        <button className="primary" disabled={!label.trim()} onClick={add}>Ajouter</button>
      </section>

      <section className="card">
        <h2>Mes données 💾</h2>
        <p className="muted small">Tout est stocké sur cet appareil. {state.backup.lastAt ? `Dernière sauvegarde : il y a ${daysSince(state.backup.lastAt)} jour(s). ${state.backup.lastNote}` : 'Aucune sauvegarde pour l’instant.'}</p>
        <label className="check-row"><input type="checkbox" checked={state.backup.includePhotos} onChange={(e) => update((s) => ({ ...s, backup: { ...s.backup, includePhotos: e.target.checked } }))} /><span>Inclure les photos dans la sauvegarde</span></label>
        {isNative() && <label className="check-row"><input type="checkbox" checked={state.backup.auto} onChange={(e) => update((s) => ({ ...s, backup: { ...s.backup, auto: e.target.checked } }))} /><span>Sauvegarde automatique chaque semaine <small>(Documents/Glow, 4 dernières gardées)</small></span></label>}
        <div className="row">
          <button className="ghost" disabled={busy} onClick={doBackup}>{busy ? '…' : isNative() ? '⬆️ Sauvegarder / envoyer' : '⬇️ Sauvegarder'}</button>
          <label className="ghost filebtn">⬆️ Restaurer<input type="file" accept="application/json" hidden onChange={(e) => importFile(e.target.files?.[0])} /></label>
        </div>
        <p className="muted small">Pour ne rien perdre en changeant de téléphone : envoie la sauvegarde vers Drive ou par mail, puis restaure-la sur le nouvel appareil.</p>
      </section>

      <button className="link danger" onClick={() => { if (confirm('Tout effacer et recommencer ?')) replace(initialState()) }}>Réinitialiser mes données</button>
    </>
  )
}
