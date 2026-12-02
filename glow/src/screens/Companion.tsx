import { useEffect, useMemo, useRef, useState } from 'react'
import { useGlow } from '../store'
import { badges, dayStats, levelFloor, levelFor, streak, today, totalXp } from '../game'
import { weeklyQuests } from '../quests'
import { PALETTES } from '../rewards'
import { Scene } from '../Scene'
import { Mascot, type Mood } from '../Mascot'
import { toast } from '../reminders'
import {
  SHOP, addBond, awayDays, bondLevel, daysTogether, eventFor, itemKey, petals, remember, rolled, seasonOf, speech, timeOfDay, unlocked,
  type Doing, type ShopItem, type ShopKind,
} from '../companion'
import type { Outfit, State } from '../types'

type Tab = 'salon' | 'shop' | 'quests' | 'memories'
const SHOP_GROUPS: { kind: ShopKind; title: string }[] = [
  { kind: 'head', title: '🎩 Sur la tête' }, { kind: 'face', title: '👓 Visage' }, { kind: 'body', title: '🧣 Habits' }, { kind: 'hold', title: '🎈 Dans la main' },
  { kind: 'fx', title: '✨ Effets' }, { kind: 'species', title: '🐾 Espèce' }, { kind: 'fur', title: '🎨 Pelage' }, { kind: 'wall', title: '🧱 Murs' },
  { kind: 'rug', title: '🟣 Tapis' }, { kind: 'decor', title: '🪴 Décoration' },
]

