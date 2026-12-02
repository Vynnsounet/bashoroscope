import { useEffect, useRef, useState } from 'react'
import { photoDel, photoGet, photoPut, resizeImage } from '../idb'
import { uid, useGlow } from '../store'
import { today } from '../game'

export function PhotoImg({ id, className }: { id: string; className?: string }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => { let on = true; photoGet(id).then((v) => on && setSrc(v)); return () => { on = false } }, [id])
  return src ? <img className={className} src={src} alt="" /> : <div className={`${className ?? ''} ph`}>…</div>
}

function Compare({ before, after }: { before: string; after: string }) {
  const [pos, setPos] = useState(50)
  return (
    <div className="compare">
      <PhotoImg id={after} className="cmp-img" />
      <div className="cmp-top" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}><PhotoImg id={before} className="cmp-img" /></div>
      <div className="cmp-line" style={{ left: `${pos}%` }} />
      <span className="cmp-tag l">Avant</span><span className="cmp-tag r">Après</span>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Comparer avant / après" />
    </div>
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

  const pair = sel.length === 2 ? sel.map((id) => state.photos.find((p) => p.id === id)!).sort((a, b) => (a.date < b.date ? -1 : 1)) : null

  return (
    <>
      <section className="card">
        <h2>Photo de suivi 📸</h2>
        <p className="muted small">Une photo par semaine, toujours à la même lumière. Elles restent uniquement sur ton appareil. +20 XP la première de la semaine.</p>
        <input ref={input} type="file" accept="image/*" capture="user" hidden onChange={(e) => add(e.target.files?.[0])} />
        <button className="primary" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Enregistrement…' : 'Prendre ou choisir une photo'}</button>
      </section>

      {pair && (
        <section className="card">
          <h2>Avant / après</h2>
          <Compare before={pair[0].id} after={pair[1].id} />
          <p className="muted small center">{pair[0].date} → {pair[1].date}</p>
        </section>
      )}

      {sorted.length > 0 ? (
        <section className="card">
          <h2>Mes photos</h2>
          <p className="muted small">Touche deux photos pour les comparer.</p>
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
