import { diffDays, parse, totalXp, today } from './game'
import type { Category, Pet, State } from './types'

/* ---------- Temps : moment de la journée, saison, fêtes ---------- */

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night'
export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export type Event = 'newyear' | 'valentine' | 'easter' | 'summerday' | 'halloween' | 'christmas' | 'xmas-eve' | 'anniversary' | null

export function timeOfDay(d = new Date()): TimeOfDay {
  const h = d.getHours()
  return h >= 5 && h < 9 ? 'dawn' : h >= 9 && h < 18 ? 'day' : h >= 18 && h < 22 ? 'dusk' : 'night'
}

export function seasonOf(d = new Date()): Season {
  const m = d.getMonth() + 1
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter'
}

export const SEASON_LABEL: Record<Season, string> = { spring: 'Printemps', summer: 'Été', autumn: 'Automne', winter: 'Hiver' }
export const SEASON_PARTICLE: Record<Season, string[]> = {
  spring: ['🌸', '🌷', '🦋'],
  summer: ['☀️', '🦋', '🌻'],
  autumn: ['🍂', '🍁', '🌰'],
  winter: ['❄️', '❄️', '✨'],
}

export function eventFor(pet: Pet, d = new Date()): Event {
  const m = d.getMonth() + 1
  const day = d.getDate()
  if (pet.adopted && pet.adopted < today() && pet.adopted.slice(5) === `${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`) return 'anniversary'
  if (m === 1 && day <= 2) return 'newyear'
  if (m === 2 && day >= 13 && day <= 14) return 'valentine'
  if (m === 6 && day === 21) return 'summerday'
  if (m === 10 && day >= 28) return 'halloween'
  if (m === 12 && day === 24) return 'xmas-eve'
  if (m === 12 && day >= 25 && day <= 26) return 'christmas'
  return null
}

/** Décor de saison affiché dans la scène pendant les périodes de fête. */
export const EVENT_DECOR: Record<Exclude<Event, null>, { emoji: string[]; line: string }> = {
  newyear: { emoji: ['🎆', '🎉', '🥂'], line: 'Bonne année ! Je suis content·e de la commencer avec toi 🎆' },
  valentine: { emoji: ['💌', '💗', '🌹'], line: 'C’est la Saint-Valentin ! Toi aussi tu mérites de l’amour 💗' },
  easter: { emoji: ['🥚', '🐣'], line: 'Joyeuses fêtes ! 🥚' },
  summerday: { emoji: ['🎶', '🌻'], line: 'Fête de la musique ! Je danse avec toi 🎶' },
  halloween: { emoji: ['🎃', '🦇', '🕸️'], line: 'Bouh ! 🎃 Rien d’effrayant, juste une journée soin.' },
  'xmas-eve': { emoji: ['🎄', '🎁', '⭐'], line: 'C’est la veille de Noël ! J’ai hâte 🎄' },
  christmas: { emoji: ['🎄', '🎁', '⛄'], line: 'Joyeux Noël ! Ton cadeau, c’est de prendre soin de toi 🎁' },
  anniversary: { emoji: ['🎂', '🎈', '🎉'], line: 'C’est l’anniversaire de notre rencontre ! 🎂' },
}

/** Mois entier : décor discret même hors du jour J (décembre = sapin, octobre = citrouilles…). */
export function monthDecor(d = new Date()): string | null {
  const m = d.getMonth() + 1
  return m === 12 ? '🎄' : m === 10 ? '🎃' : m === 2 ? '💗' : null
}

/* ---------- Pétales (monnaie) ---------- */

export const petals = (s: State) => Math.max(0, totalXp(s) + s.pet.bonus - s.pet.spent)

/* ---------- Complicité ---------- */

export const BOND_STEPS = [0, 12, 35, 70, 120, 190, 280, 400, 560, 780]
export const BOND_TITLES = ['Nouvelle rencontre', 'Curieux·se', 'Copain·ine', 'Complice', 'Confident·e', 'Inséparables', 'Meilleur·e ami·e', 'Âme sœur', 'Lien magique', 'Pour la vie']

export function bondLevel(xp: number) {
  let l = 1
  BOND_STEPS.forEach((t, i) => { if (xp >= t) l = i + 1 })
  const lo = BOND_STEPS[l - 1]
  const hi = BOND_STEPS[l] ?? lo
  return { level: l, title: BOND_TITLES[l - 1], lo, hi, ratio: hi > lo ? (xp - lo) / (hi - lo) : 1, max: l >= BOND_STEPS.length }
}

/** Remet à zéro les compteurs quotidiens si le jour a changé. */
export const rolled = (pet: Pet): Pet => (pet.day === today() ? pet : { ...pet, day: today(), petsToday: 0, fedToday: 0 })

