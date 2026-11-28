/**
 * Catalogue des compétences (une compétence = un générateur d'exercices).
 */
import * as C from './gen/calcul';
import * as D from './gen/decimaux';
import * as F from './gen/fractions';
import * as N from './gen/numeration';
import type { Generator } from './gen/outils';
import * as P from './gen/problemes';
import { tables } from './gen/tables';
import type { Domaine } from './types';

export type Classe = 'CP' | 'CE1' | 'CE2' | 'CM1' | 'CM2';
export const CLASSES: readonly Classe[] = ['CP', 'CE1', 'CE2', 'CM1', 'CM2'];

export interface Skill {
  readonly id: string;
  /** Intitulé pour l'espace parent (programme). */
  readonly label: string;
  readonly domaine: Domaine;
  readonly classe: Classe;
  readonly gen: Generator;
}

const s = (id: string, label: string, domaine: Domaine, classe: Classe, gen: Generator): Skill => ({ id, label, domaine, classe, gen });

export const SKILLS: readonly Skill[] = [
  s('denombrer10', 'Dénombrer jusqu’à 10', 'nombres', 'CP', N.denombrer10),
  s('denombrer20', 'Dénombrer jusqu’à 20 (cadres à dix)', 'nombres', 'CP', N.denombrer20),
  s('suite20', 'Suite des nombres jusqu’à 20', 'nombres', 'CP', N.suite(20)),
  s('comparer20', 'Comparer des nombres jusqu’à 20', 'nombres', 'CP', N.comparer(20)),
  s('complement10', 'Compléments à 10', 'calcul', 'CP', C.complement(10)),
  s('add10', 'Additions jusqu’à 10', 'calcul', 'CP', C.add10),
  s('sous10', 'Soustractions jusqu’à 10', 'calcul', 'CP', C.sous10),
  s('dizaines', 'Dizaines et unités', 'nombres', 'CP', N.dizainesUnites),
  s('lire100', 'Lire et écrire les nombres jusqu’à 100', 'nombres', 'CP', N.lireNombres(100)),
  s('add20', 'Additions jusqu’à 20 (passer la dizaine)', 'calcul', 'CP', C.add20),
  s('sous20', 'Soustractions jusqu’à 20', 'calcul', 'CP', C.sous20),
  s('doubles', 'Doubles et moitiés', 'calcul', 'CE1', C.doublesMoities),
  s('droite100', 'Droite graduée jusqu’à 100', 'nombres', 'CE1', N.droite(100, 1)),
  s('comparer100', 'Comparer des nombres jusqu’à 100', 'nombres', 'CE1', N.comparer(100)),
  s('suite100', 'Suite des nombres jusqu’à 100', 'nombres', 'CE1', N.suite(100)),
  s('centaines', 'Centaines, dizaines, unités', 'nombres', 'CE1', N.centaines),
  s('comparer1000', 'Comparer des nombres jusqu’à 1 000', 'nombres', 'CE1', N.comparer(1000)),
  s('droite1000', 'Droite graduée jusqu’à 1 000', 'nombres', 'CE1', N.droite(1000, 10)),
  s('add2ch', 'Additions de nombres à deux chiffres', 'calcul', 'CE1', C.add2ch),
  s('sous2ch', 'Soustractions de nombres à deux chiffres', 'calcul', 'CE1', C.sous2ch),
  s('complement100', 'Compléments à 100', 'calcul', 'CE1', C.complement(100)),
  s('tables2510', 'Tables de 2, 5 et 10', 'tables', 'CE1', tables([2, 5, 10])),
  s('probAdd', 'Problèmes additifs et soustractifs', 'problemes', 'CE1', P.probAdd),
  s('tables34', 'Tables de 3 et 4', 'tables', 'CE2', tables([3, 4])),
  s('tables67', 'Tables de 6 et 7', 'tables', 'CE2', tables([6, 7])),
  s('tables89', 'Tables de 8 et 9', 'tables', 'CE2', tables([8, 9])),
  s('tablesToutes', 'Toutes les tables de 2 à 9', 'tables', 'CE2', tables([2, 3, 4, 5, 6, 7, 8, 9])),
  s('fois10', 'Multiplier par 10, 100, 1 000', 'calcul', 'CE2', C.fois10),
  s('add3ch', 'Additions de grands nombres', 'calcul', 'CE2', C.add3ch),
  s('sous3ch', 'Soustractions de grands nombres', 'calcul', 'CE2', C.sous3ch),
  s('probMult', 'Problèmes multiplicatifs', 'problemes', 'CE2', P.probMult),
  s('grandsNombres', 'Grands nombres (jusqu’au million)', 'nombres', 'CM1', N.grandsNombres),
  s('multPosee', 'Multiplication posée', 'calcul', 'CM1', C.multPosee),
  s('division', 'Division (partage)', 'calcul', 'CM1', C.division),
  s('divisionReste', 'Division avec reste', 'calcul', 'CM1', C.divisionReste),
  s('multiples', 'Multiples', 'calcul', 'CM1', C.multiples),
  s('fractionLire', 'Lire une fraction', 'fractions', 'CM1', F.fractionLire),
  s('probDiv', 'Problèmes de partage et de groupement', 'problemes', 'CM1', P.probDiv),
  s('fractionQuantite', 'Fraction d’une quantité', 'fractions', 'CM2', F.fractionQuantite),
  s('fractionComparer', 'Comparer des fractions', 'fractions', 'CM2', F.fractionComparer),
  s('decimauxLire', 'Lire et placer les décimaux', 'decimaux', 'CM2', D.decimauxLire),
  s('decimauxComparer', 'Comparer des décimaux', 'decimaux', 'CM2', D.decimauxComparer),
  s('decimauxAdd', 'Additionner et soustraire des décimaux', 'decimaux', 'CM2', D.decimauxAdd),
  s('decimal10', 'Décimaux × 10, 100, 1 000 et ÷ 10', 'decimaux', 'CM2', D.decimal10),
  s('proportionnalite', 'Proportionnalité et pourcentages', 'problemes', 'CM2', D.proportionnalite),
  s('probEtapes', 'Problèmes à deux étapes', 'problemes', 'CM2', P.probEtapes),
];

const BY_ID: ReadonlyMap<string, Skill> = new Map(SKILLS.map((k) => [k.id, k]));

export function skill(id: string): Skill {
  const k = BY_ID.get(id);
  if (!k) throw new Error(`Compétence inconnue : ${id}`);
  return k;
}

export function hasSkill(id: string): boolean {
  return BY_ID.has(id);
}

export const DOMAINES: readonly { readonly id: Domaine; readonly label: string }[] = [
  { id: 'nombres', label: 'Nombres' },
  { id: 'calcul', label: 'Calcul' },
  { id: 'tables', label: 'Tables' },
  { id: 'problemes', label: 'Problèmes' },
  { id: 'fractions', label: 'Fractions' },
  { id: 'decimaux', label: 'Décimaux' },
];
