import { useEffect, useMemo, useState } from 'react'

const COLORS = ['#ff8fab', '#ffd166', '#9ad9b0', '#a98bf0', '#5fb0ee', '#ffb38a']

/** Pluie de confettis (CSS pur) à chaque changement de `burst` > 0. Désactivée si l'utilisateur réduit les animations. */
export function Confetti({ burst }: { burst: number }) {
  const [on, setOn] = useState(0)
  useEffect(() => {
    if (!burst || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setOn(burst)
    const t = setTimeout(() => setOn(0), 2600)
    return () => clearTimeout(t)
  }, [burst])
  const bits = useMemo(
    () => Array.from({ length: 34 }, (_, i) => ({ left: (i * 29) % 100, delay: (i % 9) * 0.07, dur: 1.6 + (i % 5) * 0.25, color: COLORS[i % COLORS.length], rot: (i * 47) % 360, w: 6 + (i % 3) * 2 })),
    [],
  )
  if (!on) return null
  return (
    <div className="confetti" aria-hidden key={on}>
      {bits.map((b, i) => <i key={i} style={{ left: `${b.left}%`, background: b.color, width: b.w, height: b.w * 1.6, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, ['--rot' as string]: `${b.rot}deg` }} />)}
    </div>
  )
}
