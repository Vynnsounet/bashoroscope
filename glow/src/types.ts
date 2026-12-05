export type Category = 'skin' | 'teeth' | 'shower' | 'hair'
export type Slot = 'morning' | 'noon' | 'evening' | 'any'

export interface Product {
  id: string
  name: string
  brand: string
  barcode?: string
  image?: string
  ingredients?: string
  /** problématiques de peau ciblées par ce produit */
  concerns?: string[]
  category?: Category
  /** étape de routine (voir steps.ts) */
  step?: string
  /** date d'ajout (ISO) */
  addedOn?: string
  /** date d'ouverture (ISO) et durée après ouverture en mois (PAO) */
  openedOn?: string
  paoMonths?: number
  /** date limite d'utilisation imprimée sur l'emballage (ISO) */
  bestBefore?: string
  /** terminé / jeté : n'est plus suivi */
  finished?: boolean
  /** prix payé (€) et durée d'utilisation estimée en mois : sert au budget */
  price?: number
  lastsMonths?: number
  /** à racheter (liste de courses) */
  toBuy?: boolean
}

/** Rotation des actifs : un seul produit « fort » par soir, à tour de rôle. */
export interface Rotation { on: boolean; order: string[]; rest: boolean }

export interface DayNote { text: string; mood?: 1 | 2 | 3 | 4 | 5 }

export interface Task {
  id: string
  label: string
  emoji: string
  category: Category
  /** moments de la journée : plusieurs = plusieurs fois par jour */
  slots: Slot[]
  /** 1 = tous les jours, 2 = tous les 2 jours, 7 = chaque semaine... (ignoré si `weekdays` est défini) */
  everyDays: number
  /** jours précis de la semaine (0 = dimanche … 6 = samedi) */
  weekdays?: number[]
  /** N fois par semaine, quels que soient les jours (ex. 3 douches par semaine) */
  timesPerWeek?: number
  productId?: string
  /** étape de routine : sert à détecter les doublons */
  step?: string
}

export interface SkinEntry {
  score: 1 | 2 | 3 | 4 | 5
  stress?: 1 | 2 | 3 | 4 | 5
  tags: string[]
  note: string
  /** sommeil : 1 = moins de 6 h … 4 = 8 h et plus */
  sleep?: 1 | 2 | 3 | 4
  /** eau : 1 = moins d'1 L … 4 = 2 L et plus */
  water?: 1 | 2 | 3 | 4
  /** habitudes de la veille/du jour : Sucre, Laitages, Alcool… */
  habits?: string[]
}

/** Pause : jours off (repos, maladie, voyage) qui ne cassent pas la série. */
export interface Pause { from: string; to: string; kind: 'rest' | 'sick' | 'travel' }

export interface BackupInfo { auto: boolean; lastAt: string; lastNote: string; includePhotos: boolean }

export interface Reminder {
  id: string
  label: string
  /** HH:MM */
  time: string
  /** 0 = dimanche … 6 = samedi */
  days: number[]
  enabled: boolean
  kind: 'morning' | 'evening' | 'photo' | 'custom'
}

export interface Profile {
  name: string
  mascotName: string
  skinType: string
  goals: string[]
  /** problématiques de peau (plusieurs possibles) */
  concerns: string[]
  /** ingrédients à éviter (mots-clés ou familles) */
  avoid: string[]
  cycleTracking: boolean
  onboarded: boolean
}

export interface Outfit { head: string; face: string; body: string; hold: string; fx: string }

/** Le compagnon : apparence, boutique, lien affectif. */
export interface Pet {
  species: string
  fur: string
  /** objets achetés (vêtements, décor, espèces, couleurs) */
  owned: string[]
  /** pétales gagnés en plus de l'XP (cadeaux…) */
  bonus: number
  spent: number
  /** points de complicité */
  bondXp: number
  adopted: string
  lastGift: string
  /** jour courant des compteurs quotidiens */
  day: string
  petsToday: number
  fedToday: number
  room: { wall: string; rug: string; decor: string[] }
  memories: { id: string; date: string; text: string }[]
}

export interface Settings {
  theme: 'auto' | 'light' | 'dark'
  palette: string
  /** thème qui suit les saisons */
  seasonal: boolean
  equipped: Outfit
}

export interface CycleData {
  /** dates ISO du premier jour des règles */
  starts: string[]
  length: number
  period: number
}

/** Changements notés par rapport à la photo précédente : aspect -> 1 (mieux) ou -1 (moins bien). */
export interface PhotoMeta { id: string; date: string; changes?: Record<string, 1 | -1>; checked?: boolean
  /** description : zone du visage -> problématiques visibles */
  zones?: Record<string, string[]>
  note?: string }

export interface State {
  start: string
  tasks: Task[]
  products: Product[]
  /** date ISO locale -> ids des tâches faites */
  log: Record<string, string[]>
  skin: Record<string, SkinEntry>
  scans: number
  profile: Profile
  settings: Settings
  reminders: Reminder[]
  cycle: CycleData
  /** métadonnées des photos (les images sont dans IndexedDB) */
  photos: PhotoMeta[]
  /** quêtes réclamées : id -> XP gagnés */
  claimed: Record<string, number>
  pet: Pet
  pauses: Pause[]
  backup: BackupInfo
  /** jours en mode simplifié (routine réduite à l'essentiel) */
  lite: string[]
  rotation: Rotation
  /** journal du jour : date -> note et humeur */
  notes: Record<string, DayNote>
}
