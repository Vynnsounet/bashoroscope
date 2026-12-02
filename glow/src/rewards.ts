export interface WardrobeItem { slot: 'head' | 'face' | 'fx'; id: string; name: string; emoji: string; level: number }

export const WARDROBE: WardrobeItem[] = [
  { slot: 'head', id: 'none', name: 'Rien', emoji: '🚫', level: 1 },
  { slot: 'head', id: 'bow', name: 'Nœud', emoji: '🎀', level: 2 },
  { slot: 'head', id: 'flower', name: 'Fleur', emoji: '🌼', level: 4 },
  { slot: 'head', id: 'crown', name: 'Couronne', emoji: '👑', level: 7 },
  { slot: 'face', id: 'none', name: 'Rien', emoji: '🚫', level: 1 },
  { slot: 'face', id: 'glasses', name: 'Lunettes', emoji: '👓', level: 3 },
  { slot: 'face', id: 'shades', name: 'Lunettes de soleil', emoji: '😎', level: 6 },
  { slot: 'fx', id: 'none', name: 'Rien', emoji: '🚫', level: 1 },
  { slot: 'fx', id: 'bubbles', name: 'Bulles', emoji: '🫧', level: 5 },
  { slot: 'fx', id: 'sparkles', name: 'Étincelles', emoji: '✨', level: 9 },
]

export const PALETTES = [
  { id: 'peach', name: 'Pêche', level: 1, swatch: '#ff8fab' },
  { id: 'lavender', name: 'Lavande', level: 3, swatch: '#a98bf0' },
  { id: 'mint', name: 'Menthe', level: 5, swatch: '#4fbf9a' },
  { id: 'sky', name: 'Ciel', level: 8, swatch: '#5fb0ee' },
]

export const SKIN_TYPES = ['Normale', 'Sèche', 'Grasse', 'Mixte', 'Sensible']
export const GOALS = ['Peau nette', 'Hydratation', 'Éclat', 'Moins de boutons', 'Calmer les rougeurs', 'Routine régulière', 'Me chouchouter']

/** Problématiques de peau. Les noms recoupent les tags du check-in quotidien. */
export const CONCERNS = ['Boutons', 'Points noirs', 'Rougeurs', 'Sécheresse', 'Brillance', 'Taches', 'Rides', 'Teint terne', 'Pores dilatés', 'Cernes', 'Irritation', 'Cicatrices']
