import { useEffect, useRef, useState } from 'react'
import { photoDel, photoGet, photoPut, resizeImage } from '../idb'
import { uid, useGlow } from '../store'
import { today, diffDays } from '../game'
import { ASPECTS, byDate, previousPhoto, verdict } from '../stats'

export function PhotoImg({ id, className }: { id: string; className?: string }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => { let on = true; photoGet(id).then((v) => on && setSrc(v)); return () => { on = false } }, [id])
  return src ? <img className={className} src={src} alt="" /> : <div className={`${className ?? ''} ph`}>…</div>
}

function Compare({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50)
  const [side, setSide] = useState(false)
  if (side)
    return (
      <>
        <div className="side"><div><PhotoImg id={before} className="gimg big" /><small>Avant</small></div><div><PhotoImg id={after} className="gimg big" /><small>Après</small></div></div>
        <button className="ghost sm" onClick={() => setSide(false)}>↔️ Curseur</button>
      </>
    )
  return (
    <>
    <div className="compare">
      <PhotoImg id={after} className="cmp-img" />
      <div className="cmp-top" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}><PhotoImg id={before} className="cmp-img" /></div>
      <div className="cmp-line" style={{ left: `${pos}%` }} />
      <span className="cmp-tag l">Avant</span><span className="cmp-tag r">Après</span>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Comparer avant / après" />
    </div>
    <button className="ghost sm" onClick={() => setSide(true)}>🖼️ Côte à côte</button>
    </>
  )
}

export function Photos() {
  const { state, update } = useGlow()
  const input = useRef<HTMLInputElement>(null)
  const [sel, setSel] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const sorted = [...state.photos].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

  const add = async (f?: File) => {
    if (!f) return
    setBusy(true)
    try {
      const id = uid() + uid()
      await photoPut(id, await resizeImage(f))
      update((s) => ({ ...s, photos: [...s.photos, { id, date: today() }] }))
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  const asc = [...state.photos].sort(byDate)
  const manual = sel.length === 2
  const pair = manual ? sel.map((id) => state.photos.find((p) => p.id === id)!).sort(byDate) : asc.length >= 2 ? asc.slice(-2) : null
  const consecutive = !!pair && previousPhoto(state.photos, pair[1].id)?.id === pair[0].id
  const after = pair?.[1]
  const setChange = (aspect: string, v: 1 | -1) =>
    update((s) => ({
      ...s,
      photos: s.photos.map((p) => {
        if (p.id !== after!.id) return p
        const changes = { ...(p.changes ?? {}) }
        if (changes[aspect] === v) delete changes[aspect]
        else changes[aspect] = v
        return { ...p, changes, checked: true }
      }),
    }))
  const noChange = () => update((s) => ({ ...s, photos: s.photos.map((p) => (p.id === after!.id ? { ...p, changes: {}, checked: true } : p)) }))
  const favorite = state.profile.concerns
  const aspects = [...ASPECTS].sort((a, b) => Number(favorite.includes(b.id)) - Number(favorite.includes(a.id)))

  return (
    <>
      <section className="card">
        <h2>Photo de suivi 📸</h2>
        <p className="muted small">Une photo par semaine, toujours à la même lumière. Elles restent uniquement sur ton appareil. +20 XP la première de la semaine.</p>
        <input ref={input} type="file" accept="image/*" capture="user" hidden onChange={(e) => add(e.target.files?.[0])} />
        <button className="primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Enregistrement…' : 'Prendre ou choisir une photo'}</button>
      </section>

      {pair && after && (
        <section className="card">
          <h2>{manual ? 'Avant / après' : 'Comparatif avec la photo précédente'}</h2>
          <Compare before={pair[0].id} after={after.id} />
          <p className="muted small center">{pair[0].date} → {after.date} · {diffDays(after.date, pair[0].date)} jour{diffDays(after.date, pair[0].date) > 1 ? 's' : ''} d’écart</p>
          {consecutive ? (
            <div className="changes">
              <h3>Qu’est-ce qui a changé ?</h3>
              <p className="muted small">Coche ce que tu remarques par rapport à la photo d’avant. Ça alimente tes statistiques.</p>
              {aspects.map((a) => {
                const v = after.changes?.[a.id]
                return (
                  <div key={a.id} className="chg-row">
                    <span className="chg-name">{a.emoji} {a.label}</span>
                    <button className={`chg better ${v === 1 ? 'on' : ''}`} aria-pressed={v === 1} onClick={() => setChange(a.id, 1)}>👍 {a.better}</button>
                    <button className={`chg worse ${v === -1 ? 'on' : ''}`} aria-pressed={v === -1} onClick={() => setChange(a.id, -1)}>👎 {a.worse}</button>
                  </div>
                )
              })}
              <button className={`ghost sm ${after.checked && !Object.keys(after.changes ?? {}).length ? 'on' : ''}`} onClick={noChange}>😌 Rien de particulier</button>
              {verdict(after) && <p className="center muted">{verdict(after) === 'better' ? '🌱 Globalement, ça va dans le bon sens !' : verdict(after) === 'worse' ? '🤍 Ça fluctue, c’est normal : ta peau a ses hauts et ses bas.' : '☁️ Plutôt stable.'}</p>}
            </div>
          ) : <p className="muted small center">Pour noter les changements, compare deux photos qui se suivent.</p>}
        </section>
      )}

      {sorted.length > 0 ? (
        <section className="card">
          <h2>Mes photos</h2>
          <p className="muted small">Par défaut, la dernière photo est comparée à la précédente. Touche deux photos pour en comparer d’autres.</p>
          <div className="grid">
            {sorted.map((p) => (
              <div key={p.id} className={`gcell ${sel.includes(p.id) ? 'sel' : ''}`} onClick={() => setSel((c) => (c.includes(p.id) ? c.filter((x) => x !== p.id) : [...c.slice(-1), p.id]))}>
                <PhotoImg id={p.id} className="gimg" />
                <small>{new Date(p.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</small>
                <button className="x del" aria-label="Supprimer la photo" onClick={(e) => { e.stopPropagation(); if (confirm('Supprimer cette photo ?')) { photoDel(p.id); setSel((c) => c.filter((x) => x !== p.id)); update((s) => ({ ...s, photos: s.photos.filter((x) => x.id !== p.id) })) } }}>×</button>
              </div>
            ))}
          </div>
        </section>
      ) : <p className="center muted">Ta première photo sera ton point de départ 🌱</p>}
    </>
  )
}
