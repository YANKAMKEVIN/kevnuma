/**
 * Nombres décimaux (CM) : lire, placer, comparer, additionner, ×10 / ÷10,
 * et proportionnalité.
 */
import { fmt, round } from '../format';
import type { Generator } from './outils';
import { between, byLevel, numDistractors } from './outils';

export const decimauxLire: Generator = (rng, level) => {
  if (level === 1) {
    const min = between(rng, 0, 8);
    const target = round(min + between(rng, 1, 9) / 10, 1);
    return {
      prompt: 'Quel nombre est caché sous le drapeau ?',
      visual: { kind: 'droite', min, max: min + 1, step: 0.1, labels: [min, min + 0.5, min + 1], target, decimals: 1 },
      answer: fmt(target, 1),
      distractors: numDistractors(rng, target, [target + 0.1, target - 0.1, min + (target - min) / 10], { min: 0, decimals: 1, spread: 2 }),
      modes: ['choix', 'clavier'],
      help: { text: `Entre ${min} et ${min + 1}, il y a 10 graduations : chacune vaut un dixième (0,1). Le drapeau est sur ${fmt(target, 1)}.` },
      key: `dl-d-${target}`,
    };
  }
  const u = between(rng, 0, 15);
  const d = between(rng, 1, 9);
  const c = level === 2 ? between(rng, 0, 9) : 0;
  const value = round(u + d / 10 + c / 100, 2);
  const decimals = level === 2 ? 2 : 1;
  return {
    prompt: level === 2 ? `${u} unité${u > 1 ? 's' : ''}, ${d} dixième${d > 1 ? 's' : ''} et ${c} centième${c > 1 ? 's' : ''} : quel nombre ?` : `${u} unité${u > 1 ? 's' : ''} et ${d} dixième${d > 1 ? 's' : ''} : quel nombre ?`,
    expression: level === 2 ? `${u} + ${d}/10 + ${c}/100 = ?` : `${u} + ${d}/10 = ?`,
    answer: fmt(value, decimals),
    distractors: numDistractors(rng, value, [u + d / 100, round(u * 10 + d, 2), d + u / 10, value + 1], { min: 0, decimals, spread: 2 }),
    modes: ['choix', 'clavier'],
    help: { text: `La partie entière s'écrit avant la virgule, les dixièmes juste après${level === 2 ? ', puis les centièmes' : ''} : ${fmt(value, decimals)}.` },
    key: `dl-${value}`,
  };
};

export const decimauxComparer: Generator = (rng, level) => {
  const u = between(rng, 0, 20);
  const a = round(u + between(rng, 1, 9) / 10 + (level > 0 ? between(rng, 0, 9) / 100 : 0), 2);
  // Piège classique : 3,5 contre 3,45 (« 45 > 5 »).
  const b = level === 2 ? round(u + between(rng, 1, 9) / 10, 1) : round(a + between(rng, -15, 15) / (level === 0 ? 10 : 100), 2);
  const bb = b < 0 ? 0.5 : b;
  const answer = a < bb ? '<' : a > bb ? '>' : '=';
  return {
    prompt: 'Quel signe faut-il ?',
    expression: `${fmt(a)} ? ${fmt(bb)}`,
    answer,
    distractors: ['<', '>', '='].filter((s) => s !== answer),
    modes: ['signe'],
    help: { text: `Compare d'abord les parties entières, puis les dixièmes, puis les centièmes. Astuce : ajoute des zéros pour avoir autant de chiffres (${fmt(a, 2)} et ${fmt(bb, 2)}).` },
    key: `dc-${a}-${bb}`,
  };
};

