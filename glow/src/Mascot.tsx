export type Mood = 'sleepy' | 'happy' | 'sparkle'

/** Mochi, le petit lapin. Il s'équipe en montant de niveau. */
export function Mascot({ mood, level, size = 150 }: { mood: Mood; level: number; size?: number }) {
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
    <svg viewBox="0 0 200 200" width={size} height={size} className={`mascot ${mood}`} role="img" aria-label="Mochi la mascotte">
      <ellipse cx="100" cy="186" rx="52" ry="8" fill="#5b4636" opacity=".08" />
      <g className="ears">
        <ellipse cx="68" cy="42" rx="15" ry="36" fill="#fff9f2" stroke="#f1d9c8" strokeWidth="3" />
        <ellipse cx="132" cy="42" rx="15" ry="36" fill="#fff9f2" stroke="#f1d9c8" strokeWidth="3" />
        <ellipse cx="68" cy="46" rx="7" ry="23" fill="#ffc2d1" />
        <ellipse cx="132" cy="46" rx="7" ry="23" fill="#ffc2d1" />
      </g>
      <ellipse cx="100" cy="122" rx="66" ry="58" fill="#fff9f2" stroke="#f1d9c8" strokeWidth="3" />
      <ellipse cx="58" cy="120" rx="11" ry="7" fill="#ffb3c6" opacity=".75" />
      <ellipse cx="142" cy="120" rx="11" ry="7" fill="#ffb3c6" opacity=".75" />
      {eyes}
      {mouth}
      {level >= 3 && (
        <g>
          <path d="M100 62 l-22 -12 v24z M100 62 l22 -12 v24z" fill="#ff8fab" stroke="#e8718d" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="100" cy="62" r="6" fill="#ffb3c6" stroke="#e8718d" strokeWidth="2" />
        </g>
      )}
      {level >= 6 && (
        <path d="M70 70 l8 -16 10 10 12 -18 12 18 10 -10 8 16z" fill="#ffd166" stroke="#e0a82e" strokeWidth="2.5" strokeLinejoin="round" transform="translate(0 -22)" />
      )}
      {level >= 9 && <text x="150" y="60" fontSize="26">✨</text>}
    </svg>
  )
}
