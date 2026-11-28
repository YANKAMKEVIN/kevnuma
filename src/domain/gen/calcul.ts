/**
 * Générateurs « calcul » : additions, soustractions, compléments, doubles,
 * multiplications et divisions (hors tables).
 */
import { fmt } from '../format';
import type { Rng } from '../rng';
import type { Draft, Level } from '../types';
import { between, betweenBy, byLevel, type Generator, numDistractors, objet, paquets } from './outils';

/** Erreur de retenue typique : on « oublie » la retenue dans les dizaines. */
function sansRetenue(a: number, b: number): number {
  const da = String(a).split('').reverse();
  const db = String(b).split('').reverse();
  let out = '';
  for (let i = 0; i < Math.max(da.length, db.length); i++) out = String((Number(da[i] ?? 0) + Number(db[i] ?? 0)) % 10) + out;
  return Number(out);
}

/** Erreur typique de soustraction : « le plus petit chiffre au plus grand ». */
function petitAuGrand(a: number, b: number): number {
  const da = String(a).split('').reverse();
  const db = String(b).split('').reverse();
  let out = '';
  for (let i = 0; i < da.length; i++) out = String(Math.abs(Number(da[i] ?? 0) - Number(db[i] ?? 0))) + out;
  return Number(out);
}

interface Ranges {
  readonly a: readonly [number, number];
  readonly b: readonly [number, number];
}

function addition(ranges: readonly [Ranges, Ranges, Ranges], opts: { visualUpTo?: number; missingAt?: Level; frames?: boolean; maxSum?: number } = {}): Generator {
  return (rng, level) => {
    const r = ranges[level];
    const a = between(rng, r.a[0], r.a[1]);
    let b = between(rng, r.b[0], r.b[1]);
    if (opts.maxSum !== undefined && a + b > opts.maxSum) b = Math.max(1, opts.maxSum - a);
    const sum = a + b;
    const missing = opts.missingAt !== undefined && level >= opts.missingAt && rng.next() < 0.5;
    const small = sum <= (opts.visualUpTo ?? 0);
    const visual = small && level === 0
      ? opts.frames
        ? { kind: 'cadre10' as const, filled: a, added: b, frames: (sum > 10 ? 2 : 1) as 1 | 2 }
        : { kind: 'objets' as const, objet: objet(rng), groups: [a, b] }
      : undefined;
    const help = helpAddition(a, b, sum <= 20);
    if (missing) {
      return {
        prompt: 'Quel nombre manque ?',
        expression: `${fmt(a)} + ? = ${fmt(sum)}`,
        answer: String(b),
        distractors: numDistractors(rng, b, [sum, a, b + 1, b - 1], { min: 0 }),
        modes: ['clavier', 'choix'],
        help: { text: `Pour aller de ${fmt(a)} à ${fmt(sum)}, il faut ajouter ${fmt(b)}. On peut aussi calculer ${fmt(sum)} − ${fmt(a)}.` },
        key: `add-m-${a}-${b}`,
      };
    }
    return {
      prompt: 'Calcule.',
      expression: `${fmt(a)} + ${fmt(b)} = ?`,
      visual,
      answer: String(sum),
      distractors: numDistractors(rng, sum, [sansRetenue(a, b), sum + 10, sum - 1, sum + 1, Math.abs(a - b)], { min: 0 }),
      modes: level === 2 || sum > 100 ? ['clavier', 'choix'] : ['choix', 'clavier'],
      help,
      key: `add-${a}-${b}`,
    };
  };
}

function helpAddition(a: number, b: number, small: boolean): Draft['help'] {
  if (small && a + b > 10 && a <= 10 && b <= 10) {
    const big = Math.max(a, b);
    const other = Math.min(a, b);
    const toTen = 10 - big;
    return {
      text: `Passe par 10 : ${big} + ${toTen} = 10, puis 10 + ${other - toTen} = ${a + b}.`,
      visual: { kind: 'cadre10', filled: big, added: other, frames: 2 },
    };
  }
  if (small) return { text: `${a} et encore ${b} : on compte à partir de ${a}… ça fait ${a + b}.`, visual: a + b <= 20 ? { kind: 'cadre10', filled: a, added: b, frames: a + b > 10 ? 2 : 1 } : undefined };
  const da = Math.floor(a / 10) * 10;
  const ua = a % 10;
  return { text: `Décompose : ${fmt(a)} + ${fmt(b)}, c'est ${fmt(da)} + ${fmt(b)} = ${fmt(da + b)}, puis + ${ua} = ${fmt(a + b)}.` };
}

