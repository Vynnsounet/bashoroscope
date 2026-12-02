import { inferStep } from './steps'
import type { Category } from './types'

/**
 * Catalogue intégré de produits courants : recherche instantanée, sans connexion.
 * Format : « Marque | Nom | catégorie | problématiques »
 * catégorie : s = visage/corps, t = dents, d = douche, h = cheveux
 * problématiques (suggestions modifiables) : B boutons, N points noirs, R rougeurs, S sécheresse, G brillance,
 * T taches, W rides, E teint terne, P pores dilatés, C cernes, I irritation, X cicatrices
 */
const RAW = `
CeraVe|Gel moussant nettoyant|s|BGN
CeraVe|Crème lavante hydratante|s|SI
CeraVe|Crème hydratante|s|SI
CeraVe|Lotion hydratante visage SPF 30|s|S
CeraVe|Sérum acide hyaluronique|s|S
CeraVe|Sérum vitamine C|s|ET
CeraVe|Sérum rétinol|s|WX
CeraVe|Gel nettoyant anti-imperfections|s|BN
CeraVe|Lait nettoyant hydratant|s|S
La Roche-Posay|Effaclar Gel moussant purifiant|s|BGN
La Roche-Posay|Effaclar Duo+|s|BX
La Roche-Posay|Effaclar K+|s|BGP
La Roche-Posay|Effaclar Sérum ultra concentré|s|BGP
La Roche-Posay|Toleriane Fluide nettoyant|s|RI
La Roche-Posay|Toleriane Sensitive crème|s|RI
La Roche-Posay|Toleriane Ultra Fluide|s|RI
La Roche-Posay|Cicaplast Baume B5|s|IRX
La Roche-Posay|Cicaplast Gel B5|s|IR
La Roche-Posay|Hyalu B5 Sérum|s|WS
La Roche-Posay|Mela B3 Sérum|s|T
La Roche-Posay|Retinol B3 Sérum|s|WX
La Roche-Posay|Hydraphase Intense Crème|s|S
La Roche-Posay|Eau micellaire ultra peaux sensibles|s|I
La Roche-Posay|Anthelios UVMune 400 Fluide invisible SPF50+|s|T
La Roche-Posay|Anthelios Age Correct SPF50|s|WT
La Roche-Posay|Lipikar Baume AP+M|s|S
La Roche-Posay|Lipikar Syndet AP+|d|S
Bioderma|Sensibio H2O eau micellaire|s|IR
Bioderma|Sébium H2O eau micellaire|s|BGN
Bioderma|Sébium Gel moussant actif|s|BGN
Bioderma|Sébium Global|s|BN
Bioderma|Atoderm Crème|s|S
Bioderma|Atoderm Intensive Baume|s|SI
Bioderma|Atoderm Gel douche|d|S
Bioderma|Photoderm Max SPF50+|s|T
Bioderma|Cicabio Crème|s|IX
Bioderma|Hydrabio Gel-crème|s|S
Avène|Eau thermale spray|s|IR
Avène|Cicalfate+ crème réparatrice|s|IX
Avène|Cleanance Gel nettoyant|s|BGN
Avène|Cleanance Comedomed|s|BN
Avène|Tolérance Control baume|s|IRS
Avène|Hydrance Légère crème hydratante|s|S
Avène|Fluide solaire minéral SPF50+|s|T
Avène|XeraCalm A.D Huile lavante relipidante|d|S
Vichy|Minéral 89 Booster|s|S
Vichy|Normaderm Phytosolution gel nettoyant|s|BGN
Vichy|Aqualia Thermal crème légère|s|S
Vichy|Liftactiv Supreme crème|s|W
Vichy|Capital Soleil UV-Age SPF50+|s|TW
Uriage|Eau thermale|s|I
Uriage|Bariésun Fluide invisible SPF50+|s|T
Uriage|Hyséac Gel nettoyant|s|BGN
Uriage|Roséliane crème anti-rougeurs|s|R
Eucerin|DermoPure Triple Effect sérum|s|BN
Eucerin|Hyaluron-Filler crème de jour|s|W
Eucerin|Anti-Pigment crème de jour SPF30|s|T
Eucerin|UreaRepair Plus lotion 5%|s|S
Neutrogena|Hydro Boost gel-crème|s|S
Neutrogena|Hydro Boost gel nettoyant|s|S
Neutrogena|Visibly Clear gel nettoyant|s|BN
Neutrogena|Formule Norvégienne crème mains|s|S
Garnier|Eau micellaire tout-en-un Skin Active|s|G
Garnier|Skin Active Sérum Vitamine C|s|ET
Garnier|Pure Active gel nettoyant charbon|s|BNG
Garnier|Hydra Bomb masque tissu|s|S
Nivea|Soft crème hydratante|s|S
Nivea|Crème (boîte bleue)|s|S
Nivea|Eau micellaire|s|G
Nivea|Q10 crème de jour anti-rides|s|W
Nivea|Lait corps hydratation intense|s|S
Nivea|Gel douche Crème Soft|d|
Nivea|Labello Original|s|S
L'Oréal Paris|Revitalift Filler sérum acide hyaluronique|s|W
L'Oréal Paris|Hydra Genius gel hydratant|s|S
Nuxe|Huile Prodigieuse|s|S
Nuxe|Crème Fraîche de Beauté 48H|s|S
Nuxe|Rêve de Miel baume lèvres|s|S
Caudalie|Vinoperfect sérum éclat anti-taches|s|TE
Caudalie|Vinosource-Hydra sérum S.O.S désaltérant|s|S
Caudalie|Beauty Elixir|s|E
Clarins|Double Serum|s|W
Embryolisse|Lait-Crème Concentré|s|S
Cetaphil|Lotion nettoyante douce|s|SI
Cetaphil|Crème hydratante visage|s|S
The Ordinary|Niacinamide 10% + Zinc 1%|s|BPGN
The Ordinary|Hyaluronic Acid 2% + B5|s|S
The Ordinary|Glycolic Acid 7% Toning Solution|s|ET
The Ordinary|Salicylic Acid 2% Solution|s|BN
The Ordinary|Retinol 0.5% in Squalane|s|WX
The Ordinary|Granactive Retinoid 2% Emulsion|s|W
The Ordinary|Azelaic Acid Suspension 10%|s|BRT
The Ordinary|Natural Moisturizing Factors + HA|s|S
The Ordinary|Squalane Cleanser|s|S
The Ordinary|Ascorbyl Glucoside Solution 12%|s|ET
The Ordinary|AHA 30% + BHA 2% Peeling Solution|s|ENP
The Ordinary|Alpha Arbutin 2% + HA|s|T
The Ordinary|Caffeine Solution 5% + EGCG|s|C
Paula's Choice|Skin Perfecting 2% BHA Liquid Exfoliant|s|BNP
Paula's Choice|10% Niacinamide Booster|s|PT
Paula's Choice|C15 Super Booster|s|ET
COSRX|Advanced Snail 96 Mucin Power Essence|s|SX
COSRX|Low pH Good Morning Gel Cleanser|s|BG
COSRX|BHA Blackhead Power Liquid|s|N
COSRX|Acne Pimple Master Patch|s|B
COSRX|Aloe Soothing Sun Cream SPF50+|s|I
Beauty of Joseon|Relief Sun Rice + Probiotics SPF50+|s|T
Beauty of Joseon|Glow Serum Propolis + Niacinamide|s|BE
Beauty of Joseon|Dynasty Cream|s|S
Anua|Heartleaf 77% Soothing Toner|s|RI
Anua|Heartleaf Pore Control Cleansing Oil|s|NP
Round Lab|1025 Dokdo Toner|s|S
Round Lab|Birch Juice Moisturizing Sun Cream|s|T
Isntree|Hyaluronic Acid Toner|s|S
Skin1004|Madagascar Centella Ampoule|s|IRX
Skin1004|Madagascar Centella Light Cleansing Oil|s|N
Laneige|Lip Sleeping Mask|s|S
Laneige|Water Sleeping Mask|s|S
Innisfree|Green Tea Seed Hyaluronic Serum|s|S
Klairs|Supple Preparation Facial Toner|s|S
Klairs|Freshly Juiced Vitamin Drop|s|ET
Biore|UV Aqua Rich Watery Essence SPF50+|s|T
Supergoop|Unseen Sunscreen SPF40|s|T
Kiehl's|Ultra Facial Cream|s|S
Kiehl's|Midnight Recovery Concentrate|s|E
Clinique|Moisture Surge 72-Hour Auto-Replenishing Hydrator|s|S
Clinique|Take The Day Off Cleansing Balm|s|
Estée Lauder|Advanced Night Repair|s|W
Lancôme|Advanced Génifique|s|WE
Shiseido|Ultimune|s|W
SK-II|Facial Treatment Essence|s|E
Dove|Gel douche Soin Nourrissant|d|S
Le Petit Marseillais|Gel douche Fleur d'Oranger|d|
Sanex|Gel douche Zero% peau normale|d|I
Roger & Gallet|Gel douche Bois d'Orange|d|
La Roche-Posay|Lipikar Gel lavant AP+|d|S
Colgate|Total Original dentifrice|t|
Colgate|Max White dentifrice|t|
Colgate|Protection Caries dentifrice|t|
Elmex|Protection Caries dentifrice|t|
Elmex|Sensitive dentifrice|t|
Sensodyne|Répare & Protège dentifrice|t|
Sensodyne|Blancheur dentifrice|t|
Signal|Integral 8 dentifrice|t|
Signal|White Now dentifrice|t|
Oral-B|Pro-Expert dentifrice|t|
Oral-B|3D White dentifrice|t|
Meridol|Protection Gencives dentifrice|t|
Meridol|Bain de bouche|t|
Parodontax|Dentifrice gencives|t|
Listerine|Cool Mint bain de bouche|t|
Listerine|Total Care bain de bouche|t|
Eludril|Classic bain de bouche|t|
Curaprox|Brosse à dents CS 5460 Ultra Soft|t|
Philips Sonicare|ProtectiveClean 4100 brosse à dents électrique|t|
Oral-B|Pro 3 brosse à dents électrique|t|
Oral-B|Super Floss fil dentaire|t|
GUM|Soft-Picks Advanced|t|
TePe|Brossettes interdentaires|t|
Marvis|Classic Strong Mint dentifrice|t|
Head & Shoulders|Shampoing antipelliculaire Classic Clean|h|
Klorane|Shampoing sec à l'avoine|h|
Klorane|Shampoing à l'ortie (cheveux gras)|h|
Garnier Fructis|Hair Food Aloé Vera shampoing|h|
L'Oréal Paris Elvive|Huile Extraordinaire shampoing|h|
L'Oréal Paris Elvive|Dream Lengths shampoing|h|
L'Oréal Paris Elvive|Total Repair 5 masque|h|
L'Oréal Paris Elvive|Hydra Hyaluronic shampoing|h|
Dove|Nutritive Solutions Réparation Intense shampoing|h|
Pantene Pro-V|Réparation & Protection shampoing|h|
Schwarzkopf|Gliss Kur Ultimate Repair shampoing|h|
Kérastase|Nutritive Bain Satin|h|
Kérastase|Elixir Ultime L'Huile Originale|h|
Kérastase|Résistance Masque Force Architecte|h|
Olaplex|N°3 Hair Perfector|h|
Olaplex|N°4 Bond Maintenance Shampoo|h|
Olaplex|N°5 Bond Maintenance Conditioner|h|
Moroccanoil|Treatment Original|h|
René Furterer|Karité Nutri masque nutrition intense|h|
Ducray|Kelual DS shampoing|h|
Vichy|Dercos shampoing anti-pelliculaire DS|h|
Cantu|Shea Butter Leave-In Conditioning Repair Cream|h|
|Nettoyant visage|s|
|Eau micellaire|s|
|Huile nettoyante|s|
|Tonique|s|
|Exfoliant AHA/BHA|s|
|Sérum vitamine C|s|ET
|Sérum niacinamide|s|BP
|Sérum acide hyaluronique|s|S
|Rétinol|s|WX
|Crème hydratante visage|s|S
|Contour des yeux|s|C
|Protection solaire SPF50|s|T
|Masque visage|s|
|Baume à lèvres|s|S
|Patchs anti-boutons|s|B
|Crème mains|s|S
|Dentifrice|t|
|Bain de bouche|t|
|Fil dentaire|t|
|Brosse à dents électrique|t|
|Gel douche|d|
|Savon|d|
|Shampoing|h|
|Après-shampoing|h|
|Masque cheveux|h|
`

