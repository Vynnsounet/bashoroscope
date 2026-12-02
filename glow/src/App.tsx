import { useEffect, useState } from 'react'
import { Ctx, useStoreProvider } from './store'
import { Today } from './screens/Today'
import { Skin } from './screens/Skin'
import { Products } from './screens/Products'
import { Companion } from './screens/Companion'
import { Stats } from './screens/Stats'
import { Me } from './screens/Me'
import { Onboarding } from './Onboarding'
import { useReminderScheduler } from './reminders'
import { isNative, syncNativeReminders } from './native'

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
  const [toastMsg, setToastMsg] = useState('')

  useReminderScheduler(state)

  // Rappels natifs (Android) : resynchronisés à chaque modification
  useEffect(() => {
    if (isNative()) syncNativeReminders(state.reminders, state.profile.mascotName || 'Mochi').catch(() => {})
  }, [state.reminders, state.profile.mascotName])

  // Thème clair/sombre + palette
  useEffect(() => {
    const el = document.documentElement
    if (state.settings.theme === 'auto') el.removeAttribute('data-theme')
    else el.dataset.theme = state.settings.theme
    el.dataset.palette = state.settings.palette
    const dark = state.settings.theme === 'dark' || (state.settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#2a2220' : '#fff4ea')
  }, [state.settings.theme, state.settings.palette])

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    const on = (e: Event) => { setToastMsg((e as CustomEvent<string>).detail); clearTimeout(t); t = setTimeout(() => setToastMsg(''), 6000) }
    window.addEventListener('glow-toast', on)
    return () => window.removeEventListener('glow-toast', on)
  }, [])

  return (
    <Ctx.Provider value={{ state, update }}>
      {toastMsg && <div className="toast" onClick={() => setToastMsg('')}>🔔 {toastMsg}</div>}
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
    </Ctx.Provider>
  )
}
