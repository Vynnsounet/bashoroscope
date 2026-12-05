import { useEffect, useState } from 'react'
import { Ctx, useStoreProvider } from './store'
import { Today } from './screens/Today'
import { Skin } from './screens/Skin'
import { Products } from './screens/Products'
import { Companion } from './screens/Companion'
import { Stats } from './screens/Stats'
import { Me } from './screens/Me'
import { Onboarding } from './Onboarding'
import { snooze, useReminderScheduler } from './reminders'
import { isNative, syncNativeReminders } from './native'
import { autoBackupNative, daysSince } from './backup'
import { StreakScreen } from './screens/StreakScreen'
import { claimOpen, hasOpened, type OpenResult } from './streak'
import { today } from './game'
import { seasonOf } from './companion'

const TABS = [
  { id: 'today', label: 'Aujourd’hui', icon: '🌷' },
  { id: 'skin', label: 'Peau', icon: '🫧' },
  { id: 'products', label: 'Produits', icon: '🧴' },
  { id: 'stats', label: 'Stats', icon: '📊' },
  { id: 'pet', label: 'Compagnon', icon: '🐰' },
  { id: 'me', label: 'Moi', icon: '👤' },
] as const

export function App() {
  const { state, update, replace } = useStoreProvider()
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('today')
  const [toastMsg, setToastMsg] = useState<{ msg: string; action?: { label: string; run: () => void } } | null>(null)

  const [opening, setOpening] = useState<OpenResult | null>(null)

  useReminderScheduler(state)

  // Écran de série : première ouverture de la journée, à partir de 5 h du matin
  useEffect(() => {
    const check = () => {
      if (!state.profile.onboarded || new Date().getHours() < 5 || hasOpened(state, today())) return
      const c = claimOpen(state, today())
      if (!c) return
      update(() => c.state)
      setOpening(c.result)
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.profile.onboarded, state.claimed])

  // Rappels natifs (Android) : resynchronisés à chaque modification
  useEffect(() => {
    if (isNative()) syncNativeReminders(state).catch(() => {})
  }, [state.reminders, state.profile.mascotName, state.log, state.pauses, state.products, state.photos])

  // Sauvegarde automatique (Android) : toutes les semaines, à l'ouverture
  useEffect(() => {
    if (!isNative() || !state.backup.auto || !state.profile.onboarded || daysSince(state.backup.lastAt) < 7) return
    const t = setTimeout(() => {
      autoBackupNative(state)
        .then((where) => update((s) => ({ ...s, backup: { ...s.backup, lastAt: new Date().toISOString(), lastNote: `Enregistrée dans ${where}` } })))
        .catch(() => update((s) => ({ ...s, backup: { ...s.backup, lastNote: 'La sauvegarde automatique a échoué (stockage indisponible)' } })))
    }, 4000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.backup.auto, state.profile.onboarded])

  // « Dans 1 h » depuis une notification web
  useEffect(() => {
    const m = (e: MessageEvent) => { if (e.data?.type === 'snooze') snooze(e.data.label) }
    navigator.serviceWorker?.addEventListener('message', m)
    return () => navigator.serviceWorker?.removeEventListener('message', m)
  }, [])

  // Thème clair/sombre + palette
  useEffect(() => {
    const el = document.documentElement
    if (state.settings.theme === 'auto') el.removeAttribute('data-theme')
    else el.dataset.theme = state.settings.theme
    el.dataset.palette = state.settings.palette
    if (state.settings.seasonal) el.dataset.season = seasonOf(); else delete el.dataset.season
    const dark = state.settings.theme === 'dark' || (state.settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#2a2220' : '#fff4ea')
  }, [state.settings.theme, state.settings.palette, state.settings.seasonal])

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const on = (e: Event) => {
      const d = (e as CustomEvent<string | { msg: string; action?: { label: string; run: () => void } }>).detail
      setToastMsg(typeof d === 'string' ? { msg: d } : d)
      clearTimeout(t)
      t = setTimeout(() => setToastMsg(null), 7000)
    }
    window.addEventListener('glow-toast', on)
    return () => window.removeEventListener('glow-toast', on)
  }, [])

  return (
    <Ctx.Provider value={{ state, update }}>
      {toastMsg && (
        <div className="toast" onClick={() => setToastMsg(null)}>
          🔔 {toastMsg.msg}
          {toastMsg.action && <button className="toast-btn" onClick={(e) => { e.stopPropagation(); toastMsg.action!.run(); }}>{toastMsg.action.label}</button>}
        </div>
      )}
      <main className="page">
        {tab === 'today' && <Today />}
        {tab === 'skin' && <Skin />}
        {tab === 'products' && <Products />}
        {tab === 'stats' && <Stats />}
        {tab === 'pet' && <Companion />}
        {tab === 'me' && <Me replace={replace} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
      {!state.profile.onboarded && <Onboarding />}
      {opening && <StreakScreen result={opening} onClose={() => setOpening(null)} />}
    </Ctx.Provider>
  )
}