function soustraction(ranges: readonly [Ranges, Ranges, Ranges], opts: { visualUpTo?: number; missingAt?: Level } = {}): Generator {
  return (rng, level) => {
    const r = ranges[level];
    const x = between(rng, r.a[0], r.a[1]);
    const y = between(rng, r.b[0], r.b[1]);
    const a = Math.max(x, y);
    const b = Math.min(x, y);
    const diff = a - b;
    const visual = a <= (opts.visualUpTo ?? 0) && level === 0
      ? { kind: 'cadre10' as const, filled: diff, added: 0, frames: (a > 10 ? 2 : 1) as 1 | 2 }
      : undefined;
    if (opts.missingAt !== undefined && level >= opts.missingAt && rng.next() < 0.5) {
      return {
        prompt: 'Quel nombre manque ?',
        expression: `${fmt(a)} − ? = ${fmt(diff)}`,
        answer: String(b),
        distractors: numDistractors(rng, b, [a + diff, diff, b + 1, b - 1], { min: 0 }),
        modes: ['clavier', 'choix'],
        help: { text: `On a enlevé ${fmt(b)} : ${fmt(a)} − ${fmt(b)} = ${fmt(diff)}. Vérifie : ${fmt(diff)} + ${fmt(b)} = ${fmt(a)}.` },
        key: `sub-m-${a}-${b}`,
      };
    }
    return {
      prompt: visual ? `Il y avait ${a} cases pleines, on en enlève ${b}. Combien en reste-t-il ?` : 'Calcule.',
      expression: `${fmt(a)} − ${fmt(b)} = ?`,
      visual,
      answer: String(diff),
      distractors: numDistractors(rng, diff, [petitAuGrand(a, b), a + b, diff + 10, diff - 10, diff + 1], { min: 0 }),
      modes: level === 2 || a > 100 ? ['clavier', 'choix'] : ['choix', 'clavier'],
      help: a <= 20
        ? { text: `Recule de ${b} à partir de ${a}, ou cherche combien il faut ajouter à ${b} pour aller à ${a} : ${diff}.`, visual: { kind: 'droite', min: 0, max: 20, step: 1, labels: [0, 5, 10, 15, 20, b], target: a } }
        : { text: `Vérifie avec une addition : ${fmt(diff)} + ${fmt(b)} = ${fmt(a)}. Attention aux retenues !` },
      key: `sub-${a}-${b}`,
    };
  };
}

export const add10 = addition([{ a: [1, 4], b: [1, 4] }, { a: [1, 7], b: [1, 5] }, { a: [2, 8], b: [1, 8] }], { visualUpTo: 10, missingAt: 2, maxSum: 10 });
export const add20 = addition([{ a: [6, 9], b: [2, 5] }, { a: [5, 9], b: [3, 9] }, { a: [7, 15], b: [4, 9] }], { visualUpTo: 20, missingAt: 2, frames: true });
export const add2ch = addition([{ a: [10, 40], b: [10, 50] }, { a: [15, 69], b: [15, 29] }, { a: [25, 89], b: [25, 99] }], { missingAt: 2 });
export const add3ch = addition([{ a: [100, 500], b: [100, 400] }, { a: [120, 699], b: [100, 299] }, { a: [250, 4999], b: [150, 3999] }]);

export const sous10 = soustraction([{ a: [3, 6], b: [1, 3] }, { a: [5, 10], b: [1, 5] }, { a: [6, 10], b: [2, 9] }], { visualUpTo: 10, missingAt: 2 });
export const sous20 = soustraction([{ a: [11, 15], b: [1, 4] }, { a: [11, 19], b: [2, 9] }, { a: [12, 20], b: [5, 12] }], { visualUpTo: 20, missingAt: 2 });
export const sous2ch = soustraction([{ a: [30, 99], b: [10, 30] }, { a: [40, 99], b: [12, 39] }, { a: [50, 100], b: [19, 49] }], { missingAt: 2 });
export const sous3ch = soustraction([{ a: [400, 999], b: [100, 300] }, { a: [500, 999], b: [120, 499] }, { a: [1000, 9999], b: [150, 999] }]);