export function addBond(pet: Pet, n: number): Pet {
  const p = { ...pet, bondXp: pet.bondXp + n }
  const before = bondLevel(pet.bondXp).level
  const after = bondLevel(p.bondXp)
  return after.level > before ? remember(p, `bond${after.level}`, `Notre lien est devenu « ${after.title} » 💞`) : p
}

export function remember(pet: Pet, id: string, text: string): Pet {
  return pet.memories.some((m) => m.id === id) ? pet : { ...pet, memories: [{ id, date: today(), text }, ...pet.memories] }
}

/* ---------- Boutique ---------- */

export type ShopKind = 'head' | 'face' | 'body' | 'hold' | 'fx' | 'species' | 'fur' | 'wall' | 'rug' | 'decor' | 'snack'
export interface ShopItem { id: string; kind: ShopKind; name: string; emoji: string; price: number; /** niveau requis (gratuit si atteint) */ free?: number; note?: string }

export const SHOP: ShopItem[] = [
  // tête
  { id: 'none', kind: 'head', name: 'Rien', emoji: '🚫', price: 0, free: 1 },
  { id: 'bow', kind: 'head', name: 'Nœud', emoji: '🎀', price: 0, free: 2 },
  { id: 'flower', kind: 'head', name: 'Fleur', emoji: '🌼', price: 0, free: 4 },
  { id: 'crown', kind: 'head', name: 'Couronne', emoji: '👑', price: 0, free: 7 },
  { id: 'beanie', kind: 'head', name: 'Bonnet', emoji: '🧢', price: 60 },
  { id: 'strawhat', kind: 'head', name: 'Chapeau de paille', emoji: '👒', price: 80 },
  { id: 'party', kind: 'head', name: 'Chapeau de fête', emoji: '🥳', price: 70 },
  { id: 'santa', kind: 'head', name: 'Bonnet de Noël', emoji: '🎅', price: 90, note: 'Idéal en décembre' },
  { id: 'witch', kind: 'head', name: 'Chapeau de sorcier', emoji: '🧙', price: 90, note: 'Idéal en octobre' },
  { id: 'halo', kind: 'head', name: 'Auréole', emoji: '😇', price: 150 },
  // visage
  { id: 'none', kind: 'face', name: 'Rien', emoji: '🚫', price: 0, free: 1 },
  { id: 'glasses', kind: 'face', name: 'Lunettes', emoji: '👓', price: 0, free: 3 },
  { id: 'shades', kind: 'face', name: 'Lunettes de soleil', emoji: '😎', price: 0, free: 6 },
  { id: 'hearts', kind: 'face', name: 'Joues cœur', emoji: '💗', price: 50 },
  { id: 'mask', kind: 'face', name: 'Masque visage', emoji: '🧖', price: 70 },
  // corps
  { id: 'none', kind: 'body', name: 'Rien', emoji: '🚫', price: 0, free: 1 },
  { id: 'scarf', kind: 'body', name: 'Écharpe', emoji: '🧣', price: 70 },
  { id: 'bowtie', kind: 'body', name: 'Nœud papillon', emoji: '🎩', price: 60 },
  { id: 'sweater', kind: 'body', name: 'Pull douillet', emoji: '🧶', price: 110 },
  { id: 'cape', kind: 'body', name: 'Cape de héros', emoji: '🦸', price: 130 },
  { id: 'robe', kind: 'body', name: 'Peignoir', emoji: '🛁', price: 100 },
  // objet en main
  { id: 'none', kind: 'hold', name: 'Rien', emoji: '🚫', price: 0, free: 1 },
  { id: 'balloon', kind: 'hold', name: 'Ballon', emoji: '🎈', price: 40 },
  { id: 'bouquet', kind: 'hold', name: 'Bouquet', emoji: '💐', price: 60 },
  { id: 'cup', kind: 'hold', name: 'Tasse de thé', emoji: '🍵', price: 50 },
  { id: 'book', kind: 'hold', name: 'Livre', emoji: '📖', price: 60 },
  { id: 'lollipop', kind: 'hold', name: 'Sucette', emoji: '🍭', price: 40 },
  // effets
  { id: 'none', kind: 'fx', name: 'Rien', emoji: '🚫', price: 0, free: 1 },
  { id: 'bubbles', kind: 'fx', name: 'Bulles', emoji: '🫧', price: 0, free: 5 },
  { id: 'sparkles', kind: 'fx', name: 'Étincelles', emoji: '✨', price: 0, free: 9 },
  { id: 'hearts', kind: 'fx', name: 'Cœurs', emoji: '💞', price: 90 },
  { id: 'petals', kind: 'fx', name: 'Pétales', emoji: '🌸', price: 90 },
  // espèces
  { id: 'bunny', kind: 'species', name: 'Lapin', emoji: '🐰', price: 0, free: 1 },
  { id: 'cat', kind: 'species', name: 'Chat', emoji: '🐱', price: 180 },
  { id: 'bear', kind: 'species', name: 'Ourson', emoji: '🐻', price: 180 },
  { id: 'fox', kind: 'species', name: 'Renard', emoji: '🦊', price: 220 },
  // pelage
  { id: 'cream', kind: 'fur', name: 'Crème', emoji: '🤍', price: 0, free: 1 },
  { id: 'pink', kind: 'fur', name: 'Rose', emoji: '🌸', price: 60 },
  { id: 'gray', kind: 'fur', name: 'Gris nuage', emoji: '☁️', price: 60 },
  { id: 'caramel', kind: 'fur', name: 'Caramel', emoji: '🍯', price: 60 },
  { id: 'lilac', kind: 'fur', name: 'Lilas', emoji: '💜', price: 80 },
  { id: 'mint', kind: 'fur', name: 'Menthe', emoji: '🍃', price: 80 },
  { id: 'night', kind: 'fur', name: 'Minuit', emoji: '🌙', price: 120 },
  // murs
  { id: 'cream', kind: 'wall', name: 'Crème', emoji: '🟫', price: 0, free: 1 },
  { id: 'pink', kind: 'wall', name: 'Rose poudré', emoji: '🩷', price: 50 },
  { id: 'sky', kind: 'wall', name: 'Bleu ciel', emoji: '🩵', price: 50 },
  { id: 'sage', kind: 'wall', name: 'Vert sauge', emoji: '🌿', price: 50 },
  { id: 'lavender', kind: 'wall', name: 'Lavande', emoji: '💜', price: 60 },
  { id: 'dusk', kind: 'wall', name: 'Crépuscule', emoji: '🌌', price: 90 },
  // tapis
  { id: 'none', kind: 'rug', name: 'Aucun', emoji: '🚫', price: 0, free: 1 },
  { id: 'round', kind: 'rug', name: 'Tapis rond', emoji: '🟣', price: 40 },
  { id: 'checker', kind: 'rug', name: 'Damier', emoji: '🏁', price: 60 },
  { id: 'grass', kind: 'rug', name: 'Pelouse', emoji: '🌱', price: 60 },
  // décor
  { id: 'plant', kind: 'decor', name: 'Plante', emoji: '🪴', price: 40 },
  { id: 'lamp', kind: 'decor', name: 'Lampe douce', emoji: '🛋️', price: 60 },
  { id: 'bed', kind: 'decor', name: 'Coussin dodo', emoji: '🛏️', price: 80 },
  { id: 'books', kind: 'decor', name: 'Pile de livres', emoji: '📚', price: 50 },
  { id: 'frame', kind: 'decor', name: 'Cadre photo', emoji: '🖼️', price: 50 },
  { id: 'aquarium', kind: 'decor', name: 'Aquarium', emoji: '🐠', price: 120 },
  { id: 'telescope', kind: 'decor', name: 'Télescope', emoji: '🔭', price: 140 },
  // goûters (consommables)
  { id: 'carrot', kind: 'snack', name: 'Carotte', emoji: '🥕', price: 4 },
  { id: 'cookie', kind: 'snack', name: 'Cookie', emoji: '🍪', price: 6 },
  { id: 'tea', kind: 'snack', name: 'Tisane', emoji: '🍵', price: 6 },
  { id: 'strawberry', kind: 'snack', name: 'Fraise', emoji: '🍓', price: 5 },
  { id: 'cake', kind: 'snack', name: 'Petit gâteau', emoji: '🧁', price: 15 },
]

