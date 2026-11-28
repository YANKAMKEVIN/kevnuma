/**
 * Problèmes : petites histoires à une ou deux étapes, avec des prénoms variés.
 */
import { fmt } from '../format';
import type { Rng } from '../rng';
import type { Draft } from '../types';
import { between, byLevel, type Generator, nomObjet, numDistractors, objet } from './outils';

interface Perso {
  readonly nom: string;
  readonly il: 'il' | 'elle';
}

export const PERSOS: readonly Perso[] = [
  { nom: 'Léa', il: 'elle' }, { nom: 'Hugo', il: 'il' }, { nom: 'Inès', il: 'elle' }, { nom: 'Malik', il: 'il' },
  { nom: 'Chloé', il: 'elle' }, { nom: 'Yanis', il: 'il' }, { nom: 'Jade', il: 'elle' }, { nom: 'Tom', il: 'il' },
  { nom: 'Amina', il: 'elle' }, { nom: 'Lucas', il: 'il' }, { nom: 'Zoé', il: 'elle' }, { nom: 'Adam', il: 'il' },
  { nom: 'Fatou', il: 'elle' }, { nom: 'Kenji', il: 'il' }, { nom: 'Rose', il: 'elle' }, { nom: 'Samir', il: 'il' },
];

const Il = (p: Perso): string => (p.il === 'il' ? 'Il' : 'Elle');

function deux(rng: Rng): [Perso, Perso] {
  const a = rng.pick(PERSOS);
  let b = rng.pick(PERSOS);
  while (b.nom === a.nom) b = rng.pick(PERSOS);
  return [a, b];
}

/** Problèmes additifs : gagner, perdre, réunir, comparer. */
export const probAdd: Generator = (rng, level) => {
  const max = byLevel(level, [10, 20, 100] as const);
  const p = rng.pick(PERSOS);
  const o = objet(rng);
  const kind = rng.pick(byLevel(level, [['gagne', 'perd'], ['gagne', 'perd', 'reunit'], ['gagne', 'perd', 'reunit', 'compare', 'avant']] as const));
  const a = between(rng, Math.max(2, Math.floor(max / 4)), Math.floor(max * 0.7));
  const b = between(rng, 1, Math.max(1, max - a));
  const visual = max <= 20 && level === 0 ? { kind: 'objets' as const, objet: o, groups: kind === 'perd' ? [a] : [a, b] } : undefined;
  const N = (n: number): string => `${fmt(n)} ${nomObjet(o, n)}`;
  switch (kind) {
    case 'gagne':
      return pb(rng, `${p.nom} a ${N(a)}. ${Il(p)} en trouve encore ${fmt(b)}. Combien en a-t-${p.il} maintenant ?`, a + b, [Math.abs(a - b), a, a + b + 1], `${p.nom} en a de plus en plus : on ajoute. ${a} + ${b} = ${a + b}.`, `pa-g-${a}-${b}`, visual);
    case 'perd': {
      const big = Math.max(a, b + 1);
      const small = Math.min(b, big - 1);
      return pb(rng, `${p.nom} a ${N(big)}. ${Il(p)} en donne ${fmt(small)}. Combien lui en reste-t-il ?`, big - small, [big + small, small, big - small + 1], `${p.nom} en a de moins en moins : on enlève. ${big} − ${small} = ${big - small}.`, `pa-p-${big}-${small}`, max <= 20 && level === 0 ? { kind: 'objets', objet: o, groups: [big] } : undefined);
    }
    case 'reunit': {
      const [x, y] = deux(rng);
      return pb(rng, `${x.nom} a ${N(a)} et ${y.nom} en a ${fmt(b)}. Combien en ont-ils en tout ?`, a + b, [Math.abs(a - b), a + b - 10, a + b + 1], `On réunit les deux collections : ${a} + ${b} = ${a + b}.`, `pa-r-${a}-${b}`, visual);
    }
    case 'compare': {
      const [x, y] = deux(rng);
      const big = a + b;
      return pb(rng, `${x.nom} a ${N(big)}. ${y.nom} en a ${fmt(a)}. Combien ${x.nom} en a-t-${x.il} de plus que ${y.nom} ?`, b, [big + a, big, b + 1], `On cherche l'écart : ${big} − ${a} = ${b}. (Ou : ${a} + ? = ${big}.)`, `pa-c-${big}-${a}`);
    }
    case 'avant':
      return pb(rng, `${p.nom} a gagné ${N(b)} à la récré. Maintenant, ${p.il} en a ${fmt(a + b)}. Combien en avait-${p.il} avant ?`, a, [a + 2 * b, a + b, a - 1], `Avant, ${p.il} en avait moins : ${a + b} − ${b} = ${a}.`, `pa-a-${a}-${b}`);
  }
};

