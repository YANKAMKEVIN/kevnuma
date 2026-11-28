/**
 * Maîtrise de chaque compétence par « boîtes » (méthode de Leitner) : une
 * réussite du premier coup fait monter d'une boîte, une erreur fait
 * redescendre. Plus la boîte est haute, plus la révision est espacée, et plus
 * les exercices proposés d'emblée sont difficiles.
 */
import type { Level } from './types';

export interface SkillStat {
  /** 0 = jamais vu, 5 = acquis durablement. */
  readonly box: number;
  readonly seen: number;
  readonly correct: number;
  /** Jour (depuis l'époque Unix, heure locale) de la dernière rencontre. */
  readonly lastDay: number;
}

export type MasteryMap = Readonly<Record<string, SkillStat>>;

export const MAX_BOX = 5;
/** Délai en jours avant révision, par boîte. */
export const REVIEW_DELAY: readonly number[] = [0, 0, 1, 3, 7, 14];

export function dayNumber(date: Date): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
}

export const EMPTY_STAT: SkillStat = { box: 0, seen: 0, correct: 0, lastDay: 0 };

export function statOf(map: MasteryMap, skill: string): SkillStat {
  return map[skill] ?? EMPTY_STAT;
}

/**
 * Applique un exercice. On ne monte que d'une boîte par jour et par
 * compétence pour récompenser la régularité plutôt que le bachotage.
 */
export function record(map: MasteryMap, skill: string, firstTry: boolean, day: number): MasteryMap {
  const s = statOf(map, skill);
  const sameDay = s.seen > 0 && s.lastDay === day;
  const box = firstTry
    ? Math.min(MAX_BOX, s.box + (sameDay && s.box >= 2 ? 0 : 1))
    : Math.max(1, s.box - 1);
  return { ...map, [skill]: { box, seen: s.seen + 1, correct: s.correct + (firstTry ? 1 : 0), lastDay: day } };
}

export function isDue(stat: SkillStat, day: number): boolean {
  if (stat.seen === 0) return false;
  return day - stat.lastDay >= (REVIEW_DELAY[stat.box] ?? 14);
}

/** Score de maîtrise entre 0 et 1 (boîte et taux de réussite). */
export function masteryScore(stat: SkillStat): number {
  if (stat.seen === 0) return 0;
  return Math.min(1, 0.6 * (stat.box / MAX_BOX) + 0.4 * (stat.correct / stat.seen));
}

/** Niveau de départ des exercices selon la maîtrise. */
export function startLevel(stat: SkillStat): Level {
  if (stat.box >= 4) return 2;
  if (stat.box >= 2) return 1;
  return 0;
}

export type Etat = 'nouveau' | 'fragile' | 'en-cours' | 'acquis';

export function etat(stat: SkillStat): Etat {
  if (stat.seen === 0) return 'nouveau';
  const score = masteryScore(stat);
  if (score >= 0.8 && stat.box >= 4) return 'acquis';
  if (score < 0.45) return 'fragile';
  return 'en-cours';
}

/** Compétences à revoir parmi `candidates`, les plus fragiles d'abord. */
export function toReview(map: MasteryMap, candidates: readonly string[], day: number, limit: number): string[] {
  const seen = candidates.filter((k) => statOf(map, k).seen > 0);
  const due = seen.filter((k) => isDue(statOf(map, k), day));
  const rank = (k: string): number => masteryScore(statOf(map, k));
  const ordered = [...new Set([...due.sort((a, b) => rank(a) - rank(b)), ...[...seen].sort((a, b) => rank(a) - rank(b))])];
  return ordered.slice(0, limit);
}
