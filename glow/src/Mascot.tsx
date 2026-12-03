import type { Outfit } from './types'
import type { Doing } from './companion'

export type Mood = 'sleepy' | 'happy' | 'sparkle' | 'love' | 'sleep'
const NONE: Outfit = { head: 'none', face: 'none', body: 'none', hold: 'none', fx: 'none' }

interface Fur { main: string; light: string; inner: string; edge: string }
export const FURS: Record<string, Fur> = {
  cream: { main: '#fff6ec', light: '#fffdf9', inner: '#ffc2d1', edge: '#f1d9c8' },
  pink: { main: '#ffd3df', light: '#ffeaf0', inner: '#ff9fbb', edge: '#f2b3c6' },
  gray: { main: '#dcdfe8', light: '#f1f2f7', inner: '#f5b8c8', edge: '#bfc3d1' },
  caramel: { main: '#f0c79a', light: '#fbe6cc', inner: '#f7a9a0', edge: '#d9a672' },
  lilac: { main: '#dccdf8', light: '#f0e9fd', inner: '#f4b6d6', edge: '#bfa8ec' },
  mint: { main: '#c9eedb', light: '#e8f9f0', inner: '#ffc2d1', edge: '#9bd3b6' },
  night: { main: '#6c6a8f', light: '#8b89ad', inner: '#d89bc0', edge: '#4f4d70' },
}
const INK = '#5b4636'

function Ears({ species, f }: { species: string; f: Fur }) {
  if (species === 'cat' || species === 'fox') {
    const tip = species === 'fox' ? '#5b4636' : f.main
    return (
      <>
        <path d="M58 70 L66 24 L100 56z" fill={f.main} stroke={f.edge} strokeWidth="3" strokeLinejoin="round" />
        <path d="M162 70 L154 24 L120 56z" fill={f.main} stroke={f.edge} strokeWidth="3" strokeLinejoin="round" />
        <path d="M66 58 L69 38 L87 54z" fill={f.inner} />
        <path d="M154 58 L151 38 L133 54z" fill={f.inner} />
        {species === 'fox' && <><path d="M66 24 l-4 18 l12 -6z M154 24 l4 18 l-12 -6z" fill={tip} /></>}
      </>
    )
  }
  if (species === 'bear') {
    return (
      <>
        <circle cx="66" cy="62" r="22" fill={f.main} stroke={f.edge} strokeWidth="3" />
        <circle cx="154" cy="62" r="22" fill={f.main} stroke={f.edge} strokeWidth="3" />
        <circle cx="66" cy="64" r="11" fill={f.inner} />
        <circle cx="154" cy="64" r="11" fill={f.inner} />
      </>
    )
  }
  return (
    <g className="ears">
      <ellipse cx="80" cy="42" rx="15" ry="38" fill={f.main} stroke={f.edge} strokeWidth="3" transform="rotate(-6 80 42)" />
      <ellipse cx="140" cy="42" rx="15" ry="38" fill={f.main} stroke={f.edge} strokeWidth="3" transform="rotate(6 140 42)" />
      <ellipse cx="80" cy="46" rx="7" ry="24" fill={f.inner} transform="rotate(-6 80 46)" />
      <ellipse cx="140" cy="46" rx="7" ry="24" fill={f.inner} transform="rotate(6 140 46)" />
    </g>
  )
}

