import type { Category } from './types'

export interface Step { id: string; label: string; emoji: string; category: Category }

/** Étapes d'une routine. Un produit ou un soin appartient à une étape : c'est ce qui évite les doublons. */
export const STEPS: Step[] = [
  { id: 'makeup', label: 'Démaquillant', emoji: '🫧', category: 'skin' },
  { id: 'cleanser', label: 'Nettoyant visage', emoji: '🧼', category: 'skin' },
  { id: 'toner', label: 'Tonique / lotion', emoji: '💧', category: 'skin' },
  { id: 'exfoliant', label: 'Exfoliant / peeling', emoji: '🌿', category: 'skin' },
  { id: 'serum', label: 'Sérum / traitement', emoji: '✨', category: 'skin' },
  { id: 'eyes', label: 'Contour des yeux', emoji: '👁️', category: 'skin' },
  { id: 'moisturizer', label: 'Crème hydratante', emoji: '🧴', category: 'skin' },
  { id: 'spf', label: 'Protection solaire', emoji: '☀️', category: 'skin' },
  { id: 'facemask', label: 'Masque visage', emoji: '🧖', category: 'skin' },
  { id: 'lips', label: 'Soin des lèvres', emoji: '💋', category: 'skin' },
  { id: 'body', label: 'Crème pour le corps', emoji: '🧴', category: 'skin' },
  { id: 'hands', label: 'Crème pour les mains', emoji: '🤲', category: 'skin' },
  { id: 'bodyoil', label: 'Huile / sérum corps', emoji: '🫗', category: 'skin' },
  { id: 'bodytreat', label: 'Soin ciblé corps (vergetures, anti-cellulite…)', emoji: '🎯', category: 'skin' },
  { id: 'neck', label: 'Cou / décolleté', emoji: '🦢', category: 'skin' },
  { id: 'feet', label: 'Soin des pieds', emoji: '🦶', category: 'skin' },
  { id: 'nails', label: 'Ongles / cuticules', emoji: '💅', category: 'skin' },
  { id: 'selftan', label: 'Autobronzant', emoji: '🌴', category: 'skin' },
  { id: 'otherskin', label: 'Autre soin visage / corps', emoji: '🌷', category: 'skin' },
  { id: 'toothpaste', label: 'Brossage / dentifrice', emoji: '🪥', category: 'teeth' },
  { id: 'mouthwash', label: 'Bain de bouche', emoji: '🫧', category: 'teeth' },
  { id: 'floss', label: 'Fil dentaire / interdentaire', emoji: '🦷', category: 'teeth' },
  { id: 'showergel', label: 'Gel douche / savon', emoji: '🚿', category: 'shower' },
  { id: 'bodyscrub', label: 'Gommage pour le corps', emoji: '🧽', category: 'shower' },
  { id: 'intimate', label: 'Gel intime', emoji: '🌸', category: 'shower' },
  { id: 'shaving', label: 'Rasage / épilation', emoji: '🪒', category: 'shower' },
  { id: 'deodorant', label: 'Déodorant', emoji: '🌿', category: 'shower' },
  { id: 'showeroil', label: 'Huile de douche / soin sous la douche', emoji: '🫧', category: 'shower' },
  { id: 'othershower', label: 'Autre soin douche / hygiène', emoji: '🛁', category: 'shower' },
  { id: 'shampoo', label: 'Shampoing', emoji: '🧖', category: 'hair' },
  { id: 'conditioner', label: 'Après-shampoing', emoji: '💆', category: 'hair' },
  { id: 'hairmask', label: 'Masque / soin cheveux', emoji: '💆', category: 'hair' },
  { id: 'hairserum', label: 'Sérum cheveux', emoji: '✨', category: 'hair' },
  { id: 'hairoil', label: 'Huile cheveux / bain d’huile', emoji: '🫗', category: 'hair' },
  { id: 'leavein', label: 'Soin sans rinçage', emoji: '💧', category: 'hair' },
  { id: 'hairtreat', label: 'Cure / traitement (anti-chute, pousse…)', emoji: '🌱', category: 'hair' },
  { id: 'scalp', label: 'Soin / gommage du cuir chevelu', emoji: '🧽', category: 'hair' },
  { id: 'dryshampoo', label: 'Shampoing sec', emoji: '🌫️', category: 'hair' },
  { id: 'heatprot', label: 'Protection thermique', emoji: '🔥', category: 'hair' },
  { id: 'styling', label: 'Coiffant (gel, mousse, spray…)', emoji: '🎀', category: 'hair' },
  { id: 'otherhair', label: 'Autre soin cheveux', emoji: '💇', category: 'hair' },
]

