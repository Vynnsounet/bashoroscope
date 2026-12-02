import { useEffect, useRef, useState } from 'react'
import { photoDel, photoGet, photoPut, resizeImage } from '../idb'
import { uid, useGlow } from '../store'
import { today, diffDays } from '../game'
import { ASPECTS, ZONES, ZONE_PROBLEMS, byDate, previousPhoto, verdict } from '../stats'
import type { PhotoMeta } from '../types'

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


/** Visionneuse plein écran : photo en grand + description par zone du visage. */
function Viewer({ id, onClose, onSelect, selected }: { id: string; onClose: () => void; onSelect: (id: string) => void; selected: boolean }) {
  const { state, update } = useGlow()
  const asc = [...state.photos].sort(byDate)
  const i = asc.findIndex((p) => p.id === id)
  const [cur, setCur] = useState(id)
  const [zoom, setZoom] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const idx = asc.findIndex((p) => p.id === cur)
  const photo = asc[idx]
  const patch = (fn: (p: PhotoMeta) => PhotoMeta) => update((s) => ({ ...s, photos: s.photos.map((p) => (p.id === cur ? fn(p) : p)) }))
  const toggle = (zone: string, problem: string) =>
    patch((p) => {
      const zones = { ...(p.zones ?? {}) }
      const list = zones[zone] ?? []
      const next = list.includes(problem) ? list.filter((x) => x !== problem) : [...list, problem]
      if (next.length) zones[zone] = next
      else delete zones[zone]
      return { ...p, zones }
    })
  const go = (d: number) => { const n = asc[idx + d]; if (n) { setCur(n.id); setZoom(false); setOpen(null) } }
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  void i
  if (!photo) return null
  const total = Object.values(photo.zones ?? {}).reduce((a, l) => a + l.length, 0)

  return (
    <div className="viewer" role="dialog" aria-label="Photo en grand">
      <div className="viewer-bar">
        <button className="vbtn" onClick={() => go(-1)} disabled={idx <= 0} aria-label="Photo précédente">‹</button>
        <b>{new Date(photo.date + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b>
        <button className="vbtn" onClick={() => go(1)} disabled={idx >= asc.length - 1} aria-label="Photo suivante">›</button>
        <button className="vbtn close" onClick={onClose} aria-label="Fermer">×</button>
      </div>
      <div className={`viewer-img ${zoom ? 'zoom' : ''}`} onClick={() => setZoom(!zoom)}>
        <PhotoImg id={photo.id} className="vimg" />
      </div>
      <p className="viewer-hint">{zoom ? 'Touche pour revenir' : 'Touche la photo pour zoomer'} · {idx + 1}/{asc.length}</p>
      <div className="viewer-panel">
        <h3>Description {total > 0 && <small>· {total} point{total > 1 ? 's' : ''} noté{total > 1 ? 's' : ''}</small>}</h3>
        <p className="muted small">Choisis une zone du visage, puis coche ce que tu vois.</p>
        {ZONES.map((z) => {
          const list = photo.zones?.[z.id] ?? []
          return (
            <div key={z.id} className="zone">
              <button className="zone-h" aria-expanded={open === z.id} onClick={() => setOpen(open === z.id ? null : z.id)}>
                <span>{z.emoji} {z.label}</span>
                <small>{list.length ? list.join(', ') : 'rien à signaler'}</small>
                <span>{open === z.id ? '▾' : '▸'}</span>
              </button>
              {open === z.id && (
                <div className="zone-b">
                  {ZONE_PROBLEMS.map((pr) => (
                    <label key={pr} className={`chk ${list.includes(pr) ? 'on' : ''}`}>
                      <input type="checkbox" checked={list.includes(pr)} onChange={() => toggle(z.id, pr)} />
                      {pr}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )
        })}
        <label>Note libre
          <textarea rows={2} value={photo.note ?? ''} placeholder="Ex : nouveau produit essayé, règles en approche…" onChange={(e) => patch((p) => ({ ...p, note: e.target.value }))} />
        </label>
        <div className="row">
          <button className={`ghost ${selected && cur === id ? 'on' : ''}`} onClick={() => onSelect(cur)}>⇄ Comparer</button>
          <button className="ghost danger" onClick={() => { if (confirm('Supprimer cette photo ?')) { photoDel(cur); update((s) => ({ ...s, photos: s.photos.filter((x) => x.id !== cur) })); onClose() } }}>🗑 Supprimer</button>
        </div>
      </div>
    </div>
  )
}

export function Photos() {
  const { state, update } = useGlow()
  const input = useRef<HTMLInputElement>(null)
  const [sel, setSel] = useState<string[]>([])
  const [view, setView] = useState<string | null>(null)
  const toggleSel = (id: string) => setSel((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c.slice(-1), id]))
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
          <p className="muted small">Par défaut, la dernière photo est comparée à la précédente. Touche une photo pour la voir en grand et la décrire ; le bouton ⇄ en sélectionne deux à comparer.</p>
          <div className="grid">
            {sorted.map((p) => (
              <div key={p.id} className={`gcell ${sel.includes(p.id) ? 'sel' : ''}`} onClick={() => setView(p.id)} role="button" aria-label={`Voir la photo du ${p.date}`}>
                <PhotoImg id={p.id} className="gimg" />
                <small>{new Date(p.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}{(p.zones && Object.keys(p.zones).length) || p.note ? ' 🏷️' : ''}</small>
                <button className={`cmpbtn ${sel.includes(p.id) ? 'on' : ''}`} aria-label="Sélectionner pour comparer" aria-pressed={sel.includes(p.id)} onClick={(e) => { e.stopPropagation(); toggleSel(p.id) }}>⇄</button>
              </div>
            ))}
          </div>
        </section>
      ) : <p className="center muted">Ta première photo sera ton point de départ 🌱</p>}
      {view && <Viewer id={view} onClose={() => setView(null)} onSelect={(id) => { toggleSel(id); setView(null) }} selected={false} />}
    </>
  )
}
