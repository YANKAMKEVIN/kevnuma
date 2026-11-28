/**
 * L'archipel : 6 îles de 8 étapes, de la grande section/CP au CM2.
 * La 8e étape de chaque île est le « trésor » qui mélange toute l'île.
 */
import type { Classe } from './skills';

export type CreatureId =
  | 'hippocampe' | 'poisson-clown' | 'tortue-marine' | 'pieuvre' | 'meduse' | 'raie'
  | 'dauphin' | 'baleine' | 'poisson-lune' | 'bernard-ermite' | 'narval' | 'poisson-lanterne';

export interface Step {
  /** Numéro global, à partir de 1. */
  readonly n: number;
  readonly ile: number;
  readonly titre: string;
  readonly skills: readonly string[];
  readonly tresor: boolean;
  /** Créature offerte à la première réussite. */
  readonly creature?: CreatureId;
}

export interface Ile {
  readonly n: number;
  readonly nom: string;
  readonly classe: Classe;
  readonly resume: string;
}

export const ILES: readonly Ile[] = [
  { n: 1, nom: 'Île aux Coquillages', classe: 'CP', resume: 'Compter, ajouter et enlever jusqu’à 10, puis jusqu’à 20.' },
  { n: 2, nom: 'Récif des Dizaines', classe: 'CP', resume: 'Les dizaines, les nombres jusqu’à 100 et le passage de la dizaine.' },
  { n: 3, nom: 'Volcan des Calculs', classe: 'CE1', resume: 'Les nombres jusqu’à 1 000, le calcul à deux chiffres, les premières tables.' },
  { n: 4, nom: 'Jungle des Tables', classe: 'CE2', resume: 'Toutes les tables de multiplication et les grands calculs.' },
  { n: 5, nom: 'Phare des Partages', classe: 'CM1', resume: 'Grands nombres, multiplication posée, division et fractions.' },
  { n: 6, nom: 'Observatoire des Décimaux', classe: 'CM2', resume: 'Fractions, nombres décimaux et proportionnalité.' },
];

type Def = readonly [titre: string, skills: readonly string[], creature?: CreatureId];

const DEFS: readonly (readonly Def[])[] = [
  [
    ['Compter jusqu’à 10', ['denombrer10']],
    ['Les amoureux de 10', ['complement10']],
    ['Ajouter', ['add10']],
    ['Enlever', ['sous10'], 'hippocampe'],
    ['Compter jusqu’à 20', ['denombrer20']],
    ['Avant, après', ['suite20']],
    ['Plus grand, plus petit', ['comparer20']],
    ['Le trésor des coquillages', ['denombrer10', 'complement10', 'add10', 'sous10', 'denombrer20', 'comparer20'], 'poisson-clown'],
  ],
  [
    ['Dizaines et unités', ['dizaines']],
    ['Lire les nombres', ['lire100']],
    ['Ajouter jusqu’à 20', ['add20']],
    ['Enlever jusqu’à 20', ['sous20'], 'tortue-marine'],
    ['Doubles et moitiés', ['doubles']],
    ['La droite des nombres', ['droite100']],
    ['Ranger les nombres', ['comparer100', 'suite100']],
    ['Le trésor du récif', ['dizaines', 'lire100', 'add20', 'sous20', 'doubles', 'droite100', 'comparer100'], 'pieuvre'],
  ],
  [
    ['Jusqu’à 1 000', ['centaines']],
    ['Comparer et placer', ['comparer1000', 'droite1000']],
    ['Additions à deux chiffres', ['add2ch']],
    ['Soustractions à deux chiffres', ['sous2ch'], 'meduse'],
    ['Compléments à 100', ['complement100']],
    ['Tables de 2, 5 et 10', ['tables2510']],
    ['Petits problèmes', ['probAdd']],
    ['Le trésor du volcan', ['centaines', 'comparer1000', 'add2ch', 'sous2ch', 'complement100', 'tables2510', 'probAdd'], 'raie'],
  ],
  [
    ['Tables de 3 et 4', ['tables34']],
    ['Tables de 6 et 7', ['tables67']],
    ['Tables de 8 et 9', ['tables89']],
    ['Toutes les tables', ['tablesToutes'], 'dauphin'],
    ['Fois 10, fois 100', ['fois10']],
    ['Grands calculs', ['add3ch', 'sous3ch']],
    ['Problèmes de multiplication', ['probMult']],
    ['Le trésor de la jungle', ['tablesToutes', 'fois10', 'add3ch', 'sous3ch', 'probMult'], 'baleine'],
  ],
  [
    ['Grands nombres', ['grandsNombres']],
    ['Multiplication posée', ['multPosee']],
    ['Partager', ['division']],
    ['Division avec reste', ['divisionReste'], 'poisson-lune'],
    ['Les multiples', ['multiples']],
    ['Les fractions', ['fractionLire']],
    ['Problèmes de partage', ['probDiv']],
    ['Le trésor du phare', ['grandsNombres', 'multPosee', 'division', 'divisionReste', 'multiples', 'fractionLire', 'probDiv'], 'bernard-ermite'],
  ],
  [
    ['Fraction d’une quantité', ['fractionQuantite']],
    ['Comparer des fractions', ['fractionComparer']],
    ['Les décimaux', ['decimauxLire']],
    ['Comparer des décimaux', ['decimauxComparer'], 'narval'],
    ['Calculer avec les décimaux', ['decimauxAdd']],
    ['× 10 et ÷ 10', ['decimal10']],
    ['Proportionnalité', ['proportionnalite', 'probEtapes']],
    ['Le grand trésor des étoiles', ['fractionQuantite', 'fractionComparer', 'decimauxLire', 'decimauxComparer', 'decimauxAdd', 'decimal10', 'proportionnalite', 'probEtapes'], 'poisson-lanterne'],
  ],
];

export const STEPS: readonly Step[] = DEFS.flatMap((defs, i) =>
  defs.map(([titre, skills, creature], j): Step => ({
    n: i * 8 + j + 1,
    ile: i + 1,
    titre,
    skills,
    tresor: j === 7,
    ...(creature ? { creature } : {}),
  })),
);

export const CREATURES: readonly CreatureId[] = STEPS.flatMap((s) => (s.creature ? [s.creature] : []));

export const CREATURE_NOMS: Readonly<Record<CreatureId, string>> = {
  hippocampe: 'Hippocampe',
  'poisson-clown': 'Poisson-clown',
  'tortue-marine': 'Tortue marine',
  pieuvre: 'Pieuvre',
  meduse: 'Méduse',
  raie: 'Raie',
  dauphin: 'Dauphin',
  baleine: 'Baleine',
  'poisson-lune': 'Poisson-lune',
  'bernard-ermite': 'Bernard-l’ermite',
  narval: 'Narval',
  'poisson-lanterne': 'Poisson-lanterne',
};

export function step(n: number): Step {
  const s = STEPS[n - 1];
  if (!s) throw new Error(`Étape inconnue : ${n}`);
  return s;
}

export function stepsOf(ile: number): readonly Step[] {
  return STEPS.filter((s) => s.ile === ile);
}

/** Première étape proposée selon la classe de l'enfant. */
export const START_STEP: Readonly<Record<Classe, number>> = { CP: 1, CE1: 9, CE2: 25, CM1: 33, CM2: 41 };
