import type { Outfit } from './types'

export type Mood = 'sleepy' | 'happy' | 'sparkle'
const NONE: Outfit = { head: 'none', face: 'none', fx: 'none' }

/** Mochi, le petit lapin, avec sa garde-robe. */
export function Mascot({ mood, outfit = NONE, size = 150 }: { mood: Mood; outfit?: Outfit; size?: number }) {
  const eyes =
    mood === 'sleepy' ? (
      <>
        <path d="M66 98 q8 6 16 0" stroke="#5b4636" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M118 98 q8 6 16 0" stroke="#5b4636" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </>
    ) : mood === 'sparkle' ? (
      <>
        <path d="M74 90 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#5b4636" />
        <path d="M126 90 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#5b4636" />
      </>
    ) : (
      <>
        <circle cx="74" cy="100" r="6" fill="#5b4636" />
        <circle cx="126" cy="100" r="6" fill="#5b4636" />
        <circle cx="76" cy="98" r="2" fill="#fff" />
        <circle cx="128" cy="98" r="2" fill="#fff" />
      </>
    )
  const mouth =
    mood === 'sleepy' ? <path d="M92 116 q8 -3 16 0" stroke="#5b4636" strokeWidth="3" fill="none" strokeLinecap="round" />
    : mood === 'sparkle' ? <path d="M90 112 q10 14 20 0z" fill="#e8718d" stroke="#5b4636" strokeWidth="2.5" strokeLinejoin="round" />
    : <path d="M90 113 q10 9 20 0" stroke="#5b4636" strokeWidth="3" fill="none" strokeLinecap="round" />

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={`mascot ${mood}`} role="img" aria-label="La mascotte">
      <ellipse cx="100" cy="186" rx="52" ry="8" fill="#5b4636" opacity=".08" />
      <ellipse cx="68" cy="42" rx="15" ry="36" fill="#fff9f2" stroke="#f1d9c8" strokeWidth="3" />
      <ellipse cx="132" cy="42" rx="15" ry="36" fill="#fff9f2" stroke="#f1d9c8" strokeWidth="3" />
      <ellipse cx="68" cy="46" rx="7" ry="23" fill="#ffc2d1" />
      <ellipse cx="132" cy="46" rx="7" ry="23" fill="#ffc2d1" />
      <ellipse cx="100" cy="122" rx="66" ry="58" fill="#fff9f2" stroke="#f1d9c8" strokeWidth="3" />
      <ellipse cx="58" cy="120" rx="11" ry="7" fill="#ffb3c6" opacity=".75" />
      <ellipse cx="142" cy="120" rx="11" ry="7" fill="#ffb3c6" opacity=".75" />
      {eyes}
      {mouth}
      {outfit.face === 'glasses' && (
        <g fill="rgba(255,255,255,.25)" stroke="#5b4636" strokeWidth="3">
          <circle cx="74" cy="100" r="16" /><circle cx="126" cy="100" r="16" /><path d="M90 98 h20" fill="none" />
        </g>
      )}
      {outfit.face === 'shades' && (
        <g fill="#3d2f27">
          <rect x="54" y="88" width="40" height="22" rx="9" /><rect x="106" y="88" width="40" height="22" rx="9" />
          <rect x="92" y="95" width="16" height="4" />
        </g>
      )}
      {outfit.head === 'bow' && (
        <g>
          <path d="M100 62 l-22 -12 v24z M100 62 l22 -12 v24z" fill="#ff8fab" stroke="#e8718d" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="100" cy="62" r="6" fill="#ffb3c6" stroke="#e8718d" strokeWidth="2" />
        </g>
      )}
      {outfit.head === 'flower' && (
        <g transform="translate(140 72)">
          {[[0, -9], [8.5, -2.8], [5.3, 7.3], [-5.3, 7.3], [-8.5, -2.8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill="#ffb3c6" stroke="#e8718d" strokeWidth="1.5" />)}
          <circle r="5" fill="#ffd166" />
        </g>
      )}
      {outfit.head === 'crown' && (
        <path d="M70 70 l8 -16 10 10 12 -18 12 18 10 -10 8 16z" fill="#ffd166" stroke="#e0a82e" strokeWidth="2.5" strokeLinejoin="round" transform="translate(0 -22)" />
      )}
      {outfit.fx === 'sparkles' && (
        <g fontSize="22"><text x="150" y="60">✨</text><text x="22" y="90">✨</text><text x="156" y="160">✨</text></g>
      )}
      {outfit.fx === 'bubbles' && (
        <g fontSize="22" className="bubbles"><text x="148" y="70">🫧</text><text x="20" y="110">🫧</text><text x="150" y="150">🫧</text></g>
      )}
    </svg>
  )
}