/** Problèmes multiplicatifs. */
export const probMult: Generator = (rng, level) => {
  const p = rng.pick(PERSOS);
  const a = between(rng, 2, byLevel(level, [5, 9, 12] as const));
  const b = between(rng, 2, byLevel(level, [5, 9, 25] as const));
  const kind = rng.pick(['boites', 'prix', 'rangs'] as const);
  if (kind === 'boites') {
    return pb(rng, `${p.nom} achète ${a} boîtes de ${b} œufs. Combien d'œufs en tout ?`, a * b, [a + b, a * b + b, a * (b - 1)], `${a} boîtes de ${b}, c'est ${a} fois ${b} : ${a} × ${b} = ${a * b}.`, `pm-b-${a}-${b}`, level === 0 ? { kind: 'rangees', rows: a, cols: b } : undefined);
  }
  if (kind === 'prix') {
    return pb(rng, `Une glace coûte ${b} €. ${p.nom} en achète ${a}. Combien paie-t-${p.il} ?`, a * b, [a + b, a * b - b, a * b + 10], `${a} glaces à ${b} € : ${a} × ${b} = ${a * b} €.`, `pm-p-${a}-${b}`);
  }
  return pb(rng, `Dans la salle, il y a ${a} rangées de ${b} chaises. Combien de chaises ?`, a * b, [a + b, (a + 1) * b, a * b + 1], `${a} rangées de ${b} : ${a} × ${b} = ${a * b}.`, `pm-r-${a}-${b}`, level === 0 ? { kind: 'rangees', rows: a, cols: b } : undefined);
};

/** Problèmes de division : partage et groupement. */
export const probDiv: Generator = (rng, level) => {
  const p = rng.pick(PERSOS);
  const parts = between(rng, 2, byLevel(level, [4, 9, 9] as const));
  const each = between(rng, 2, byLevel(level, [5, 9, 15] as const));
  const total = parts * each;
  if (rng.next() < 0.5) {
    return pb(rng, `${p.nom} partage ${total} bonbons entre ${parts} amis, autant pour chacun. Combien chaque ami en reçoit-il ?`, each, [total - parts, parts, each + 1], `Partager en ${parts}, c'est diviser : ${total} ÷ ${parts} = ${each}, car ${parts} × ${each} = ${total}.`, `pd-p-${total}-${parts}`, level === 0 && total <= 20 ? { kind: 'partage', total, parts, objet: 'perle' } : undefined);
  }
  return pb(rng, `On range ${total} livres par piles de ${each}. Combien de piles ?`, parts, [total - each, each, parts + 1], `Combien de fois ${each} dans ${total} ? ${each} × ${parts} = ${total}, donc ${parts} piles.`, `pd-g-${total}-${each}`);
};

/** Problèmes à deux étapes (CM). */
export const probEtapes: Generator = (rng, level) => {
  const p = rng.pick(PERSOS);
  const kind = rng.pick(['monnaie', 'bus', 'collection'] as const);
  if (kind === 'monnaie') {
    const n = between(rng, 2, 5);
    const prix = between(rng, 3, byLevel(level, [8, 12, 19] as const));
    const billet = n * prix < 20 ? 20 : n * prix < 50 ? 50 : 100;
    const answer = billet - n * prix;
    return pb(rng, `${p.nom} achète ${n} livres à ${prix} € chacun. ${Il(p)} paie avec un billet de ${billet} €. Combien lui rend-on ?`, answer, [n * prix, billet - prix, answer + prix], `D'abord le prix total : ${n} × ${prix} = ${n * prix} €. Puis la monnaie : ${billet} − ${n * prix} = ${answer} €.`, `pe-m-${n}-${prix}`);
  }
  if (kind === 'bus') {
    const d = between(rng, 10, 40);
    const m = between(rng, 3, 9);
    const u = between(rng, 2, Math.min(9, d - 1));
    const answer = d + m - u;
    return pb(rng, `Un bus part avec ${d} passagers. Au premier arrêt, ${m} personnes montent et ${u} descendent. Combien de passagers maintenant ?`, answer, [d + m + u, d + m, d - m + u], `${d} + ${m} = ${d + m}, puis ${d + m} − ${u} = ${answer}.`, `pe-b-${d}-${m}-${u}`);
  }
  const s = between(rng, 3, 6);
  const per = between(rng, 6, 12);
  const extra = between(rng, 2, 9);
  const answer = s * per + extra;
  return pb(rng, `${p.nom} a ${s} pochettes de ${per} cartes et ${extra} cartes en vrac. Combien de cartes en tout ?`, answer, [s + per + extra, s * per, s * (per + extra)], `${s} × ${per} = ${s * per}, puis ${s * per} + ${extra} = ${answer}.`, `pe-c-${s}-${per}-${extra}`);
};

function pb(rng: Rng, prompt: string, answer: number, typical: number[], help: string, key: string, visual?: Draft['visual']): Draft {
  return {
    prompt,
    visual,
    answer: String(answer),
    distractors: numDistractors(rng, answer, typical, { min: 0 }),
    modes: answer > 20 ? ['clavier', 'choix'] : ['choix', 'clavier'],
    help: { text: help },
    key,
  };
}

