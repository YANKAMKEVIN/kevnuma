/**
 * Fractions : lire une fraction d'une forme, comparer, prendre une fraction
 * d'une quantité.
 */
import type { Generator } from './outils';
import { between, byLevel, numDistractors, objet } from './outils';

export const fractionLire: Generator = (rng, level) => {
  const parts = rng.pick(byLevel(level, [[2, 3, 4], [3, 4, 5, 6, 8], [5, 6, 8, 10, 12]] as const));
  const shaded = between(rng, 1, parts - 1);
  const shape = level === 1 ? 'barre' : rng.pick(['disque', 'barre'] as const);
  const answer = `${shaded}/${parts}`;
  const distractors = [...new Set([`${parts - shaded}/${parts}`, `${shaded}/${parts - shaded}`, `${parts}/${shaded}`, `${shaded}/${parts + 1}`])].filter((d) => d !== answer);
  return {
    prompt: 'Quelle fraction est coloriée ?',
    visual: { kind: 'fraction', shape, parts, shaded },
    answer,
    distractors,
    modes: ['choix'],
    help: {
      text: `La forme est partagée en ${parts} parts égales (le nombre du bas) et ${shaded} part${shaded > 1 ? 's sont coloriées' : ' est coloriée'} (le nombre du haut) : ${shaded} sur ${parts}.`,
      visual: { kind: 'fraction', shape, parts, shaded },
    },
    key: `fl-${shaded}-${parts}-${shape}`,
  };
};

export const fractionComparer: Generator = (rng, level) => {
  const den = between(rng, 3, 10);
  let a: string;
  let b: string;
  let answer: '<' | '>' | '=';
  let help: string;
  if (level === 0) {
    const x = between(rng, 1, den);
    const y = between(rng, 1, den);
    a = `${x}/${den}`;
    b = `${y}/${den}`;
    answer = x < y ? '<' : x > y ? '>' : '=';
    help = `Même nombre de parts (${den}) : la fraction qui prend le plus de parts est la plus grande.`;
  } else if (level === 1) {
    const x = between(rng, 1, 2 * den);
    a = `${x}/${den}`;
    b = '1';
    answer = x < den ? '<' : x > den ? '>' : '=';
    help = `1 unité, c'est ${den}/${den}. ${a} est ${answer === '<' ? 'plus petit' : answer === '>' ? 'plus grand' : 'égal'} à 1.`;
  } else {
    const num = between(rng, 1, 4);
    const d1 = between(rng, num + 1, 9);
    const d2 = between(rng, num + 1, 9);
    a = `${num}/${d1}`;
    b = `${num}/${d2}`;
    answer = d1 > d2 ? '<' : d1 < d2 ? '>' : '=';
    help = 'Même nombre de parts prises : plus on coupe en morceaux nombreux, plus chaque morceau est petit.';
  }
  return {
    prompt: 'Quel signe faut-il ?',
    expression: `${a} ? ${b}`,
    answer,
    distractors: ['<', '>', '='].filter((s) => s !== answer),
    modes: ['signe'],
    help: { text: help },
    key: `fc-${a}-${b}`,
  };
};

export const fractionQuantite: Generator = (rng, level) => {
  const den = rng.pick(byLevel(level, [[2, 3, 4], [2, 3, 4, 5, 10], [3, 4, 5, 8, 10]] as const));
  const num = level === 2 ? between(rng, 2, den - 1) : 1;
  const part = between(rng, 2, level === 0 ? 5 : 10);
  const total = den * part;
  const answer = num * part;
  return {
    prompt: `Combien font ${num}/${den} de ${total} ?`,
    speech: `Combien font ${num === 1 ? 'un' : num} ${den === 2 ? 'demi' : den === 3 ? 'tiers' : den === 4 ? 'quart' : `${den}ième`}${num > 1 && den > 4 ? 's' : ''} de ${total} ?`,
    expression: `${num}/${den} de ${total} = ?`,
    visual: level === 0 && total <= 20 ? { kind: 'partage', total, parts: den, objet: objet(rng) } : undefined,
    answer: String(answer),
    distractors: numDistractors(rng, answer, [total - answer, part, total / num, answer + part], { min: 1 }),
    modes: level === 0 ? ['choix', 'clavier'] : ['clavier', 'choix'],
    help: { text: `On partage ${total} en ${den} parts égales : ${total} ÷ ${den} = ${part}. ${num > 1 ? `On en prend ${num} : ${num} × ${part} = ${answer}.` : `Une part, c'est ${part}.`}` },
    key: `fq-${num}-${den}-${total}`,
  };
};