function Tail({ species, f }: { species: string; f: Fur }) {
  if (species === 'cat') return <path className="tail" d="M158 178 q40 -4 34 -46 q-2 -12 -12 -8" fill="none" stroke={f.main} strokeWidth="14" strokeLinecap="round" />
  if (species === 'fox') return <g className="tail"><ellipse cx="176" cy="164" rx="20" ry="32" fill="#f4a460" stroke="#d9833a" strokeWidth="3" transform="rotate(25 176 164)" /><ellipse cx="190" cy="186" rx="10" ry="12" fill="#fffdf9" /></g>
  if (species === 'bear') return <circle cx="164" cy="184" r="10" fill={f.main} stroke={f.edge} strokeWidth="3" />
  return <circle cx="164" cy="186" r="13" fill={f.light} stroke={f.edge} strokeWidth="3" />
}

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'sleep' || mood === 'sleepy')
    return (
      <>
        <path d="M78 106 q8 6 16 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M126 106 q8 6 16 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </>
    )
  if (mood === 'sparkle')
    return (
      <>
        <path d="M86 96 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill={INK} />
        <path d="M134 96 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill={INK} />
      </>
    )
  if (mood === 'love')
    return (
      <>
        <path d="M86 112 c-12 -9 -10 -20 -1 -20 q4 0 1 5 q3 -5 7 -5 c9 0 9 11 -7 20z" fill="#e8718d" />
        <path d="M134 112 c-12 -9 -10 -20 -1 -20 q4 0 1 5 q3 -5 7 -5 c9 0 9 11 -7 20z" fill="#e8718d" />
      </>
    )
  return (
    <g className="eyes">
      <circle cx="86" cy="106" r="7" fill={INK} /><circle cx="134" cy="106" r="7" fill={INK} />
      <circle cx="88.5" cy="103.5" r="2.4" fill="#fff" /><circle cx="136.5" cy="103.5" r="2.4" fill="#fff" />
    </g>
  )
}

function Mouth({ mood, doing }: { mood: Mood; doing: Doing }) {
  if (doing === 'eat') return <ellipse className="chomp" cx="110" cy="124" rx="7" ry="6" fill="#e8718d" stroke={INK} strokeWidth="2.5" />
  if (mood === 'sleep' || mood === 'sleepy') return <path d="M102 122 q8 4 16 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
  if (mood === 'sparkle' || mood === 'love') return <path d="M99 120 q11 15 22 0z" fill="#e8718d" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
  return <path d="M100 121 q10 9 20 0" stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round" />
}

const DOING_EMOJI: Record<Doing, string> = { none: '', brush: '🪥', shower: '🚿', cream: '🧴', hair: '🪮', sun: '☀️', eat: '', love: '' }

