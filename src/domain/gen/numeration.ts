/**
 * Générateurs « nombres » : dénombrer, lire, écrire, décomposer, comparer,
 * se repérer sur la droite graduée.
 */
import { fmt } from '../format';
import { enLettres } from '../lettres';
import type { Draft, Level } from '../types';
import { between, byLevel, type Generator, nomObjet, numDistractors, objet, paquets } from './outils';

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Combien d'objets ? (jusqu'à 10) */
export const denombrer10: Generator = (rng, level) => {
  const [lo, hi] = byLevel(level, [[1, 5], [3, 8], [5, 10]] as const);
  const n = between(rng, lo, hi);
  const o = objet(rng);
  const groups = level === 2 ? [n] : paquets(n);
  return {
    prompt: `Combien de ${nomObjet(o, 2)} ?`,
    visual: { kind: 'objets', objet: o, groups },
    answer: String(n),
    distractors: numDistractors(rng, n, [n - 1, n + 1], { min: 1, spread: 2 }),
    modes: ['choix', 'clavier'],
    help: { text: `Compte-les un par un, en touchant chaque ${nomObjet(o, 1)} : il y en a ${n}.`, visual: { kind: 'objets', objet: o, groups: paquets(n) } },
    key: `d10-${n}-${o}`,
  };
};

/** Combien ? (de 10 à 20, avec les cadres à dix) */
export const denombrer20: Generator = (rng, level) => {
  const n = between(rng, level === 0 ? 10 : 11, 20);
  const visual = level === 2
    ? { kind: 'objets' as const, objet: objet(rng), groups: [10, n - 10].filter((g) => g > 0) }
    : { kind: 'cadre10' as const, filled: n, frames: 2 as const };
  return {
    prompt: 'Combien en tout ?',
    visual,
    answer: String(n),
    distractors: numDistractors(rng, n, [n - 10 + 1, n + 1, n - 1, 10], { min: 1 }),
    modes: ['choix', 'clavier'],
    help: { text: `Un cadre plein, c'est 10. 10 et encore ${n - 10}, ça fait ${n}.`, visual: { kind: 'cadre10', filled: n, frames: 2 } },
    key: `d20-${n}-${level}`,
  };
};

/** Le nombre juste avant, juste après, ou entre deux nombres. */
export function suite(max: number): Generator {
  return (rng, level) => {
    const n = between(rng, 2, max - 2);
    const kind = byLevel(level, ['apres', 'avant', rng.next() < 0.5 ? 'dix-apres' : 'dix-avant'] as const);
    const step = kind.startsWith('dix') ? 10 : 1;
    const base = kind.startsWith('dix') ? between(rng, 10, max - 10) : n;
    const answer = kind.endsWith('apres') ? base + step : base - step;
    const what = kind === 'apres' ? 'juste après' : kind === 'avant' ? 'juste avant' : kind === 'dix-apres' ? '10 de plus que' : '10 de moins que';
    return {
      prompt: kind.startsWith('dix') ? `Quel nombre fait ${what} ${fmt(base)} ?` : `Quel nombre vient ${what} ${fmt(base)} ?`,
      expression: kind.startsWith('dix') ? `${fmt(base)} ${kind === 'dix-apres' ? '+' : '−'} 10 = ?` : kind === 'apres' ? `${fmt(base)} → ?` : `? → ${fmt(base)}`,
      answer: String(answer),
      distractors: numDistractors(rng, answer, [base, base + (answer > base ? -step : step), answer + 1, answer - 1], { min: 0 }),
      modes: ['choix', 'clavier'],
      help: {
        text: step === 10
          ? `Ajouter ou enlever 10, c'est changer le chiffre des dizaines : ${fmt(base)} devient ${fmt(answer)}.`
          : `Récite la suite des nombres : … ${fmt(Math.min(base, answer))}, ${fmt(Math.max(base, answer))} …`,
        visual: { kind: 'droite', min: Math.max(0, Math.min(base, answer) - 3 * step), max: Math.max(base, answer) + 3 * step, step, labels: [base], target: answer },
      },
      key: `suite-${kind}-${base}`,
    };
  };
}

