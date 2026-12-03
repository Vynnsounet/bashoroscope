import { useMemo, useState, type ReactNode } from 'react'
import { Mascot, type Mood } from './Mascot'
import { EVENT_DECOR, SEASON_PARTICLE, eventFor, monthDecor, seasonOf, shopItem, timeOfDay, type Doing } from './companion'
import type { Pet, Outfit } from './types'

const SKY: Record<string, string> = {
  dawn: 'linear-gradient(#ffd0b8, #ffe9c9)',
  day: 'linear-gradient(#a9dcff, #e6f6ff)',
  dusk: 'linear-gradient(#7d6bb8, #ffb38a)',
  night: 'linear-gradient(#1d2450, #3b3f7a)',
}
const WALLS: Record<string, string> = { cream: '#fde9d7', pink: '#fbd6df', sky: '#d6ebfb', sage: '#d6ecd9', lavender: '#e4dcff', dusk: '#7a6aa8' }

/** Particules déterministes (pas de hasard au rendu) */
const SPOTS = Array.from({ length: 9 }, (_, i) => ({ left: (i * 11 + 6) % 96, delay: (i * 0.9) % 6, dur: 7 + (i % 4) * 1.6 }))

export function Scene({ pet, outfit, mood, doing = 'none', snack, bubble, compact, onPet, children }: {
  pet: Pet; outfit: Outfit; mood: Mood; doing?: Doing; snack?: string; bubble?: ReactNode; compact?: boolean; onPet?: () => void; children?: ReactNode
}) {
  const now = new Date()
  const tod = timeOfDay(now)
  const season = seasonOf(now)
  const ev = eventFor(pet, now)
  const deco = monthDecor(now)
  const [hearts, setHearts] = useState<number[]>([])
  const [tapped, setTapped] = useState(0)
  const particles = useMemo(() => SEASON_PARTICLE[season], [season])
  const wall = WALLS[pet.room.wall] ?? WALLS.cream
  const night = tod === 'night'

  const tap = () => {
    onPet?.()
    setTapped((t) => t + 1)
    setTimeout(() => setTapped((t) => (t > 0 ? 0 : t)), 520)
    const k = Date.now()
    setHearts((h) => [...h.slice(-4), k])
    setTimeout(() => setHearts((h) => h.filter((x) => x !== k)), 1200)
    navigator.vibrate?.(10)
  }

  return (
    <div className={`scene ${compact ? 'compact' : ''} tod-${tod} season-${season}`} style={{ background: wall }} data-tod={tod} data-season={season} data-event={ev ?? ''}>
      <div className="window" style={{ background: SKY[tod] }}>
        {tod === 'night' ? <><span className="orb moon">🌙</span><span className="star s1">✦</span><span className="star s2">✦</span><span className="star s3">✧</span></>
          : tod === 'dusk' ? <span className="orb sunset">🌅</span>
          : <span className="orb sun">{tod === 'dawn' ? '🌤️' : '☀️'}</span>}
        {tod !== 'night' && <span className="cloud">☁️</span>}
      </div>
      {pet.room.decor.includes('frame') && <span className="d frame">🖼️</span>}
      {pet.room.decor.includes('telescope') && <span className="d telescope">🔭</span>}
      {(ev || deco) && (
        <div className="garland" aria-hidden>{(ev ? EVENT_DECOR[ev].emoji : [deco!]).concat(ev ? [] : [deco!, deco!]).slice(0, 5).map((e, i) => <span key={i} style={{ animationDelay: `${i * 0.4}s` }}>{e}</span>)}</div>
      )}
      <div className={`floor rug-${pet.room.rug}`} />
      {pet.room.rug !== 'none' && <div className={`rug ${pet.room.rug}`} />}
      {pet.room.decor.includes('plant') && <span className="d plant">🪴</span>}
      {pet.room.decor.includes('lamp') && <span className={`d lamp ${night ? 'lit' : ''}`}>🛋️</span>}
      {pet.room.decor.includes('books') && <span className="d books">📚</span>}
      {pet.room.decor.includes('bed') && <span className="d bed">🛏️</span>}
      {pet.room.decor.includes('aquarium') && <span className="d aquarium">🐠</span>}
      <button type="button" className={`pet-hit ${tapped ? 'tapped' : ''}`} onClick={tap} aria-label="Faire un câlin">
        <Mascot mood={mood} outfit={outfit} species={pet.species} fur={pet.fur} doing={doing} snack={snack} size={compact ? 140 : 210} />
      </button>
      {hearts.map((k) => <span key={k} className="float-heart" style={{ left: `${40 + (k % 20)}%` }}>💗</span>)}
      <div className="particles" aria-hidden>
        {SPOTS.map((p, i) => <span key={i} style={{ left: `${p.left}%`, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }}>{particles[i % particles.length]}</span>)}
      </div>
      {season === 'summer' && night && <div className="fireflies" aria-hidden><span>✨</span><span>✨</span><span>✨</span></div>}
      {night && <div className="night-veil" />}
      {bubble && <div className="scene-bubble">{bubble}</div>}
      {children}
    </div>
  )
}

export { shopItem }