/** Le compagnon, en pied, avec espèce, pelage, vêtements et activité en cours. */
export function Mascot({ mood, outfit, size = 170, species = 'bunny', fur = 'cream', doing = 'none', snack }: {
  mood: Mood; outfit?: Outfit; size?: number; species?: string; fur?: string; doing?: Doing; snack?: string
}) {
  const o = { ...NONE, ...outfit }
  const f = FURS[fur] ?? FURS.cream
  const shown: Mood = doing === 'eat' || doing === 'love' ? (doing === 'love' ? 'love' : 'happy') : mood
  const kitty = species === 'cat' || species === 'fox'
  const FACE_ITEM: Partial<Record<Doing, string>> = { brush: '🪥', hair: '🪮', cream: '🧴', sun: '🧴' }
  const item = doing === 'eat' ? snack : FACE_ITEM[doing]
  const toFace = !!item

  return (
    <svg viewBox="0 0 220 220" width={size} height={size} className={`mascot ${mood} ${doing !== 'none' ? 'doing-' + doing : ''}`} role="img" aria-label="Le compagnon">
      <ellipse className="shadow" cx="110" cy="208" rx="62" ry="8" fill={INK} opacity=".1" />
      <g className="rig">
      {o.body === 'cape' && <path d="M74 136 q-48 28 -40 72 h152 q8 -44 -40 -72z" fill="#e8718d" stroke="#c9526f" strokeWidth="3" strokeLinejoin="round" />}
      <Tail species={species} f={f} />
      <Ears species={species} f={f} />
      {/* corps */}
      <ellipse cx="110" cy="166" rx="50" ry="40" fill={f.main} stroke={f.edge} strokeWidth="3" />
      <ellipse cx="110" cy="172" rx="30" ry="28" fill={f.light} opacity=".9" />
      <ellipse cx="86" cy="204" rx="19" ry="9" fill={f.main} stroke={f.edge} strokeWidth="3" />
      <ellipse cx="134" cy="204" rx="19" ry="9" fill={f.main} stroke={f.edge} strokeWidth="3" />
      {/* vêtements du corps */}
      {o.body === 'sweater' && <path d="M62 160 q0 -28 48 -28 q48 0 48 28 v18 q0 24 -48 24 q-48 0 -48 -24z" fill="#f7a9a0" stroke="#e48a82" strokeWidth="3" />}
      {o.body === 'robe' && <><path d="M62 160 q0 -28 48 -28 q48 0 48 28 v22 q0 20 -48 20 q-48 0 -48 -20z" fill="#fff" stroke="#d9e2ee" strokeWidth="3" /><path d="M62 178 q48 12 96 0" stroke="#9bb8d9" strokeWidth="5" fill="none" /></>}
      {/* bras : positionnés par un groupe, animés par le groupe intérieur (jamais les deux sur le même élément) */}
      {(() => {
        const sleeve = o.body === 'sweater' ? { fill: '#f7a9a0', stroke: '#e48a82' } : o.body === 'robe' ? { fill: '#fff', stroke: '#d9e2ee' } : { fill: f.main, stroke: f.edge }
        const cheer = mood === 'sparkle' || mood === 'love' || doing === 'love' || doing === 'shower'
        const arm = (side: 'l' | 'r') => {
          const k = side === 'l' ? -1 : 1
          if (side === 'r' && toFace) return null
          const mode = cheer ? 'cheer' : 'idle'
          return (
            <g transform={`translate(${110 + k * 52} 152)`}>
              <g className={`arm ${side} ${mode}`} style={{ ['--r' as string]: `${k * -14}deg`, ['--up' as string]: `${k * -150}deg` }}>
                <path d="M0 0 c13 0 15 16 14 28 c-1 14 -27 14 -28 0 c-1 -12 1 -28 14 -28z" fill={sleeve.fill} stroke={sleeve.stroke} strokeWidth="3" strokeLinejoin="round" />
                {sleeve.fill !== f.main && <ellipse cx="0" cy="35" rx="9" ry="6" fill={f.main} stroke={f.edge} strokeWidth="2.5" />}
                <path d="M-4 33 v3 M4 33 v3" stroke={f.inner} strokeWidth="2" strokeLinecap="round" opacity=".7" />
              </g>
            </g>
          )
        }
        return <>{arm('l')}{arm('r')}</>
      })()}
      {/* tête */}
      <ellipse cx="110" cy="106" rx="64" ry="54" fill={f.main} stroke={f.edge} strokeWidth="3" />
      {kitty && <ellipse cx="110" cy="122" rx="30" ry="22" fill={f.light} opacity=".8" />}
      <ellipse cx="66" cy="122" rx="12" ry="7.5" fill="#ffb3c6" opacity=".75" />
      <ellipse cx="154" cy="122" rx="12" ry="7.5" fill="#ffb3c6" opacity=".75" />
      <Eyes mood={shown} />
      <path d="M105 113 q5 5 10 0 q-5 -3 -10 0z" fill={species === 'bear' ? '#5b4636' : '#e8718d'} />
      <Mouth mood={shown} doing={doing} />
      {kitty && <g stroke={INK} strokeWidth="2" strokeLinecap="round" opacity=".55"><path d="M60 114 h-20 M60 120 l-18 6 M160 114 h20 M160 120 l18 6" /></g>}
      {mood === 'sleep' && <g fontSize="22" fill={INK} className="zzz"><text x="150" y="64">z</text><text x="166" y="46" fontSize="28">Z</text></g>}
      {/* visage */}
      {o.face === 'glasses' && <g fill="rgba(255,255,255,.25)" stroke={INK} strokeWidth="3"><circle cx="86" cy="106" r="17" /><circle cx="134" cy="106" r="17" /><path d="M103 104 h14" fill="none" /></g>}
      {o.face === 'shades' && <g fill="#3d2f27"><rect x="64" y="93" width="42" height="23" rx="9" /><rect x="114" y="93" width="42" height="23" rx="9" /><rect x="104" y="100" width="16" height="4" /></g>}
      {o.face === 'hearts' && <g fill="#ff6b8e"><path d="M60 122 c-7 -5 -6 -11 -1 -11 q2 0 1 3 q2 -3 4 -3 c5 0 5 6 -4 11z" /><path d="M160 122 c-7 -5 -6 -11 -1 -11 q2 0 1 3 q2 -3 4 -3 c5 0 5 6 -4 11z" /></g>}
      {o.face === 'mask' && <g><path d="M60 100 q50 -22 100 0 q4 30 -50 40 q-54 -10 -50 -40z" fill="#bfe8cf" opacity=".85" stroke="#8fcaa8" strokeWidth="2" /><ellipse cx="86" cy="106" rx="9" ry="6" fill="#fffdf9" /><ellipse cx="134" cy="106" rx="9" ry="6" fill="#fffdf9" /><circle cx="86" cy="106" r="3.5" fill={INK} /><circle cx="134" cy="106" r="3.5" fill={INK} /></g>}
      {toFace && (
        <g transform="translate(160 152)">
          <g className={`arm r face face-${doing}`} style={{ ['--r' as string]: '126deg' }}>
            <path d="M0 0 c13 0 15 16 14 28 c-1 14 -27 14 -28 0 c-1 -12 1 -28 14 -28z" fill={o.body === 'sweater' ? '#f7a9a0' : o.body === 'robe' ? '#fff' : f.main} stroke={o.body === 'sweater' ? '#e48a82' : o.body === 'robe' ? '#d9e2ee' : f.edge} strokeWidth="3" strokeLinejoin="round" />
            <text x="-14" y="56" fontSize="26" transform="rotate(-126 0 46)">{item}</text>
          </g>
        </g>
      )}
      {/* écharpe & nœud papillon */}
      {o.body === 'scarf' && <g><path d="M62 146 q48 22 96 0 l2 14 q-50 24 -100 0z" fill="#ff8fab" stroke="#e8718d" strokeWidth="3" strokeLinejoin="round" /><path d="M138 156 v28 h14 v-24z" fill="#ff8fab" stroke="#e8718d" strokeWidth="3" strokeLinejoin="round" /></g>}
      {o.body === 'bowtie' && <g><path d="M110 152 l-18 -9 v18z M110 152 l18 -9 v18z" fill="#5b7fd6" stroke="#3f5fb0" strokeWidth="2" strokeLinejoin="round" /><circle cx="110" cy="152" r="5" fill="#8aa6ec" stroke="#3f5fb0" strokeWidth="2" /></g>}
      {/* tête */}
      {o.head === 'bow' && <g><path d="M110 56 l-24 -13 v26z M110 56 l24 -13 v26z" fill="#ff8fab" stroke="#e8718d" strokeWidth="2" strokeLinejoin="round" /><circle cx="110" cy="56" r="6" fill="#ffb3c6" stroke="#e8718d" strokeWidth="2" /></g>}
      {o.head === 'flower' && <g transform="translate(156 64)">{[[0, -9], [8.5, -2.8], [5.3, 7.3], [-5.3, 7.3], [-8.5, -2.8]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" fill="#ffb3c6" stroke="#e8718d" strokeWidth="1.5" />)}<circle r="5" fill="#ffd166" /></g>}
      {o.head === 'crown' && <path d="M78 62 l8 -16 12 10 12 -18 12 18 12 -10 8 16z" fill="#ffd166" stroke="#e0a82e" strokeWidth="2.5" strokeLinejoin="round" />}
      {o.head === 'beanie' && <g><path d="M56 82 q4 -46 54 -46 q50 0 54 46z" fill="#7aa8e8" stroke="#5586cc" strokeWidth="3" /><rect x="52" y="76" width="116" height="14" rx="7" fill="#9bc0f2" stroke="#5586cc" strokeWidth="3" /><circle cx="110" cy="34" r="8" fill="#fff" stroke="#d9e2ee" strokeWidth="2" /></g>}
      {o.head === 'strawhat' && <g><ellipse cx="110" cy="70" rx="78" ry="14" fill="#f2d28b" stroke="#cfa94f" strokeWidth="3" /><path d="M72 68 q2 -34 38 -34 q36 0 38 34z" fill="#f7dfa4" stroke="#cfa94f" strokeWidth="3" /><path d="M72 62 h76" stroke="#ff8fab" strokeWidth="6" /></g>}
      {o.head === 'party' && <g><path d="M110 12 l-30 62 h60z" fill="#a98bf0" stroke="#8a6bd6" strokeWidth="3" strokeLinejoin="round" /><circle cx="110" cy="12" r="6" fill="#ffd166" /><circle cx="100" cy="52" r="3.5" fill="#ffd166" /><circle cx="118" cy="44" r="3.5" fill="#ff8fab" /><circle cx="122" cy="62" r="3.5" fill="#fff" /></g>}
      {o.head === 'santa' && <g><path d="M60 78 q6 -52 56 -50 q30 2 30 22 l16 10 q-10 28 -102 18z" fill="#e5484d" stroke="#c13439" strokeWidth="3" strokeLinejoin="round" /><rect x="54" y="72" width="112" height="16" rx="8" fill="#fff" stroke="#e5e5e5" strokeWidth="2" /><circle cx="160" cy="58" r="9" fill="#fff" stroke="#e5e5e5" strokeWidth="2" /></g>}
      {o.head === 'witch' && <g><ellipse cx="110" cy="70" rx="72" ry="12" fill="#4a3a63" stroke="#2f2442" strokeWidth="3" /><path d="M110 4 l-34 66 h68z" fill="#5b4a7d" stroke="#2f2442" strokeWidth="3" strokeLinejoin="round" /><rect x="82" y="56" width="56" height="9" fill="#ffd166" /></g>}
      {o.head === 'halo' && <ellipse className="halo" cx="110" cy="40" rx="30" ry="9" fill="none" stroke="#ffd166" strokeWidth="6" />}
      {/* objet en main */}
      {o.hold === 'balloon' && <g className="held"><path d="M160 164 q22 -40 20 -80" stroke="#8f7a69" strokeWidth="2" fill="none" /><ellipse cx="180" cy="70" rx="17" ry="21" fill="#ff8fab" stroke="#e8718d" strokeWidth="3" /></g>}
      {o.hold === 'bouquet' && <text className="held" x="146" y="196" fontSize="34">💐</text>}
      {o.hold === 'cup' && <text className="held" x="146" y="196" fontSize="32">🍵</text>}
      {o.hold === 'book' && <text className="held" x="146" y="198" fontSize="32">📖</text>}
      {o.hold === 'lollipop' && <text className="held" x="148" y="196" fontSize="32">🍭</text>}
      {/* effets permanents */}
      {o.fx === 'sparkles' && <g fontSize="22" className="fx"><text x="170" y="56">✨</text><text x="14" y="90">✨</text><text x="176" y="150">✨</text></g>}
      {o.fx === 'bubbles' && <g fontSize="22" className="fx bubbles"><text x="172" y="70">🫧</text><text x="14" y="110">🫧</text><text x="172" y="150">🫧</text></g>}
      {o.fx === 'hearts' && <g fontSize="20" className="fx"><text x="172" y="60">💞</text><text x="12" y="84">💗</text><text x="178" y="140">💞</text></g>}
      {o.fx === 'petals' && <g fontSize="20" className="fx"><text x="172" y="60">🌸</text><text x="12" y="90">🌸</text><text x="176" y="146">🌸</text></g>}
      {/* activité en cours */}
      {(doing === 'shower' || toFace) && doing !== 'eat' && (
        <g className={`act act-${doing}`} fontSize="34">
          {doing === 'shower' && <text x="84" y="30">🚿</text>}
          {doing === 'sun' && <text x="150" y="34" fontSize="28">☀️</text>}
          {doing === 'shower' && <g fontSize="18"><text x="80" y="62" className="drop">💧</text><text x="106" y="70" className="drop d2">💧</text><text x="132" y="62" className="drop d3">💧</text></g>}
          {doing !== 'shower' && <text x="52" y="86" fontSize="22" className="drop">✨</text>}
        </g>
      )}
      {doing === 'eat' && <text x="52" y="90" fontSize="20" className="drop">💞</text>}
      {doing === 'love' && <g fontSize="22"><text x="48" y="60" className="drop">💗</text><text x="150" y="50" className="drop d2">💗</text><text x="100" y="30" className="drop d3">💗</text></g>}
      </g>
    </svg>
  )
}