export function Companion() {
  const { state, update } = useGlow()
  const [tab, setTab] = useState<Tab>('salon')
  const [doing, setDoing] = useState<Doing>('none')
  const [snack, setSnack] = useState<string>()
  const [line, setLine] = useState<string>()
  const [preview, setPreview] = useState<ShopItem | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const xp = totalXp(state)
  const lvl = levelFor(xp)
  const pet = state.pet
  const name = state.profile.mascotName || 'Mochi'
  const bond = bondLevel(pet.bondXp)
  const bag = petals(state)
  const date = today()
  const stats = dayStats(state, date)
  const st = streak(state)

  const now = new Date()
  const tod = timeOfDay(now)
  const greeting = useMemo(
    () => speech({ mascot: name, user: state.profile.name, tod, season: seasonOf(now), event: eventFor(pet, now), ratio: stats.ratio, due: stats.due, streak: st, bond: bond.level, away: awayDays(state), hour: now.getHours() }, now.getDate() + now.getHours()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [name, tod, stats.ratio, stats.due, st],
  )
  const mood: Mood = doing === 'love' ? 'love' : tod === 'night' && stats.done === 0 ? 'sleep' : stats.complete ? 'sparkle' : stats.ratio > 0 || bond.level >= 4 ? 'happy' : 'sleepy'

  const act = (d: Doing, text: string, ms = 1800, s?: string) => {
    clearTimeout(timer.current)
    setDoing(d); setSnack(s); setLine(text)
    timer.current = setTimeout(() => { setDoing('none'); setSnack(undefined) }, ms)
  }
  useEffect(() => () => clearTimeout(timer.current), [])

  // souvenirs automatiques
  useEffect(() => {
    update((s) => {
      let p = s.pet
      p = remember(p, 'met', `Le jour où on s’est rencontrés 🌱`)
      if (st >= 7) p = remember(p, 'streak7', 'Une semaine de soins sans pause 🔥')
      if (st >= 30) p = remember(p, 'streak30', 'Un mois entier de soins ! 🏅')
      if (lvl >= 5) p = remember(p, 'lvl5', 'Niveau 5 atteint 🌟')
      if (lvl >= 10) p = remember(p, 'lvl10', 'Niveau 10 atteint 👑')
      if (stats.complete) p = remember(p, 'firstperfect', 'Notre première journée parfaite 💖')
      return p === s.pet ? s : { ...s, pet: p }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st, lvl, stats.complete])

  const patch = (fn: (s: State) => State) => update((s) => fn({ ...s, pet: rolled(s.pet) }))

  const pat = () => {
    const first = rolled(pet).petsToday < 5
    patch((s) => ({ ...s, pet: addBond({ ...s.pet, petsToday: s.pet.petsToday + 1 }, first ? 1 : 0) }))
    act('love', first ? `${name} adore les câlins 💗` : `${name} ronronne, mais n’a plus besoin de câlins pour aujourd’hui 😌`, 1400)
  }

  const feed = (it: ShopItem) => {
    if (bag < it.price) return toast('Pas assez de pétales 🌸')
    const bonus = rolled(pet).fedToday < 3
    patch((s) => ({ ...s, pet: addBond({ ...s.pet, spent: s.pet.spent + it.price, fedToday: s.pet.fedToday + 1 }, bonus ? 3 : 0) }))
    act('eat', bonus ? `Miam ! ${it.emoji} Merci, c’est délicieux 💞` : `Je n’ai plus faim, mais merci ${it.emoji}`, 1700, it.emoji)
  }

  const giftReady = pet.lastGift !== date
  const gift = () => {
    const n = 8 + (new Date().getDate() % 8)
    patch((s) => ({ ...s, pet: addBond({ ...s.pet, lastGift: date, bonus: s.pet.bonus + n }, 2) }))
    act('love', `${name} t’offre un petit cadeau : +${n} pétales 🌸`, 1800)
  }

  const equip = (it: ShopItem) => {
    patch((s) => {
      switch (it.kind) {
        case 'head': case 'face': case 'body': case 'hold': case 'fx':
          return { ...s, settings: { ...s.settings, equipped: { ...s.settings.equipped, [it.kind]: it.id } as Outfit } }
        case 'species': return { ...s, pet: { ...s.pet, species: it.id } }
        case 'fur': return { ...s, pet: { ...s.pet, fur: it.id } }
        case 'wall': return { ...s, pet: { ...s.pet, room: { ...s.pet.room, wall: it.id } } }
        case 'rug': return { ...s, pet: { ...s.pet, room: { ...s.pet.room, rug: it.id } } }
        case 'decor': {
          const has = s.pet.room.decor.includes(it.id)
          return { ...s, pet: { ...s.pet, room: { ...s.pet.room, decor: has ? s.pet.room.decor.filter((d) => d !== it.id) : [...s.pet.room.decor, it.id] } } }
        }
        default: return s
      }
    })
  }

  const isOn = (it: ShopItem) => {
    const eq = state.settings.equipped
    switch (it.kind) {
      case 'head': case 'face': case 'body': case 'hold': case 'fx': return eq[it.kind] === it.id
      case 'species': return pet.species === it.id
      case 'fur': return pet.fur === it.id
      case 'wall': return pet.room.wall === it.id
      case 'rug': return pet.room.rug === it.id
      case 'decor': return pet.room.decor.includes(it.id)
      default: return false
    }
  }

  const buy = (it: ShopItem) => {
    if (bag < it.price) return toast(`Il te manque ${it.price - bag} pétales 🌸`)
    patch((s) => ({ ...s, pet: addBond({ ...s.pet, spent: s.pet.spent + it.price, owned: [...s.pet.owned, itemKey(it)] }, 2) }))
    equip(it)
    setPreview(null)
    act('love', `Oh ! ${it.emoji} ${it.name} ! Merci, j’adore 💞`, 2000)
    toast(`${it.name} acheté ${it.emoji}`)
  }

  const claim = (id: string, reward: number) => {
    update((s) => ({ ...s, claimed: { ...s.claimed, [id]: reward } }))
    toast(`Quête réussie ! +${reward} pétales 🎉`)
    navigator.vibrate?.(30)
  }

  const pv = tab === 'shop' ? preview : null
  const shownPet = !pv ? pet
    : pv.kind === 'species' ? { ...pet, species: pv.id }
    : pv.kind === 'fur' ? { ...pet, fur: pv.id }
    : pv.kind === 'wall' ? { ...pet, room: { ...pet.room, wall: pv.id } }
    : pv.kind === 'rug' ? { ...pet, room: { ...pet.room, rug: pv.id } }
    : pv.kind === 'decor' ? { ...pet, room: { ...pet.room, decor: pet.room.decor.includes(pv.id) ? pet.room.decor : [...pet.room.decor, pv.id] } }
    : pet
  const shownOutfit: Outfit = pv && ['head', 'face', 'body', 'hold', 'fx'].includes(pv.kind) ? ({ ...state.settings.equipped, [pv.kind]: pv.id } as Outfit) : state.settings.equipped
  const quests = weeklyQuests(state)
  const bs = badges(state)

  return (
    <>
      <h1 className="title">{name} 🐾</h1>
      <Scene
        pet={shownPet} outfit={shownOutfit} mood={mood} doing={doing} snack={snack} onPet={pat}
        bubble={<><small className="who">{name}</small>{line ?? greeting}</>}
      />
      <div className="statline">
        <span className="petals-chip" aria-label="Pétales">🌸 {bag} pétales</span>
        <span className="muted small">Niv. {lvl} · {daysTogether(pet) + 1} jour{daysTogether(pet) ? 's' : ''} ensemble</span>
      </div>
      <div className="bond">
        <small className="muted">💞 Complicité niv. {bond.level} · <b>{bond.title}</b>{bond.max ? '' : ` (${pet.bondXp - bond.lo}/${bond.hi - bond.lo})`}</small>
        <div className="bar sm" aria-label="Complicité"><i style={{ width: `${bond.ratio * 100}%` }} /></div>
      </div>
      {giftReady && <button className="primary gift" onClick={gift}>🎁 {name} a un cadeau pour toi</button>}

      <div className="subtabs" role="tablist">
        {([['salon', '🏠 Salon'], ['shop', '🛍️ Boutique'], ['quests', '🎯 Quêtes'], ['memories', '📖 Souvenirs']] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'salon' && (
        <section className="card">
          <h2>Un goûter pour {name} ?</h2>
          <p className="muted small">Offrir un goûter renforce votre complicité (3 par jour). Tape aussi sur {name} pour lui faire un câlin.</p>
          <div className="items">
            {SHOP.filter((i) => i.kind === 'snack').map((it) => (
              <button key={it.id} className={`shop-item ${bag < it.price ? 'cant' : ''}`} onClick={() => feed(it)}>
                <span className="e">{it.emoji}</span><small>{it.name}</small><small className="price">🌸 {it.price}</small>
              </button>
            ))}
          </div>
          <h2 style={{ marginTop: 16 }}>Thèmes de l’appli</h2>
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
          <p className="muted small">Niveau {lvl} · prochain palier à {levelFloor(lvl + 1)} XP. Chaque XP gagné te donne aussi un pétale 🌸</p>
        </section>
      )}

      {tab === 'shop' && SHOP_GROUPS.map(({ kind, title }) => (
        <section key={kind} className="card">
          <h2>{title}</h2>
          <div className="items">
            {SHOP.filter((i) => i.kind === kind).map((it) => {
              const open = unlocked(pet, it, lvl)
              const on = isOn(it)
              return (
                <button key={it.id} className={`shop-item ${on ? 'on' : ''} ${preview && itemKey(preview) === itemKey(it) ? 'prev' : ''} ${!open && bag < it.price ? 'cant' : ''}`} onClick={() => { if (open) { equip(it); setPreview(null) } else setPreview(preview && itemKey(preview) === itemKey(it) ? null : it) }} aria-label={`${it.name}${open ? '' : ` — ${it.price} pétales`}`}>
                  <span className="e">{it.emoji}</span>
                  <small>{it.name}</small>
                  {open ? (on ? <span className="tick">✓</span> : null) : <small className="price">{it.free !== undefined && lvl < it.free ? `🔒 Niv. ${it.free}` : `🌸 ${it.price}`}</small>}
                  {it.note && !open && <small>{it.note}</small>}
                </button>
              )
            })}
          </div>
        </section>
      ))}

      {tab === 'quests' && (
        <>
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
                      <small>{q.progress} / {q.target} · +{q.reward} 🌸</small>
                    </span>
                    {q.claimed ? <span className="ok">✓</span> : <button className="ghost sm" disabled={!ok} onClick={() => claim(q.id, q.reward)}>{ok ? 'Réclamer' : '…'}</button>}
                  </li>
                )
              })}
            </ul>
            <p className="muted small">De nouvelles quêtes arrivent chaque lundi.</p>
          </section>
          <section className="card">
            <h2>Badges</h2>
            <div className="badges">
              {bs.map((b) => (
                <div key={b.id} className={`badge ${b.got ? 'got' : ''}`}><span>{b.got ? b.emoji : '🔒'}</span><b>{b.name}</b><small>{b.desc}</small></div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === 'memories' && (
        <section className="card">
          <h2>📖 Nos souvenirs</h2>
          {pet.memories.length === 0 && <p className="muted">Les souvenirs apparaîtront au fil de votre aventure 🌱</p>}
          {pet.memories.map((m) => (
            <div key={m.id} className="mem"><span>💗</span><span>{m.text}<small>{new Date(m.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</small></span></div>
          ))}
          <p className="muted small">Ensemble depuis {daysTogether(pet) + 1} jour{daysTogether(pet) ? 's' : ''}.</p>
        </section>
      )}
      {pv && (
        <aside className="sheet" role="dialog" aria-label="Aperçu">
          {['head', 'face', 'body', 'hold', 'fx', 'species', 'fur'].includes(pv.kind)
            ? <Mascot mood="happy" outfit={shownOutfit} species={shownPet.species} fur={shownPet.fur} size={92} />
            : <span className="sheet-emoji">{pv.emoji}</span>}
          <div className="grow">
            <b>{pv.emoji} {pv.name}</b>
            <small className="muted">Aperçu sur {name}{['wall', 'rug', 'decor'].includes(pv.kind) ? ' (voir la pièce en haut)' : ''}</small>
            {pv.free !== undefined && lvl < pv.free
              ? <small className="muted">🔒 Se débloque au niveau {pv.free}</small>
              : <small className="price">🌸 {pv.price} · tu as {bag}</small>}
          </div>
          <div className="sheet-btns">
            {!(pv.free !== undefined && lvl < pv.free) && <button className="primary sm" disabled={bag < pv.price} onClick={() => buy(pv)}>{bag < pv.price ? `Il manque ${pv.price - bag}` : 'Acheter'}</button>}
            {['wall', 'rug', 'decor'].includes(pv.kind) && <button className="ghost sm" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Voir ↑</button>}
            <button className="ghost sm" onClick={() => setPreview(null)}>Annuler</button>
          </div>
        </aside>
      )}
      {pv && <div style={{ height: 120 }} />}
    </>
  )
}