/** Compléments à 10 (cadre à dix) ou à 100. */
export function complement(to: 10 | 100): Generator {
  return (rng, level) => {
    const unit = to === 100 ? byLevel(level, [10, 5, 1] as const) : 1;
    const n = Math.round(between(rng, unit, to - unit) / unit) * unit;
    const answer = to - n;
    return {
      prompt: to === 10 && level === 0 ? 'Combien de cases vides pour faire 10 ?' : `Combien faut-il ajouter pour faire ${to} ?`,
      expression: `${n} + ? = ${to}`,
      visual: to === 10 && level < 2 ? { kind: 'cadre10', filled: n, frames: 1 } : undefined,
      answer: String(answer),
      distractors: numDistractors(rng, answer, to === 100 ? [answer + 10, answer - 10, 10 - (n % 10), 100 - n + 10] : [n, answer + 1, answer - 1], { min: 0 }),
      modes: ['choix', 'clavier'],
      help: to === 10
        ? { text: `${n} et ${answer} font 10. Les amoureux de 10 !`, visual: { kind: 'cadre10', filled: n, added: answer, frames: 1 } }
        : { text: `Complète d'abord jusqu'à la dizaine, puis jusqu'à 100 : ${n} + ${answer} = 100.` },
      key: `cpl-${to}-${n}`,
    };
  };
}

/** Doubles et moitiés. */
export const doublesMoities: Generator = (rng, level) => {
  const n = betweenBy(rng, level, [[1, 10], [6, 25], [15, 60]]);
  if (rng.next() < 0.5) {
    return {
      prompt: `Quel est le double de ${n} ?`,
      expression: `${n} + ${n} = ?`,
      visual: n <= 10 && level === 0 ? { kind: 'objets', objet: objet(rng), groups: [n, n] } : undefined,
      answer: String(2 * n),
      distractors: numDistractors(rng, 2 * n, [n + 2, 2 * n + 1, 2 * n - 2, Math.floor(n / 2)], { min: 0 }),
      modes: ['choix', 'clavier'],
      help: { text: `Le double, c'est deux fois le même nombre : ${n} + ${n} = ${2 * n}.` },
      key: `dbl-${n}`,
    };
  }
  const t = 2 * n;
  return {
    prompt: `Quelle est la moitié de ${t} ?`,
    expression: `? + ? = ${t}`,
    visual: t <= 20 && level === 0 ? { kind: 'partage', total: t, parts: 2, objet: objet(rng) } : undefined,
    answer: String(n),
    distractors: numDistractors(rng, n, [t, n + 1, n - 1, t - 2], { min: 0 }),
    modes: ['choix', 'clavier'],
    help: { text: `La moitié, c'est partager en deux parts égales : ${n} et ${n} font ${t}.` },
    key: `moi-${t}`,
  };
};

/** Multiplier par 10, 100, 1 000 (et par des dizaines entières). */
export const fois10: Generator = (rng, level) => {
  const factor = byLevel(level, [10, rng.pick([10, 100]), rng.pick([10, 100, 1000])] as const);
  const n = betweenBy(rng, level, [[2, 30], [3, 99], [12, 450]]);
  if (level === 2 && rng.next() < 0.4) {
    const d = between(rng, 2, 9) * 10;
    const k = between(rng, 2, 9);
    return {
      prompt: 'Calcule de tête.',
      expression: `${d} × ${k} = ?`,
      answer: String(d * k),
      distractors: numDistractors(rng, d * k, [(d / 10) * k, d * k * 10, d * k + 10], { min: 0, spread: 2 }),
      modes: ['clavier', 'choix'],
      help: { text: `${d} × ${k}, c'est ${d / 10} × ${k} = ${(d / 10) * k}, puis × 10 : ${fmt(d * k)}.` },
      key: `f10-d-${d}-${k}`,
    };
  }
  const answer = n * factor;
  const zeros = String(factor).length - 1;
  return {
    prompt: 'Calcule de tête.',
    expression: `${fmt(n)} × ${fmt(factor)} = ?`,
    answer: String(answer),
    distractors: numDistractors(rng, answer, [n * factor * 10, n * (factor / 10 || 1), answer + factor, n + factor], { min: 0 }),
    modes: level === 0 ? ['choix', 'clavier'] : ['clavier', 'choix'],
    help: { text: `Multiplier par ${fmt(factor)}, c'est rendre chaque chiffre ${fmt(factor)} fois plus grand : on écrit ${zeros} zéro${zeros > 1 ? 's' : ''} à droite. ${fmt(n)} × ${fmt(factor)} = ${fmt(answer)}.` },
    key: `f10-${n}-${factor}`,
  };
};

