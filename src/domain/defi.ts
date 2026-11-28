/**
 * Défi des tables : un maximum de bonnes réponses en 60 secondes, ou bien
 * 20 calculs sans chronomètre (réglage parent). Pas de second essai : on
 * montre la bonne réponse et on enchaîne.
 */
import { createRng, type Rng } from './rng';

export interface DefiSet {
  readonly id: string;
  readonly label: string;
  readonly tables: readonly number[];
}

export const DEFI_SETS: readonly DefiSet[] = [
  { id: '2-5-10', label: 'Tables de 2, 5 et 10', tables: [2, 5, 10] },
  { id: '3-4', label: 'Tables de 3 et 4', tables: [3, 4] },
  { id: '6-7', label: 'Tables de 6 et 7', tables: [6, 7] },
  { id: '8-9', label: 'Tables de 8 et 9', tables: [8, 9] },
  { id: 'toutes', label: 'Toutes les tables', tables: [2, 3, 4, 5, 6, 7, 8, 9] },
];

export const DEFI_SECONDS = 60;
export const DEFI_COUNT = 20;

export interface Question {
  readonly a: number;
  readonly b: number;
  readonly answer: number;
}

export interface Defi {
  readonly set: DefiSet;
  readonly rng: Rng;
  readonly current: Question;
  readonly correct: number;
  readonly answered: number;
  readonly mistakes: readonly Question[];
}

function question(rng: Rng, set: DefiSet, previous?: Question): Question {
  for (;;) {
    const t = rng.pick(set.tables);
    const k = 2 + rng.int(9);
    const [a, b] = rng.next() < 0.5 ? [t, k] : [k, t];
    if (!previous || previous.a !== a || previous.b !== b) return { a, b, answer: a * b };
  }
}

export function defiSet(id: string): DefiSet {
  return DEFI_SETS.find((s) => s.id === id) ?? DEFI_SETS[0]!;
}

export function startDefi(setId: string, seed: number): Defi {
  const set = defiSet(setId);
  const rng = createRng(seed);
  return { set, rng, current: question(rng, set), correct: 0, answered: 0, mistakes: [] };
}

export function answerDefi(d: Defi, given: number): { defi: Defi; ok: boolean } {
  const ok = given === d.current.answer;
  return {
    ok,
    defi: {
      ...d,
      current: question(d.rng, d.set, d.current),
      correct: d.correct + (ok ? 1 : 0),
      answered: d.answered + 1,
      mistakes: ok ? d.mistakes : [...d.mistakes, d.current],
    },
  };
}

/** Médailles du défi chronométré. */
export function medal(correct: number): 'or' | 'argent' | 'bronze' | null {
  if (correct >= 25) return 'or';
  if (correct >= 15) return 'argent';
  if (correct >= 8) return 'bronze';
  return null;
}