export const shopItem = (kind: ShopKind, id: string) => SHOP.find((i) => i.kind === kind && i.id === id)
export const itemKey = (i: Pick<ShopItem, 'kind' | 'id'>) => `${i.kind}:${i.id}`

export function unlocked(pet: Pet, item: ShopItem, level: number): boolean {
  if (item.free !== undefined) return level >= item.free || pet.owned.includes(itemKey(item))
  return item.price === 0 || pet.owned.includes(itemKey(item))
}

/* ---------- Dialogues ---------- */

export type Reaction = { text: string; doing: Doing }
export type Doing = 'none' | 'brush' | 'shower' | 'cream' | 'hair' | 'sun' | 'eat' | 'love'

const DOING_BY_STEP: Record<string, Doing> = { sunscreen: 'sun' }
export function doingFor(category: Category, step?: string): Doing {
  if (step && DOING_BY_STEP[step]) return DOING_BY_STEP[step]
  return category === 'teeth' ? 'brush' : category === 'shower' ? 'shower' : category === 'hair' ? 'hair' : 'cream'
}

const BY_STEP: Record<string, string[]> = {
  cleanser: ['Fraîcheur, fraîcheur ! Ta peau respire 🫧', 'Un visage tout propre, j’adore 💦'],
  makeup: ['Démaquillée en douceur, ta peau respire 🫧'],
  toner: ['Tout doux, tout frais 🌿'],
  serum: ['Les petits actifs vont faire des merveilles ✨'],
  moisturizer: ['Hydratée comme un petit nuage ☁️', 'Mmh, la crème… on se sent câliné·e 🤍'],
  sunscreen: ['Bravo pour la crème solaire, c’est LE geste qui compte ☀️'],
  facemask: ['Soirée masque ! Je prépare le thé 🍵'],
  brush: ['Ça brille ! ✨ Des dents de star'],
  toothpaste: ['Des dents toutes propres, j’adore ce sourire 😁'],
  floss: ['Le fil dentaire ? Tu es incroyable 🦷'],
  mouthwash: ['Haleine fraîche ! 🌬️'],
  shower: ['Splash ! Que ça sent bon 🚿'],
  shampoo: ['Des cheveux tout doux, bravo ! 💆'],
  conditioner: ['Doux comme de la soie 🌸'],
}
const BY_CAT: Record<Category, string[]> = {
  skin: ['Chouette soin, ta peau te remercie 🌷'],
  teeth: ['Pas de caries ici ! 🦷'],
  shower: ['Une douche et on repart à neuf 🚿'],
  hair: ['Des cheveux chouchoutés 💆'],
}

