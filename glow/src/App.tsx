import { useState } from 'react'
import { Ctx, useStoreProvider } from './store'
import { Today } from './screens/Today'
import { Skin } from './screens/Skin'
import { Products } from './screens/Products'
import { Me } from './screens/Me'

const TABS = [
  { id: 'today', label: 'Aujourd’hui', icon: '🌷' },
  { id: 'skin', label: 'Ma peau', icon: '🫧' },
  { id: 'products', label: 'Produits', icon: '🧴' },
  { id: 'me', label: 'Moi', icon: '🏆' },
] as const

export function App() {
  const store = useStoreProvider()
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('today')
  return (
    <Ctx.Provider value={store}>
      <main className="page">
        {tab === 'today' && <Today />}
        {tab === 'skin' && <Skin />}
        {tab === 'products' && <Products />}
        {tab === 'me' && <Me />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </Ctx.Provider>
  )
}