export const decimauxAdd: Generator = (rng, level) => {
  const da = level === 2 ? 2 : 1;
  const a = round(between(rng, 1, 30) + between(rng, 1, 9) / 10 + (da === 2 ? between(rng, 1, 9) / 100 : 0), 2);
  const b = round(between(rng, 1, 20) + between(rng, 1, level === 0 ? 4 : 9) / 10, 1);
  const sub = level > 0 && rng.next() < 0.4 && a > b;
  const answer = round(sub ? a - b : a + b, 2);
  const wrong = round(sub ? a - b / 10 : a + b / 10, 2);
  return {
    prompt: 'Calcule.',
    expression: `${fmt(a)} ${sub ? '−' : '+'} ${fmt(b)} = ?`,
    answer: fmt(answer),
    distractors: numDistractors(rng, answer, [wrong, answer + 1, answer - 0.1, answer + 0.1], { min: 0, decimals: answer % 1 === 0 ? 0 : String(answer).split('.')[1]?.length ?? 1, spread: 3 }),
    modes: level === 0 ? ['choix', 'clavier'] : ['clavier', 'choix'],
    help: { text: `Aligne les virgules : unités sous unités, dixièmes sous dixièmes. ${fmt(a)} ${sub ? '−' : '+'} ${fmt(b)} = ${fmt(answer)}.` },
    key: `da-${a}-${b}-${sub}`,
  };
};

export const decimal10: Generator = (rng, level) => {
  const value = round(between(rng, 1, 99) / byLevel(level, [10, 10, 100] as const) + between(rng, 0, 9), 2);
  const factor = rng.pick(byLevel(level, [[10], [10, 100], [10, 100, 1000]] as const));
  const divide = level === 2 && rng.next() < 0.4;
  const answer = round(divide ? value / factor : value * factor, 5);
  return {
    prompt: 'Calcule de tête.',
    expression: `${fmt(value)} ${divide ? '÷' : '×'} ${fmt(factor)} = ?`,
    answer: fmt(answer),
    distractors: numDistractors(rng, answer, [round(divide ? value * factor : value / factor, 5), round(answer * 10, 5), round(answer / 10, 5)], { min: 0, spread: 2 }),
    modes: ['choix', 'clavier'],
    help: { text: `${divide ? 'Diviser' : 'Multiplier'} par ${fmt(factor)}, c'est décaler la virgule de ${String(factor).length - 1} rang${factor > 10 ? 's' : ''} vers la ${divide ? 'gauche' : 'droite'} : ${fmt(answer)}.` },
    key: `d10-${value}-${factor}-${divide}`,
  };
};

const ARTICLES = [
  ['cahiers', 'cahier'],
  ['crayons', 'crayon'],
  ['croissants', 'croissant'],
  ['billets de manège', 'billet de manège'],
  ['tickets de bus', 'ticket de bus'],
] as const;

export const proportionnalite: Generator = (rng, level) => {
  if (level === 2 && rng.next() < 0.5) {
    const pct = rng.pick([10, 25, 50, 20] as const);
    const total = between(rng, 2, 20) * (100 / pct >= 4 ? 4 : 2) * (pct === 10 || pct === 20 ? 5 : 1);
    const answer = (total * pct) / 100;
    return {
      prompt: `Combien font ${pct} % de ${total} ?`,
      expression: `${pct} % de ${total} = ?`,
      answer: fmt(answer),
      distractors: numDistractors(rng, answer, [total - answer, answer * 2, pct, answer + 1], { min: 0 }),
      modes: ['choix', 'clavier'],
      help: { text: `${pct} %, c'est ${pct} sur 100, soit ${pct === 50 ? 'la moitié' : pct === 25 ? 'le quart' : pct === 10 ? 'le dixième' : 'le cinquième'}. ${pct} % de ${total} = ${fmt(answer)}.` },
      key: `pct-${pct}-${total}`,
    };
  }
  const [plural] = rng.pick(ARTICLES);
  const unit = between(rng, 2, byLevel(level, [5, 9, 15] as const));
  const n1 = between(rng, 2, 5);
  let n2 = between(rng, 2, 10);
  if (n2 === n1) n2 += 1;
  const answer = n2 * unit;
  return {
    prompt: `${n1} ${plural} coûtent ${n1 * unit} €. Combien coûtent ${n2} ${plural} ?`,
    answer: String(answer),
    distractors: numDistractors(rng, answer, [n1 * unit + (n2 - n1), n2 * n1, answer + unit, answer - unit], { min: 1 }),
    modes: level === 0 ? ['choix', 'clavier'] : ['clavier', 'choix'],
    help: { text: `Cherche d'abord le prix d'un seul : ${n1 * unit} ÷ ${n1} = ${unit} €. Puis ${n2} × ${unit} = ${answer} €.` },
    key: `prop-${n1}-${n2}-${unit}`,
  };
};
