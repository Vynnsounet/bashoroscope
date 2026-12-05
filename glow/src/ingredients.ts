import type { Product, State, Task } from './types'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export interface Family { id: string; label: string; emoji: string; kind: 'active' | 'irritant'; re: RegExp; note: string }

/** Familles d'ingrédients repérées dans la liste INCI (anglais/latin) ou française. */
export const FAMILIES: Family[] = [
  { id: 'retinoid', label: 'Rétinoïde', emoji: '🌙', kind: 'active', re: /retinol|retinal|retinyl|retinoate|adapalene|tretinoin|retinoid/, note: 'À utiliser le soir, avec une protection solaire le lendemain.' },
  { id: 'aha', label: 'Acide AHA', emoji: '🍋', kind: 'active', re: /glycolic acid|lactic acid|mandelic acid|malic acid|tartaric acid|acide glycolique|acide lactique|acide mandelique/, note: 'Exfoliant : photosensibilisant, pas tous les jours au début.' },
  { id: 'bha', label: 'Acide BHA (salicylique)', emoji: '🧪', kind: 'active', re: /salicylic acid|acide salicylique|betaine salicylate|capryloyl salicylic/, note: 'Exfoliant pour les pores, à introduire doucement.' },
  { id: 'pha', label: 'Acide PHA', emoji: '🫧', kind: 'active', re: /gluconolactone|lactobionic acid/, note: 'Exfoliant doux.' },
  { id: 'vitc', label: 'Vitamine C', emoji: '🍊', kind: 'active', re: /ascorbic acid|ascorbyl|ascorbate|acide ascorbique/, note: 'Plutôt le matin, à conserver à l’abri de la lumière.' },
  { id: 'bpo', label: 'Peroxyde de benzoyle', emoji: '🎯', kind: 'active', re: /benzoyl peroxide|peroxyde de benzoyle/, note: 'Anti-boutons puissant, peut décolorer le linge.' },
  { id: 'niacinamide', label: 'Niacinamide', emoji: '✨', kind: 'active', re: /niacinamide|nicotinamide/, note: 'Bien toléré par la plupart des peaux.' },
  { id: 'azelaic', label: 'Acide azélaïque', emoji: '🌾', kind: 'active', re: /azelaic acid|acide azelaique/, note: 'Rougeurs, boutons et taches.' },
  { id: 'alcohol', label: 'Alcool', emoji: '🍷', kind: 'irritant', re: /alcohol denat|sd alcohol|alcool denature|\bethanol\b|\balcohol\b|isopropyl alcohol/, note: 'Peut dessécher et irriter les peaux sensibles.' },
  { id: 'fragrance', label: 'Parfum', emoji: '🌸', kind: 'irritant', re: /parfum|fragrance|\baroma\b/, note: 'Première cause d’allergie cosmétique.' },
  { id: 'allergens', label: 'Allergènes du parfum', emoji: '🌿', kind: 'irritant', re: /linalool|limonene|geraniol|citronellol|citral|eugenol|coumarin|hydroxycitronellal|benzyl salicylate|cinnamal/, note: 'Allergènes à déclaration obligatoire.' },
  { id: 'essential', label: 'Huiles essentielles', emoji: '🪻', kind: 'irritant', re: /lavandula|mentha|menthol|eucalyptus|melaleuca|rosmarinus|citrus (limon|aurantium|sinensis)|cymbopogon|thymus|origanum|\bessential oil\b|huile essentielle/, note: 'Peuvent irriter ou sensibiliser.' },
  { id: 'sulfates', label: 'Sulfates', emoji: '🧼', kind: 'irritant', re: /sodium lauryl sulfate|sodium laureth sulfate|ammonium lauryl|\bsls\b|\bsles\b|lauryl sulfate|laureth sulfate/, note: 'Détergents décapants.' },
  { id: 'parabens', label: 'Parabènes', emoji: '⚗️', kind: 'irritant', re: /paraben/, note: 'Conservateurs controversés.' },
  { id: 'silicones', label: 'Silicones', emoji: '💧', kind: 'irritant', re: /dimethicone|siloxane|cyclomethicone|amodimethicone|silicone/, note: 'Peuvent alourdir les peaux grasses.' },
]

