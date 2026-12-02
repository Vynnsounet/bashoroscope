import { useState } from 'react'
import { useGlow } from './store'
import { CONCERNS, GOALS, SKIN_TYPES } from './rewards'
import { ChipSelect } from './ui'
import { Mascot } from './Mascot'

export function Onboarding() {
  const { update } = useGlow()
  const [name, setName] = useState('')
  const [mascotName, setMascotName] = useState('Mochi')
  const [skinType, setSkinType] = useState('')
  const [goals, setGoals] = useState<string[]>([])
  const [concerns, setConcerns] = useState<string[]>([])
  const [cycle, setCycle] = useState(false)

  const finish = (skip = false) =>
    update((s) => ({
      ...s,
      profile: skip ? { ...s.profile, onboarded: true } : { ...s.profile, name: name.trim(), mascotName: mascotName.trim() || 'Mochi', skinType, goals, concerns, cycleTracking: cycle, onboarded: true },
    }))

  return (
    <div className="modal">
      <div className="sheet">
        <div className="center"><Mascot mood="happy" size={110} /></div>
        <h1 className="center">Bienvenue ! 🌷</h1>
        <p className="center muted">Quelques questions pour personnaliser ton appli. Tout reste sur ton téléphone.</p>

        <label>Comment tu t’appelles ?<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ton prénom" /></label>
        <label>Et ta mascotte ?<input value={mascotName} onChange={(e) => setMascotName(e.target.value)} placeholder="Mochi" /></label>

        <p className="lbl">Ton type de peau</p>
        <div className="tagrow">
          {SKIN_TYPES.map((t) => <button key={t} className={`tag ${skinType === t ? 'on' : ''}`} onClick={() => setSkinType(skinType === t ? '' : t)}>{t}</button>)}
        </div>

        <p className="lbl">Tes problématiques de peau <small>(plusieurs possibles)</small></p>
        <ChipSelect options={CONCERNS} value={concerns} onChange={setConcerns} custom="Autre problématique…" />

        <p className="lbl">Tes objectifs</p>
        <div className="tagrow">
          {GOALS.map((g) => <button key={g} className={`tag ${goals.includes(g) ? 'on' : ''}`} onClick={() => setGoals((c) => (c.includes(g) ? c.filter((x) => x !== g) : [...c, g]))}>{g}</button>)}
        </div>

        <label className="switch-row">
          <span><b>Suivre mon cycle</b><small>Optionnel : pour relier ta peau à tes phases</small></span>
          <input type="checkbox" className="switch" checked={cycle} onChange={(e) => setCycle(e.target.checked)} />
        </label>

        <button className="primary" onClick={() => finish()}>C’est parti ✨</button>
        <button className="link" onClick={() => finish(true)}>Passer pour l’instant</button>
      </div>
    </div>
  )
}
