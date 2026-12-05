import { createContext, useContext, useEffect, useState } from 'react'
import type { Slot, State, Task } from './types'
import { today } from './game'
import { DEFAULT_TASK_STEPS } from './steps'

const KEY = 'glow-v1'

const T = (id: string, label: string, emoji: string, category: Task['category'], slot: Slot, everyDays = 1): Task => ({
  id, label, emoji, category, slots: [slot], everyDays, step: DEFAULT_TASK_STEPS[id],
})

export const defaultTasks = (): Task[] => [
  T('s-am-clean', 'Nettoyant visage', '🧼', 'skin', 'morning'),
  T('s-am-cream', 'Crème hydratante', '🧴', 'skin', 'morning'),
  T('s-am-spf', 'Protection solaire', '☀️', 'skin', 'morning'),
  T('s-pm-clean', 'Nettoyant du soir', '🫧', 'skin', 'evening'),
  T('s-pm-serum', 'Sérum', '✨', 'skin', 'evening'),
  T('s-pm-cream', 'Crème de nuit', '🌙', 'skin', 'evening'),
  { ...T('t-teeth', 'Brossage des dents', '🪥', 'teeth', 'morning'), slots: ['morning', 'evening'] },
  T('t-floss', 'Fil dentaire', '🦷', 'teeth', 'evening'),
  T('sh', 'Douche', '🚿', 'shower', 'any'),
  T('h-shampoo', 'Shampoing', '🧖', 'hair', 'any', 2),
  T('h-mask', 'Masque cheveux', '💆', 'hair', 'any', 7),
]

export const initialState = (): State => ({
  start: today(),
  tasks: defaultTasks(),
  products: [],
  log: {},
  skin: {},
  scans: 0,
  profile: { name: '', mascotName: 'Mochi', skinType: '', goals: [], concerns: [], avoid: [], cycleTracking: false, onboarded: false },
  settings: { theme: 'auto', palette: 'peach', seasonal: false, equipped: { head: 'none', face: 'none', body: 'none', hold: 'none', fx: 'none' } },
  reminders: [],
  cycle: { starts: [], length: 28, period: 5 },
  photos: [],
  claimed: {},
  pet: {
    species: 'bunny', fur: 'cream', owned: [], bonus: 0, spent: 0, bondXp: 0, adopted: today(), lastGift: '', day: '', petsToday: 0, fedToday: 0,
    room: { wall: 'cream', rug: 'none', decor: [] }, memories: [],
  },
  pauses: [],
  backup: { auto: true, lastAt: '', lastNote: '', includePhotos: true },
  lite: [],
  rotation: { on: false, order: [], rest: true },
  notes: {},
})

/** Fusionne des données sauvegardées (éventuellement anciennes) avec les valeurs par défaut. */
/** « Nettoyant » et « démaquillant » sont deux étapes distinctes : reclasse les anciens soins/produits évidents. */
const MAKEUP = /demaquill|micellaire|micellar|make-?up remover|makeup remover/
const reStep = (step: string | undefined, id: string, ...texts: string[]) =>
  step === 'cleanser' && !(id in DEFAULT_TASK_STEPS) && MAKEUP.test(texts.join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')) ? 'makeup' : step

export function normalize(p: Partial<State> | null | undefined): State {
  const b = initialState()
  if (!p || typeof p !== 'object') return b
  // anciennes données : `slot` (un seul moment) devient `slots`
  const tasks = ((p.tasks ?? b.tasks) as (Task & { slot?: Slot })[]).map(({ slot, ...t }) => ({
    ...t,
    slots: Array.isArray(t.slots) && t.slots.length ? t.slots : [slot ?? 'any'],
    everyDays: t.everyDays ?? 1,
    step: reStep(t.step ?? DEFAULT_TASK_STEPS[t.id], t.id, t.label),
  }))
  return {
    ...b,
    ...p,
    tasks,
    profile: { ...b.profile, ...p.profile },
    settings: { ...b.settings, ...p.settings, equipped: { ...b.settings.equipped, ...p.settings?.equipped } },
    cycle: { ...b.cycle, ...p.cycle },
    products: (p.products ?? b.products).map((x) => ({ ...x, step: reStep(x.step, x.id, x.name, x.brand), addedOn: x.addedOn ?? p.start })),
    reminders: p.reminders ?? [],
    pauses: p.pauses ?? [],
    backup: { ...b.backup, ...p.backup },
    photos: p.photos ?? [],
    lite: p.lite ?? [],
    rotation: { ...b.rotation, ...p.rotation },
    notes: p.notes ?? {},
    claimed: p.claimed ?? {},
    pet: { ...b.pet, adopted: p.start ?? b.pet.adopted, ...p.pet, room: { ...b.pet.room, ...p.pet?.room }, owned: p.pet?.owned ?? [], memories: p.pet?.memories ?? [] },
  }
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return normalize(JSON.parse(raw))
  } catch { /* stockage indisponible */ }
  return initialState()
}

export type Update = (fn: (s: State) => State) => void
export const Ctx = createContext<{ state: State; update: Update }>(null as never)
export const useGlow = () => useContext(Ctx)

export function useStoreProvider() {
  const [state, set] = useState<State>(load)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  }, [state])
  return { state, update: ((fn) => set(fn)) as Update, replace: (s: State) => set(s) }
}

export { uid } from './routine'
