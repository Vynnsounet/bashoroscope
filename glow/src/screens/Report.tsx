import { useEffect, useMemo, useState } from 'react'
import { useGlow } from '../store'
import { photoGet } from '../idb'
import { isNative } from '../native'
import { saveFile } from '../backup'
import { buildReport, periods, wrapHtml } from '../report'
import { byDate } from '../stats'
import { Share } from '@capacitor/share'

/** Rapport partageable (par exemple pour un·e dermato) : aperçu, HTML autonome, texte, impression. */
export function Report({ onClose }: { onClose: () => void }) {
  const { state } = useGlow()
  const pers = useMemo(() => periods(), [])
  const [pid, setPid] = useState(pers[0].id)
  const per = pers.find((p) => p.id === pid)!
  const [shots, setShots] = useState<{ first?: { date: string; src: string }; last?: { date: string; src: string } }>({})

  useEffect(() => {
    let on = true
    const list = state.photos.filter((p) => p.date >= per.from && p.date <= per.to).sort(byDate)
    ;(async () => {
      const get = async (p?: { id: string; date: string }) => { const v = p && (await photoGet(p.id)); return p && v ? { date: p.date, src: v } : undefined }
      const r = { first: await get(list[0]), last: await get(list[list.length - 1]) }
      if (on) setShots(r)
    })()
    return () => { on = false }
  }, [state.photos, per.from, per.to])

  const built = useMemo(() => buildReport(state, per, shots), [state, per, shots]) as ReturnType<typeof buildReport> & { css: string }

  const shareHtml = () => saveFile(`glow-rapport-${per.id}.html`, wrapHtml(built, `Rapport Glow — ${per.label}`), 'text/html').catch(() => alert('Impossible de créer le fichier.'))
  const shareText = async () => {
    try {
      if (isNative()) await Share.share({ title: 'Rapport Glow', text: built.text })
      else if (navigator.share) await navigator.share({ title: 'Rapport Glow', text: built.text })
      else { await navigator.clipboard.writeText(built.text); alert('Résumé copié dans le presse-papiers.') }
    } catch { /* annulé */ }
  }

  return (
    <div className="viewer reportview" role="dialog" aria-label="Rapport">
      <div className="viewer-bar">
        <b>📄 Rapport</b>
        <button className="vbtn close" onClick={onClose} aria-label="Fermer">×</button>
      </div>
      <div className="seg" style={{ margin: '8px 12px' }}>
        {pers.map((p) => <button key={p.id} className={p.id === pid ? 'on' : ''} onClick={() => setPid(p.id)}>{p.label}</button>)}
      </div>
      <style>{built.css}</style>
      <div className="rep" dangerouslySetInnerHTML={{ __html: built.html }} />
      <div className="row repbtns">
        <button className="primary" onClick={shareHtml}>📤 {isNative() ? 'Envoyer le rapport' : 'Télécharger le rapport'}</button>
        <button className="ghost" onClick={shareText}>💬 Partager le résumé</button>
        {!isNative() && <button className="ghost" onClick={() => window.print()}>🖨️ Imprimer / PDF</button>}
      </div>
    </div>
  )
}
