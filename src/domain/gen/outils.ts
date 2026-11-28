/**
 * Outils communs aux générateurs : tirages bornés, distracteurs plausibles.
 */
import { fmt } from '../format';
import type { Rng } from '../rng';
import type { Draft, Level, ObjetId } from '../types';
import { OBJETS } from '../types';

export type Generator = (rng: Rng, level: Level) => Draft;

/** Entier dans [min, max] (inclus). */
export function between(rng: Rng, min: number, max: number): number {
  return min + rng.int(max - min + 1);
}

type Range = readonly [number, number];

/** Entier tiré dans l'intervalle correspondant au niveau. */
export function betweenBy(rng: Rng, level: Level, ranges: readonly [Range, Range, Range]): number {
  const [min, max] = ranges[level];
  return between(rng, min, max);
}

/** Choisit une valeur selon le niveau. */
export function byLevel<T>(level: Level, values: readonly [T, T, T]): T {
  return values[level];
}

/**
 * Distracteurs numériques : erreurs typiques fournies d'abord (si valides),
 * puis voisins proches. Jamais la bonne réponse, jamais en dessous de `min`.
 */
export function numDistractors(
  rng: Rng,
  answer: number,
  typical: readonly number[] = [],
  opts: { min?: number; max?: number; spread?: number; decimals?: number } = {},
): string[] {
  const { min = 0, max = Infinity, spread = 3, decimals } = opts;
  const out: string[] = [];
  const target = fmt(answer, decimals);
  const push = (n: number): void => {
    if (!Number.isFinite(n) || n < min || n > max) return;
    const s = fmt(n, decimals);
    if (s !== target && !out.includes(s)) out.push(s);
  };
  typical.forEach(push);
  const unit = decimals ? 10 ** -decimals : 1;
  for (let tries = 0; out.length < 5 && tries < 60; tries++) {
    const delta = (1 + rng.int(spread)) * (rng.next() < 0.5 ? -1 : 1);
    push(Math.round((answer + delta * unit) / unit) * unit);
  }
  return out;
}

export function objet(rng: Rng): ObjetId {
  return rng.pick(OBJETS);
}

/** Nom d'objet pour les consignes : « coquillages », etc. */
export const OBJET_NOMS: Readonly<Record<ObjetId, readonly [string, string]>> = {
  coquillage: ['coquillage', 'coquillages'],
  poisson: ['poisson', 'poissons'],
  etoile: ['étoile de mer', 'étoiles de mer'],
  crabe: ['crabe', 'crabes'],
  perle: ['perle', 'perles'],
  tortue: ['tortue', 'tortues'],
  bouee: ['bouée', 'bouées'],
  ancre: ['ancre', 'ancres'],
};

export const FEMININ: ReadonlySet<ObjetId> = new Set(['etoile', 'perle', 'tortue', 'bouee', 'ancre']);

export function nomObjet(o: ObjetId, n: number): string {
  const [s, p] = OBJET_NOMS[o];
  return n > 1 ? p : s;
}

/** Décompose une liste de nombres en paquets de 5 (lecture rapide). */
export function paquets(n: number, size = 5): number[] {
  const out: number[] = [];
  let r = n;
  while (r > 0) {
    out.push(Math.min(size, r));
    r -= size;
  }
  return out;
}
