/** Barrière parentale : un calcul qu'un enfant de 5-10 ans ne fait pas de tête en quelques secondes. */
import type { Rng } from '../../domain/rng';

export interface Gate {
  readonly a: number;
  readonly b: number;
  readonly answer: number;
}

export function makeGate(rng: Rng): Gate {
  const a = 13 + rng.int(17);
  const b = 4 + rng.int(6);
  return { a, b, answer: a * b };
}

export function checkGate(g: Gate, input: string): boolean {
  return /^\d{1,4}$/.test(input) && Number(input) === g.answer;
}
