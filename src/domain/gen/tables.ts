/**
 * Tables de multiplication : avec les rangées au début, puis de tête,
 * puis le facteur manquant.
 */
import type { Generator } from './outils';
import { between, numDistractors } from './outils';

export function tables(list: readonly number[]): Generator {
  return (rng, level) => {
    const t = rng.pick(list);
    const k = between(rng, 2, level === 0 ? 6 : 10);
    const [a, b] = rng.next() < 0.5 ? [t, k] : [k, t];
    const p = a * b;
    const help = {
      text: `${a} × ${b}, c'est ${b} fois ${a} : ${Array.from({ length: Math.min(b, 10) }, (_, i) => a * (i + 1)).join(', ')}. Donc ${p}.`,
      visual: p <= 60 ? { kind: 'rangees' as const, rows: b, cols: a } : undefined,
    };
    if (level === 2 && rng.next() < 0.45) {
      return {
        prompt: 'Quel nombre manque ?',
        expression: `${a} × ? = ${p}`,
        answer: String(b),
        distractors: numDistractors(rng, b, [b + 1, b - 1, p - a, a], { min: 1, max: 12 }),
        modes: ['clavier', 'choix'],
        help: { text: `Dans la table de ${a}, quel nombre donne ${p} ? ${a} × ${b} = ${p}.` },
        key: `tab-m-${a}-${b}`,
      };
    }
    return {
      prompt: level === 0 ? 'Combien de cases en tout ?' : 'Calcule.',
      speech: `${a} fois ${b} ?`,
      expression: `${a} × ${b} = ?`,
      visual: level === 0 ? { kind: 'rangees', rows: b, cols: a } : undefined,
      answer: String(p),
      distractors: numDistractors(rng, p, [a * (b + 1), a * (b - 1), (a + 1) * b, a + b, Number(String(p).split('').reverse().join(''))], { min: 1 }),
      modes: level === 2 ? ['clavier', 'choix'] : ['choix', 'clavier'],
      help,
      key: `tab-${Math.min(a, b)}-${Math.max(a, b)}`,
    };
  };
}