const CONCERN: Record<string, string> = { B: 'Boutons', N: 'Points noirs', R: 'Rougeurs', S: 'Sécheresse', G: 'Brillance', T: 'Taches', W: 'Rides', E: 'Teint terne', P: 'Pores dilatés', C: 'Cernes', I: 'Irritation', X: 'Cicatrices' }
const CAT: Record<string, Category> = { s: 'skin', t: 'teeth', d: 'shower', h: 'hair' }

export interface CatalogItem { id: string; brand: string; name: string; category: Category; step?: string; concerns: string[] }

export const CATALOG: CatalogItem[] = RAW.trim().split('\n').map((line, i) => {
  const [brand, name, cat, c] = line.split('|')
  const category = CAT[cat]
  return { id: `cat${i}`, brand: brand.trim(), name: name.trim(), category, step: inferStep(category, name, brand), concerns: [...(c ?? '')].map((k) => CONCERN[k]).filter(Boolean) }
})

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`]/g, ' ')

/** Recherche instantanée : tous les mots saisis doivent apparaître dans la marque ou le nom. */
export function searchCatalog(q: string, limit = 25): CatalogItem[] {
  const tokens = norm(q).split(/[\s\-,+]+/).filter(Boolean)
  if (!tokens.length || norm(q).trim().length < 2) return []
  return CATALOG
    .map((it) => {
      const hay = norm(`${it.brand} ${it.name}`)
      if (!tokens.every((t) => hay.includes(t))) return null
      const score = (norm(it.brand).startsWith(tokens[0]) ? 2 : 0) + (norm(it.name).startsWith(tokens[0]) ? 1 : 0)
      return { it, score }
    })
    .filter((x): x is { it: CatalogItem; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.it)
}