export const stepById = (id?: string) => STEPS.find((s) => s.id === id)
export const stepsFor = (c: Category) => STEPS.filter((s) => s.category === c)
export const CATEGORY_EMOJI: Record<Category, string> = { skin: '🧴', teeth: '🪥', shower: '🚿', hair: '💆' }

/** Étape des soins par défaut (pour les données créées avant l'arrivée des étapes). */
export const DEFAULT_TASK_STEPS: Record<string, string> = {
  's-am-clean': 'cleanser', 's-am-cream': 'moisturizer', 's-am-spf': 'spf',
  's-pm-clean': 'cleanser', 's-pm-serum': 'serum', 's-pm-cream': 'moisturizer',
  't-am': 'toothpaste', 't-teeth': 'toothpaste', 't-pm': 'toothpaste', 't-floss': 'floss',
  'sh': 'showergel', 'h-shampoo': 'shampoo', 'h-mask': 'hairmask',
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const CATEGORY_RULES: [RegExp, Category][] = [
  [/dentifrice|toothpaste|tandpasta|zahnpasta|tooth|oral|dental|mouth|bain de bouche|fil dentaire|floss|interdent|brosse a dents|colgate|elmex|sensodyne|parodontax|meridol|listerine|eludril|curaprox|sonicare|signal|oral-b/, 'teeth'],
  [/shampo|apres-shampo|conditioner|cheveu|capillaire|hair|kerastase|olaplex|moroccanoil|klorane|elvive|fructis|gliss|pantene|furterer|ducray|dercos/, 'hair'],
  // un nettoyant visage passe avant « savon » (les catégories OBF listent souvent les deux)
  [/face ?clean|facial|visage|demaquill|micellaire|micellar|cleanser|reiniging|limpiador|gesichts/, 'skin'],
  [/gommage corps|body scrub|scrub corps|gel intime|intimate|lactacyd|saforelle|toilette intime|deodorant|rasage|razor|epilation|shaving/, 'shower'],
  [/gel douche|douchegel|shower|savon|soap|body wash|bain moussant|syndet|huile lavante|gel lavant|lavant corps/, 'shower'],
]

const STEP_RULES: [RegExp, string][] = [
  [/fil dentaire|floss|interdent|brossette|soft-?picks/, 'floss'],
  [/bain de bouche|mouthwash|mouth ?rinse|eludril|listerine/, 'mouthwash'],
  [/dentifrice|toothpaste|brosse a dents|toothbrush|colgate|elmex|sensodyne|parodontax|meridol/, 'toothpaste'],
  [/apres-?\s?shampo|conditioner/, 'conditioner'],
  [/shampo|shampoo/, 'shampoo'],
  [/serum (capillaire|cheveux?)|(capillaire|cheveux?) serum|hair serum|serum pointes|elixir cheveux/, 'hairserum'],
  [/huile (capillaire|cheveux?|de ricin|d.argan|de coco)|hair oil|bain d.huile|huile pointes/, 'hairoil'],
  [/sans rincage|leave-?in|creme coiffante|lait capillaire|spray demelant|demelant/, 'leavein'],
  [/anti-?chute|pousse|cure (capillaire|cheveux)|ampoule(s)? (capillaire|cheveux)|minoxidil|traitement (capillaire|cheveux)|hair growth|fortifiant cheveux/, 'hairtreat'],
  [/cuir chevelu|scalp|gommage (du )?cuir/, 'scalp'],
  [/shampoo(ing)? sec|dry shampoo/, 'dryshampoo'],
  [/protect(eur|ion) therm|heat protect|thermo/, 'heatprot'],
  [/gel coiffant|mousse coiffante|laque|hairspray|spray coiffant|cire coiffante|styling|pommade cheveux/, 'styling'],
  [/huile (pour le )?corps|huile seche|body oil|serum corps|body serum/, 'bodyoil'],
  [/vergetures|stretch ?marks|anti-?cellulite|minceur|fermete corps|draineur/, 'bodytreat'],
  [/decollete|\bcou\b|neck/, 'neck'],
  [/creme (pour les )?pieds|foot cream|soin des pieds|talons/, 'feet'],
  [/ongles|vernis a ongles|cuticule|nail/, 'nails'],
  [/autobronzant|self-?tan|bronzing/, 'selftan'],
  [/masque.*(cheveu|capillaire)|hair ?mask|olaplex|moroccanoil|elixir ultime|soin capillaire|bond/, 'hairmask'],
  [/gommage corps|body scrub|scrub corps|exfoliant corps/, 'bodyscrub'],
  [/gel intime|intimate|lactacyd|saforelle|toilette intime|hygiene intime/, 'intimate'],
  [/deodorant|\bdeo\b|anti-?transpirant/, 'deodorant'],
  [/rasage|razor|shaving|epilation|\bcire\b|gillette/, 'shaving'],
  [/gel douche|douche|shower|savon|soap|body wash|syndet|huile lavante|gel lavant/, 'showergel'],
  [/solaire|spf|sunscreen|\bsun\b|anthelios|photoderm|uvmune|bariesun|ombrelle|relief sun|capital soleil|unseen/, 'spf'],
  [/creme (pour le )?corps|lait (pour le )?corps|lait corporel|body (lotion|cream|butter|milk)|beurre (de karite|corporel)|baume corps|soin du corps|hydratant corps/, 'body'],
  [/creme (pour les )?mains|hand cream|handcreme|crema manos|soin des mains/, 'hands'],
  [/contour (des )?yeux|eye ?cream|\beyes?\b/, 'eyes'],
  [/levres|\blip\b|\blips\b|labello|baume a levres/, 'lips'],
  [/exfoli|peeling|\baha\b|\bbha\b|glycolic|salicylic|acide salicylique|acide glycolique/, 'exfoliant'],
  [/tonique|toner|lotion tonique|essence/, 'toner'],
  [/moisturi|creme hydratante|gel-creme|hydratant visage/, 'moisturizer'],
  [/serum|ampoule|booster|concentrate|niacinamide|retinol|vitamin|vitamine c|hyaluron|huile prodigieuse|effaclar duo|azelaic|caffeine|arbutin/, 'serum'],
  [/demaquill|sensibio|sebium h2o|micellaire|micellar|make-?up remover|makeup remover|remover|huile nettoyante|cleansing (oil|balm|water)|take the day off|desmaquill|abschmink/, 'makeup'],
  [/nettoyant|cleanser|cleansing|gel moussant|moussant|schuimend|reinig|limpiador|lavante|mousse/, 'cleanser'],
  [/masque|mask|sleeping/, 'facemask'],
  [/creme|baume|lotion|hydrat|cream|cicaplast|cicalfate|lait/, 'moisturizer'],
]

export function inferCategory(...texts: (string | undefined)[]): Category {
  const h = norm(texts.filter(Boolean).join(' '))
  return CATEGORY_RULES.find(([r]) => r.test(h))?.[1] ?? 'skin'
}

/** Devine l'étape d'un produit à partir de son nom (et éventuellement de ses catégories). */
export function inferStep(category: Category, ...texts: (string | undefined)[]): string | undefined {
  const h = norm(texts.filter(Boolean).join(' '))
  return STEP_RULES.find(([r, id]) => stepById(id)?.category === category && r.test(h))?.[1]
}