/** Comparer deux nombres avec <, = ou >. */
export function comparer(max: number): Generator {
  return (rng, level) => {
    const a = between(rng, 0, max);
    let b: number;
    if (rng.next() < 0.12) b = a;
    else if (level === 0) b = between(rng, 0, max);
    else {
      // Nombres proches : même ordre de grandeur, chiffres permutés…
      const digits = String(a).split('');
      const swapped = Number([...digits].reverse().join(''));
      b = level === 2 && digits.length > 1 && swapped !== a && swapped <= max ? swapped : Math.max(0, Math.min(max, a + between(rng, -9, 9)));
    }
    const answer = a < b ? '<' : a > b ? '>' : '=';
    const lead = Math.max(String(a).length, String(b).length);
    return {
      prompt: 'Quel signe faut-il ?',
      speech: `Compare ${a} et ${b}.`,
      expression: `${fmt(a)} ? ${fmt(b)}`,
      answer,
      distractors: ['<', '>', '='].filter((s) => s !== answer),
      modes: ['signe'],
      help: {
        text: answer === '='
          ? `Les deux nombres sont pareils : ${fmt(a)} = ${fmt(b)}.`
          : String(a).length !== String(b).length
            ? `Le nombre qui a le plus de chiffres est le plus grand : ${fmt(Math.max(a, b))} est plus grand.`
            : `On compare les chiffres un par un, en partant de la gauche${lead > 1 ? '' : ''}. Le plus grand est ${fmt(Math.max(a, b))}. Le bec du crocodile mange le plus grand !`,
      },
      key: `cmp-${a}-${b}`,
    };
  };
}

/** Quel nombre est sous le drapeau ? */
export function droite(max: number, step: number): Generator {
  return (rng, level) => {
    const span = step * 10;
    const min = Math.floor(between(rng, 0, Math.max(0, max - span)) / span) * span;
    const labelEvery = byLevel(level, [step, step * 5, step * 10] as const);
    const ticks = Array.from({ length: 11 }, (_, i) => min + i * step);
    const labels = ticks.filter((t) => (t - min) % labelEvery === 0);
    const candidates = ticks.filter((t) => !labels.includes(t) || level === 0);
    const target = rng.pick(candidates.length ? candidates : ticks);
    return {
      prompt: 'Quel nombre est caché sous le drapeau ?',
      visual: { kind: 'droite', min, max: min + span, step, labels: level === 0 ? labels.filter((l) => l !== target) : labels, target },
      answer: String(target),
      distractors: numDistractors(rng, target, [target + step, target - step, target + 1, target - 1], { min: 0, spread: 2 }),
      modes: ['choix', 'clavier'],
      help: {
        text: `Chaque graduation vaut ${fmt(step)}. En partant de ${fmt(min)}, on avance de ${fmt((target - min) / step)} graduation${target - min > step ? 's' : ''} : ${fmt(target)}.`,
        visual: { kind: 'droite', min, max: min + span, step, labels: ticks, target },
      },
      key: `droite-${min}-${target}`,
    };
  };
}