export const familyById = (id: string) => FAMILIES.find((f) => f.id === id)

/** Familles présentes dans une liste d'ingrédients. */
export function scan(ingredients?: string): Family[] {
  if (!ingredients) return []
  const h = norm(ingredients)
  return FAMILIES.filter((f) => f.re.test(h))
}

/** « À éviter » de l'utilisateur : noms de familles (par libellé) ou mots libres. */
export function avoidHits(ingredients: string | undefined, avoid: string[]): string[] {
  if (!ingredients || !avoid.length) return []
  const h = norm(ingredients)
  const fam = scan(ingredients)
  return avoid.filter((a) => {
    const f = FAMILIES.find((x) => norm(x.label) === norm(a))
    return f ? fam.includes(f) : h.includes(norm(a))
  })
}

/** Associations à surveiller : deux actifs qui se marchent dessus. */
const CONFLICTS: { a: string[]; b: string[]; msg: string }[] = [
  { a: ['retinoid'], b: ['aha', 'bha', 'pha'], msg: 'Rétinoïde + acide exfoliant : risque d’irritation, à alterner (un soir sur deux).' },
  { a: ['retinoid'], b: ['bpo'], msg: 'Rétinoïde + peroxyde de benzoyle : à séparer (matin / soir ou jours différents).' },
  { a: ['retinoid'], b: ['vitc'], msg: 'Rétinoïde + vitamine C : mieux vaut vitamine C le matin et rétinoïde le soir.' },
  { a: ['bpo'], b: ['aha', 'bha'], msg: 'Peroxyde de benzoyle + acide exfoliant : très desséchant, à alterner.' },
  { a: ['aha', 'bha', 'pha'], b: ['aha', 'bha', 'pha'], msg: 'Plusieurs exfoliants chimiques ensemble : attention à la sur-exfoliation.' },
  { a: ['vitc'], b: ['aha', 'bha'], msg: 'Vitamine C + acide exfoliant : peut piquer, à espacer.' },
]

const slotsOverlap = (x: Task, y: Task) => x.slots.includes('any') || y.slots.includes('any') || x.slots.some((s) => y.slots.includes(s))

export interface Conflict { products: [Product, Product]; msg: string }

/** Produits de ta routine dont les actifs peuvent mal s'associer (même moment de la journée). */
export function conflicts(s: State): Conflict[] {
  const used = s.products.filter((p) => !p.finished && s.tasks.some((t) => t.productId === p.id) && p.ingredients)
  const out: Conflict[] = []
  for (let i = 0; i < used.length; i++)
    for (let j = i + 1; j < used.length; j++) {
      const A = used[i], B = used[j]
      // en rotation, les deux produits ne sont jamais utilisés le même soir
      if (s.rotation.on && s.rotation.order.includes(A.id) && s.rotation.order.includes(B.id)) continue
      const ta = s.tasks.filter((t) => t.productId === A.id), tb = s.tasks.filter((t) => t.productId === B.id)
      if (!ta.some((x) => tb.some((y) => slotsOverlap(x, y)))) continue
      const fa = scan(A.ingredients).map((f) => f.id), fb = scan(B.ingredients).map((f) => f.id)
      for (const c of CONFLICTS) {
        const hit = (fa.some((x) => c.a.includes(x)) && fb.some((x) => c.b.includes(x))) || (fb.some((x) => c.a.includes(x)) && fa.some((x) => c.b.includes(x)))
        // deux exfoliants : le même produit ne compte pas contre lui-même (déjà exclu par i<j)
        if (hit) { out.push({ products: [A, B], msg: c.msg }); break }
      }
    }
  return out
}