/** Multiplication posée : un nombre à 2 ou 3 chiffres × un chiffre. */
export const multPosee: Generator = (rng, level) => {
  const a = level === 0 ? between(rng, 1, 4) * 10 + between(rng, 1, 3) : betweenBy(rng, level, [[11, 34], [13, 89], [102, 689]]);
  const b = level === 0 ? between(rng, 2, 3) : between(rng, 3, 9);
  const answer = a * b;
  const d = Math.floor(a / 10) * 10;
  return {
    prompt: 'Calcule.',
    expression: `${fmt(a)} × ${b} = ?`,
    answer: String(answer),
    distractors: numDistractors(rng, answer, [sansRetenueMult(a, b), answer + b, answer - 10, a + b], { min: 0 }),
    modes: ['clavier', 'choix'],
    help: { text: `Décompose : ${fmt(d)} × ${b} = ${fmt(d * b)} et ${a - d} × ${b} = ${(a - d) * b}. En tout : ${fmt(answer)}.` },
    key: `mp-${a}-${b}`,
  };
};

function sansRetenueMult(a: number, b: number): number {
  return Number(String(a).split('').map((ch) => String((Number(ch) * b) % 10)).join(''));
}

/** Division exacte (partage) puis avec reste. */
export const division: Generator = (rng, level) => {
  const divisor = between(rng, 2, byLevel(level, [5, 9, 9] as const));
  const quotient = between(rng, 2, byLevel(level, [5, 9, 12] as const));
  const total = divisor * quotient;
  const o = objet(rng);
  return {
    prompt: level === 0 ? `On partage ${total} objets en ${divisor} parts égales. Combien dans chaque part ?` : 'Calcule.',
    expression: `${total} ÷ ${divisor} = ?`,
    visual: level === 0 ? { kind: 'partage', total, parts: divisor, objet: o } : undefined,
    answer: String(quotient),
    distractors: numDistractors(rng, quotient, [total - divisor, quotient + 1, quotient - 1, divisor], { min: 1 }),
    modes: level === 2 ? ['clavier', 'choix'] : ['choix', 'clavier'],
    help: { text: `Cherche dans la table de ${divisor} : ${divisor} × ${quotient} = ${total}, donc ${total} ÷ ${divisor} = ${quotient}.`, visual: total <= 30 ? { kind: 'partage', total, parts: divisor, objet: o } : undefined },
    key: `div-${total}-${divisor}`,
  };
};

export const divisionReste: Generator = (rng: Rng, level: Level): Draft => {
  const divisor = between(rng, 2, byLevel(level, [5, 9, 9] as const));
  const quotient = between(rng, 2, byLevel(level, [6, 9, 15] as const));
  const reste = between(rng, 1, divisor - 1);
  const total = divisor * quotient + reste;
  const askReste = level > 0 && rng.next() < 0.4;
  const answer = askReste ? reste : quotient;
  return {
    prompt: askReste ? `${total} billes en sacs de ${divisor} : combien de billes restent hors des sacs ?` : `${total} billes en sacs de ${divisor} : combien de sacs pleins ?`,
    expression: `${total} = (${divisor} × ${askReste ? quotient : '?'}) + ${askReste ? '?' : reste}`,
    visual: total <= 30 && level === 0 ? { kind: 'partage', total, parts: quotient, objet: 'perle' } : undefined,
    answer: String(answer),
    distractors: numDistractors(rng, answer, askReste ? [quotient, divisor - reste, reste + 1] : [quotient + 1, reste, quotient - 1], { min: 0 }),
    modes: ['choix', 'clavier'],
    help: { text: `${divisor} × ${quotient} = ${divisor * quotient}, et il reste ${reste} (moins que ${divisor}). Donc ${quotient} sacs pleins, reste ${reste}.` },
    key: `divr-${total}-${divisor}-${askReste}`,
  };
};

/** Multiples : lequel est dans la table ? */
export const multiples: Generator = (rng, level) => {
  const t = betweenBy(rng, level, [[2, 5], [3, 9], [6, 12]]);
  const k = between(rng, 2, 10);
  const answer = t * k;
  const wrong = new Set<number>();
  for (let i = 0; wrong.size < 4 && i < 40; i++) {
    const w = answer + between(rng, -t + 1, t - 1);
    if (w > 0 && w % t !== 0) wrong.add(w);
  }
  return {
    prompt: `Lequel est un multiple de ${t} ?`,
    speech: `Lequel de ces nombres est dans la table de ${t} ?`,
    answer: String(answer),
    distractors: [...wrong].map(String),
    modes: ['choix'],
    help: { text: `${answer} est dans la table de ${t} : ${t} × ${k} = ${answer}.`, visual: answer <= 40 ? { kind: 'rangees', rows: k, cols: t } : undefined },
    key: `mul-${t}-${k}`,
  };
};

export const _test = { sansRetenue, petitAuGrand, sansRetenueMult, paquets };
