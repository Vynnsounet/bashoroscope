import { useEffect, useRef, useState } from 'react'

declare global {
  interface Window { BarcodeDetector?: new (o?: { formats: string[] }) => { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> } }
}

/** Ouvre la caméra et appelle onCode dès qu'un code-barres est lu. */
export function Scanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    let stop = false
    let stream: MediaStream | undefined
    let controls: { stop(): void } | undefined

    const found = (c: string) => { if (!stop) { stop = true; navigator.vibrate?.(30); onCode(c) } }

    ;(async () => {
      try {
        if (window.BarcodeDetector) {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
          const v = video.current!
          v.srcObject = stream
          await v.play()
          const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128'] })
          const tick = async () => {
            if (stop) return
            try { const r = await det.detect(v); if (r[0]) return found(r[0].rawValue) } catch { /* frame suivante */ }
            setTimeout(tick, 200)
          }
          tick()
        } else {
          const { BrowserMultiFormatReader } = await import('@zxing/browser')
          const reader = new BrowserMultiFormatReader()
          controls = await reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current!, (res) => {
            if (res) found(res.getText())
          })
        }
      } catch {
        setErr('Impossible d’accéder à la caméra. Tu peux saisir le code à la main.')
      }
    })()

    return () => {
      stop = true
      stream?.getTracks().forEach((t) => t.stop())
      controls?.stop()
    }
  }, [onCode])

  return (
    <div className="scanner">
      <video ref={video} muted playsInline />
      <div className="frame" />
      {err && <p className="scan-err">{err}</p>}
      <button className="primary" onClick={onClose}>Fermer</button>
    </div>
  )
}
