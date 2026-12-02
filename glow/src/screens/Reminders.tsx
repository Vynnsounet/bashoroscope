import { useEffect, useState } from 'react'
import { uid, useGlow } from '../store'
import { DAYS_FR, buildIcs, download, notifSupported, showNotif, toast } from '../reminders'
import { askExactAlarms, exactAlarmsOk, isNative, nativePerm, nativeRequest, nativeTest, syncNativeReminders } from '../native'
import type { Reminder } from '../types'

const PRESETS: { label: string; time: string; days: number[]; kind: Reminder['kind'] }[] = [
  { label: 'C’est l’heure de la routine du matin ☀️', time: '08:00', days: [0, 1, 2, 3, 4, 5, 6], kind: 'morning' },
  { label: 'Routine du soir : démaquille-toi et chouchoute-toi 🌙', time: '21:30', days: [0, 1, 2, 3, 4, 5, 6], kind: 'evening' },
  { label: 'Photo de suivi de la semaine 📸', time: '10:00', days: [0], kind: 'photo' },
]

export function Reminders() {
  const { state, update } = useGlow()
  const native = isNative()
  const [perm, setPerm] = useState<string>(native ? 'prompt' : notifSupported() ? Notification.permission : 'unsupported')
  const [exact, setExact] = useState(true)
  useEffect(() => {
    if (!native) return
    nativePerm().then(setPerm).catch(() => {})
    exactAlarmsOk().then(setExact)
  }, [native])
  const [label, setLabel] = useState('')
  const [time, setTime] = useState('20:00')
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6])

  const add = (r: Omit<Reminder, 'id' | 'enabled'>) => update((s) => ({ ...s, reminders: [...s.reminders, { ...r, id: uid(), enabled: true }] }))
  const patch = (id: string, p: Partial<Reminder>) => update((s) => ({ ...s, reminders: s.reminders.map((r) => (r.id === id ? { ...r, ...p } : r)) }))
  const toggleDay = (list: number[], d: number) => (list.includes(d) ? list.filter((x) => x !== d) : [...list, d].sort())

  const ask = async () => {
    if (native) {
      const p = await nativeRequest()
      setPerm(p)
      if (p === 'granted') syncNativeReminders(state.reminders, state.profile.mascotName || 'Mochi')
      return
    }
    if (!notifSupported()) return
    const p = await Notification.requestPermission()
    setPerm(p)
    if (p === 'granted') showNotif(`${state.profile.mascotName || 'Mochi'} 🌷`, 'Les notifications sont activées !')
  }

  return (
    <section className="card">
      <h2>⏰ Mes rappels</h2>
      {state.reminders.length === 0 && <p className="muted small">Aucun rappel pour l’instant. Choisis tes horaires, toi seul·e décides.</p>}
      <ul className="rem-list">
        {state.reminders.map((r) => (
          <li key={r.id} className={r.enabled ? '' : 'off'}>
            <div className="row">
              <input type="time" value={r.time} onChange={(e) => e.target.value && patch(r.id, { time: e.target.value })} />
              <input value={r.label} onChange={(e) => patch(r.id, { label: e.target.value })} aria-label="Message" />
            </div>
            <div className="dayrow">
              {DAYS_FR.map((n, d) => <button key={d} className={`day ${r.days.includes(d) ? 'on' : ''}`} onClick={() => patch(r.id, { days: toggleDay(r.days, d) })}>{n[0]}</button>)}
              <input type="checkbox" className="switch" checked={r.enabled} aria-label="Activer" onChange={(e) => patch(r.id, { enabled: e.target.checked })} />
              <button className="x" aria-label="Supprimer" onClick={() => update((s) => ({ ...s, reminders: s.reminders.filter((x) => x.id !== r.id) }))}>×</button>
            </div>
          </li>
        ))}
      </ul>

      <h3>Ajouter un rappel</h3>
      <div className="tagrow">
        {PRESETS.map((p) => <button key={p.kind} className="tag" onClick={() => add(p)}>+ {p.label.split(' ').slice(0, 3).join(' ')}…</button>)}
      </div>
      <div className="row">
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        <input placeholder="Message du rappel" value={label} onChange={(e) => setLabel(e.target.value)} />
      </div>
      <div className="dayrow">
        {DAYS_FR.map((n, d) => <button key={d} className={`day ${days.includes(d) ? 'on' : ''}`} onClick={() => setDays(toggleDay(days, d))}>{n[0]}</button>)}
      </div>
      <button className="primary" disabled={!label.trim() || !days.length || !time} onClick={() => { add({ label: label.trim(), time, days, kind: 'custom' }); setLabel('') }}>Ajouter</button>

      <h3>Notifications</h3>
      {perm === 'unsupported' && <p className="muted small">Ce navigateur ne gère pas les notifications. Utilise l’export calendrier ci-dessous.</p>}
      {perm === 'default' && <button className="ghost" onClick={ask}>🔔 Autoriser les notifications</button>}
      {perm === 'denied' && <p className="muted small">Notifications bloquées : autorise-les dans les réglages du navigateur ou du téléphone.</p>}
      {perm === 'granted' && native && <button className="ghost" onClick={() => nativeTest(state.profile.mascotName || 'Mochi')}>Tester une notification (dans 2 s)</button>}
      {perm === 'granted' && native && !exact && (
        <>
          <p className="muted small">Pour des rappels à la minute près, autorise les « alarmes et rappels » pour Glow.</p>
          <button className="ghost" onClick={askExactAlarms}>⏱️ Autoriser les alarmes précises</button>
        </>
      )}
      {perm === 'granted' && !native && <button className="ghost" onClick={async () => { if (!(await showNotif(`${state.profile.mascotName || 'Mochi'} 🌷`, 'Test : ça marche ! 💖'))) toast('Test : ça marche ! 💖') }}>Tester une notification</button>}
      {native ? (
        <p className="muted small">Les rappels sonnent même appli fermée ou téléphone redémarré.</p>
      ) : (
        <>
          <p className="muted small">
            Les rappels se déclenchent quand l’appli est ouverte ou en arrière-plan. Pour être prévenu·e même appli fermée, ajoute-les à ton calendrier : ton téléphone s’en charge.
          </p>
          <button className="ghost" disabled={!state.reminders.some((r) => r.enabled)} onClick={() => download('glow-rappels.ics', buildIcs(state.reminders), 'text/calendar')}>📅 Exporter vers mon calendrier</button>
        </>
      )}
    </section>
  )
}