/** Dizaines et unités avec le matériel (jusqu'à 99). */
export const dizainesUnites: Generator = (rng, level) => {
  const d = between(rng, 1, 9);
  const u = between(rng, 0, 9);
  const n = d * 10 + u;
  if (level === 2) {
    // Décomposition « non canonique » : 3 dizaines et 14 unités.
    const d2 = Math.max(1, d - 1);
    const u2 = n - d2 * 10;
    return {
      prompt: `${d2} dizaine${d2 > 1 ? 's' : ''} et ${u2} unités, ça fait combien ?`,
      visual: { kind: 'blocs', centaines: 0, dizaines: d2, unites: u2 },
      answer: String(n),
      distractors: numDistractors(rng, n, [d2 * 10 + (u2 % 10), Number(`${d2}${u2}`), n - 10, n + 1], { min: 1 }),
      modes: ['clavier', 'choix'],
      help: { text: `${u2} unités, c'est 1 dizaine et ${u2 - 10} unités. Ça fait ${d2 + 1} dizaines et ${u2 - 10} : ${n}.`, visual: { kind: 'blocs', centaines: 0, dizaines: d, unites: u } },
      key: `du2-${n}`,
    };
  }
  return {
    prompt: 'Quel nombre est représenté ?',
    visual: { kind: 'blocs', centaines: 0, dizaines: d, unites: u },
    answer: String(n),
    distractors: numDistractors(rng, n, [u * 10 + d, d + u, n + 10, n - 10, n + 1], { min: 1 }),
    modes: level === 0 ? ['choix', 'clavier'] : ['clavier', 'choix'],
    help: { text: `${d} barre${d > 1 ? 's' : ''} de dix, c'est ${d * 10}. Avec ${u} cube${u > 1 ? 's' : ''}, ça fait ${n}.`, visual: { kind: 'blocs', centaines: 0, dizaines: d, unites: u } },
    key: `du-${n}`,
  };
};

/** Centaines, dizaines, unités (jusqu'à 999). */
export const centaines: Generator = (rng, level) => {
  const c = between(rng, 1, 9);
  const d = between(rng, 0, 9);
  const u = between(rng, 0, 9);
  const n = c * 100 + d * 10 + u;
  if (level === 2) {
    const ask = rng.pick(['dizaines', 'centaines'] as const);
    const answer = ask === 'dizaines' ? Math.floor(n / 10) : c;
    return {
      prompt: `Combien y a-t-il de ${ask} en tout dans ${fmt(n)} ?`,
      expression: fmt(n),
      answer: String(answer),
      distractors: numDistractors(rng, answer, ask === 'dizaines' ? [d, c, answer + 1] : [d, u, c + 1], { min: 0 }),
      modes: ['clavier', 'choix'],
      help: {
        text: ask === 'dizaines'
          ? `Une centaine, c'est 10 dizaines. ${c} centaines et ${d} dizaines, ça fait ${answer} dizaines.`
          : `Le chiffre des centaines de ${fmt(n)} est ${c}.`,
        visual: { kind: 'blocs', centaines: c, dizaines: d, unites: u },
      },
      key: `c2-${n}-${ask}`,
    };
  }
  const visual = { kind: 'blocs' as const, centaines: c, dizaines: d, unites: u };
  return {
    prompt: level === 0 ? 'Quel nombre est représenté ?' : `${c} centaine${c > 1 ? 's' : ''}, ${d} dizaine${d > 1 ? 's' : ''} et ${u} unité${u > 1 ? 's' : ''} : quel nombre ?`,
    visual: level === 0 ? visual : undefined,
    expression: level === 1 ? `${c * 100} + ${d * 10} + ${u} = ?` : undefined,
    answer: String(n),
    distractors: numDistractors(rng, n, [c * 100 + u * 10 + d, d * 100 + c * 10 + u, c + d + u, n + 100, n - 10], { min: 1 }),
    modes: ['choix', 'clavier'],
    help: { text: `${c} plaque${c > 1 ? 's' : ''} de cent, ${d} barre${d > 1 ? 's' : ''} de dix et ${u} cube${u > 1 ? 's' : ''} : ${fmt(n)}.`, visual },
    key: `c-${n}-${level}`,
  };
};