export function reactTo(category: Category, step: string | undefined, brand: string | undefined, seed: number): Reaction {
  const list = (step && BY_STEP[step]) || BY_CAT[category]
  let text = list[seed % list.length]
  if (brand && seed % 3 === 0) text = `Oh, du ${brand} ! ${text}`
  return { text, doing: doingFor(category, step) }
}

export interface SpeechCtx { mascot: string; user: string; tod: TimeOfDay; season: Season; event: Event; ratio: number; due: number; streak: number; bond: number; away: number; hour: number }

/** Phrase d'accueil : dépend du moment, de la saison, de la fête et de la relation. */
export function speech(c: SpeechCtx, seed: number): string {
  const pick = (a: string[]) => a[seed % a.length]
  const u = c.user ? ` ${c.user}` : ''
  if (c.event) return EVENT_DECOR[c.event].line
  if (c.away >= 3) return pick([`Tu m’as manqué${u} 🤍 Je suis tellement content·e que tu sois là !`, `Te revoilà${u} ! J’ai gardé ta place au chaud 🌷`])
  if (c.due > 0 && c.ratio === 1) return pick(['Journée parfaite ! Je suis si fier·e de toi 💖', 'Tout est fait ! On peut se reposer, tu l’as mérité 🛁'])
  if (c.tod === 'night') return pick([`Zzz… oh${u}, tu veilles encore ? Un petit soin et au dodo 🌙`, 'Il est tard… prends soin de toi avant de dormir 💤'])
  if (c.tod === 'dawn') return pick([`Bonjour${u} ! *bâille* On commence doucement ? ☀️`, 'Le soleil se lève, ta routine du matin nous attend 🌅'])
  if (c.tod === 'dusk') return pick([`Bonsoir${u} ! La routine du soir, c’est mon moment préféré 🌆`, 'Le soir tombe… on se démaquille et on se détend ? 🌙'])
  if (c.ratio >= 0.5) return 'Tu y es presque, encore un petit effort ✨'
  if (c.ratio > 0) return 'Joli début ! Continue doucement 🌱'
  if (c.season === 'winter') return pick(['Brrr, il fait froid ! Hydrate bien ta peau ❄️', 'Un chocolat chaud après tes soins ? ☕'])
  if (c.season === 'summer') return pick(['Il fait beau ! Pense à la crème solaire ☀️', 'Chaleur d’été : bois de l’eau et protège ta peau 🌻'])
  if (c.season === 'autumn') return pick(['Les feuilles tombent, ta peau a besoin de douceur 🍂'])
  return pick(['Le printemps est là ! Un peu de fraîcheur pour ta peau 🌸', 'Coucou ! On prend soin de nous aujourd’hui ? 🌷'])
}

export function awayDays(s: State): number {
  const days = Object.keys(s.log).filter((d) => s.log[d].length > 0).sort()
  if (!days.length) return 0
  return Math.max(0, diffDays(today(), days[days.length - 1]))
}

export const daysTogether = (pet: Pet) => Math.max(0, diffDays(today(), pet.adopted))
export { parse }
