/**
 * Modèle des exercices. Un exercice est une donnée pure, produite par un
 * générateur à partir d'une graine : l'interface ne fait que l'afficher.
 */

/** Niveau de difficulté d'un générateur : 0 = guidé, 1 = standard, 2 = expert. */
export type Level = 0 | 1 | 2;

export type ObjetId = 'coquillage' | 'poisson' | 'etoile' | 'crabe' | 'perle' | 'tortue' | 'bouee' | 'ancre';
export const OBJETS: readonly ObjetId[] = ['coquillage', 'poisson', 'etoile', 'crabe', 'perle', 'tortue', 'bouee', 'ancre'];

/** Supports visuels, tous dessinés par le code (sauf les objets). */
export type Visual =
  /** Collection d'objets à dénombrer, éventuellement en paquets. */
  | { readonly kind: 'objets'; readonly objet: ObjetId; readonly groups: readonly number[]; readonly barres?: number }
  /** Matériel de numération : plaques de 100, barres de 10, cubes. */
  | { readonly kind: 'blocs'; readonly centaines: number; readonly dizaines: number; readonly unites: number }
  /** Cadres à dix (un ou deux), `filled` cases pleines, `added` cases d'une autre couleur. */
  | { readonly kind: 'cadre10'; readonly filled: number; readonly added?: number; readonly frames: 1 | 2 }
  /** Droite graduée : `labels` affichés, `target` marqué d'un drapeau. */
  | {
      readonly kind: 'droite';
      readonly min: number;
      readonly max: number;
      readonly step: number;
      readonly labels: readonly number[];
      readonly target: number;
      /** Nombre de décimales pour l'affichage des étiquettes. */
      readonly decimals?: number;
    }
  /** Fraction d'une forme. */
  | { readonly kind: 'fraction'; readonly shape: 'disque' | 'barre'; readonly parts: number; readonly shaded: number }
  /** Quadrillage rangées × colonnes (multiplication). */
  | { readonly kind: 'rangees'; readonly rows: number; readonly cols: number; readonly objet?: ObjetId }
  /** Partage de `total` objets en `parts` paquets (le reste à part). */
  | { readonly kind: 'partage'; readonly total: number; readonly parts: number; readonly objet: ObjetId };

/** Façon de répondre. */
export type Mode = 'choix' | 'clavier' | 'signe';

/** Domaines du programme (pour le suivi parent). */
export type Domaine = 'nombres' | 'calcul' | 'tables' | 'problemes' | 'fractions' | 'decimaux';

export interface Help {
  /** Explication courte, à lire à voix haute. */
  readonly text: string;
  readonly visual?: Visual | undefined;
}

/** Ce que produit un générateur. */
export interface Draft {
  /** Consigne affichée (courte). */
  readonly prompt: string;
  /** Version dite à voix haute (par défaut : la consigne). */
  readonly speech?: string | undefined;
  /** Calcul affiché en grand, avec « ? » pour l'inconnue (ex. « 7 + 3 = ? »). */
  readonly expression?: string | undefined;
  readonly visual?: Visual | undefined;
  /** Réponse canonique : « 12 », « 3,5 », « < », « 3/4 ». */
  readonly answer: string;
  /** Distracteurs plausibles (erreurs typiques), sans la bonne réponse. */
  readonly distractors: readonly string[];
  /** Modes possibles, le premier est préféré au niveau 0. */
  readonly modes: readonly Mode[];
  readonly help: Help;
  /** Clé de dédoublonnage dans une séance. */
  readonly key: string;
}

export interface Exercise extends Draft {
  readonly id: string;
  readonly skill: string;
  readonly level: Level;
  readonly mode: Mode;
  /** Réponses proposées (mode « choix » ou « signe »), mélangées. */
  readonly choices: readonly string[];
}