/** Lire un nombre écrit en lettres (pièges : soixante-dix, quatre-vingt…). */
export function lireNombres(max: number): Generator {
  return (rng, level) => {
    const tricky = [70, 71, 72, 75, 77, 80, 81, 85, 90, 91, 94, 97, 99].filter((t) => t <= max);
    const n = level > 0 && max <= 100 && rng.next() < 0.6 ? rng.pick(tricky) : between(rng, max > 100 ? 100 : 11, max);
    const words = enLettres(n);
    const s = String(n);
    const typical = [Number([...s].reverse().join('')), n - 10, n + 10, n >= 70 && n < 80 ? 60 + (n % 10) : n + 1];
    if (level === 2 && max <= 1000) {
      // Sens inverse : choisir l'écriture en lettres.
      const choices = [...new Set(typical.filter((t) => t > 0 && t !== n && t < 1_000_000))].slice(0, 3).map(enLettres);
      return {
        prompt: `Comment s'écrit ${fmt(n)} en lettres ?`,
        expression: fmt(n),
        answer: words,
        distractors: choices,
        modes: ['choix'],
        help: { text: `${fmt(n)} s'écrit « ${words} ».` },
        key: `lire-inv-${n}`,
      };
    }
    return {
      prompt: `Écris en chiffres : « ${capital(words)} ».`,
      speech: `Écris en chiffres le nombre ${n}.`,
      answer: s,
      distractors: numDistractors(rng, n, typical, { min: 1 }),
      modes: level === 0 ? ['choix', 'clavier'] : ['clavier', 'choix'],
      help: { text: `« ${capital(words)} » s'écrit ${fmt(n)}.` },
      key: `lire-${n}`,
    };
  };
}

/** Grands nombres : chiffre d'un rang, décomposition, écriture. */
export const grandsNombres: Generator = (rng, level: Level): Draft => {
  const max = byLevel(level, [99_999, 999_999, 9_999_999] as const);
  const n = between(rng, 10_000, max);
  const kind = rng.pick(['rang', 'decompo', 'lettres'] as const);
  const rangs = ['unités', 'dizaines', 'centaines', 'unités de mille', 'dizaines de mille', 'centaines de mille', 'unités de million'];
  if (kind === 'rang') {
    const digits = String(n).split('').reverse();
    const i = rng.int(digits.length);
    const answer = digits[i]!;
    return {
      prompt: `Quel est le chiffre des ${rangs[i]} ?`,
      expression: fmt(n),
      answer,
      distractors: [...new Set(digits.filter((x) => x !== answer))].slice(0, 4).concat(String((Number(answer) + 1) % 10)).filter((x) => x !== answer),
      modes: ['choix', 'clavier'],
      help: { text: `On lit les rangs de droite à gauche : unités, dizaines, centaines, puis les milliers. Le chiffre des ${rangs[i]} est ${answer}.` },
      key: `gn-rang-${n}-${i}`,
    };
  }
  if (kind === 'decompo') {
    const parts = String(n).split('').map((ch, i, arr) => Number(ch) * 10 ** (arr.length - 1 - i)).filter((p) => p > 0);
    return {
      prompt: 'Quel nombre obtient-on ?',
      expression: `${parts.map((p) => fmt(p)).join(' + ')} = ?`,
      answer: String(n),
      distractors: numDistractors(rng, n, [n + 1000, n - 100, n * 10, Math.floor(n / 10)], { min: 1, spread: 2 }),
      modes: ['clavier', 'choix'],
      help: { text: `Chaque chiffre prend sa place : ${fmt(n)}.` },
      key: `gn-dec-${n}`,
    };
  }
  const m = Math.round(n / 100) * 100;
  return {
    prompt: `Écris en chiffres : « ${capital(enLettres(m))} ».`,
    speech: `Écris en chiffres le nombre ${m}.`,
    answer: String(m),
    distractors: numDistractors(rng, m, [m * 10, Math.floor(m / 10), m + 1000, m - 100], { min: 1 }),
    modes: ['choix', 'clavier'],
    help: { text: `Repère « mille » et « million » pour placer les chiffres : ${fmt(m)}.` },
    key: `gn-let-${m}`,
  };
};
