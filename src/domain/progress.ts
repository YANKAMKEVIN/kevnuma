/**
 * Progression d'un enfant dans l'archipel : déblocage, étoiles, créatures,
 * temps de pratique, série de jours et bilans par domaine.
 */
import type { Profile, StepRecord } from '../save/schema';
import { START_STEP, STEPS, step, type CreatureId } from './curriculum';
import { etat, masteryScore, statOf, toReview, type Etat } from './mastery';
import { applyResults, starsFor, type ExerciseResult } from './session';
import { DOMAINES, SKILLS } from './skills';
import type { Domaine } from './types';

export function stepRecord(p: Profile, n: number): StepRecord | null {
  return p.steps[String(n)] ?? null;
}

export function isDone(p: Profile, n: number): boolean {
  return (stepRecord(p, n)?.bestStars ?? 0) > 0;
}

/** Une étape est ouverte si l'étape précédente est réussie ou si la classe de l'enfant la dépasse. */
export function isUnlocked(p: Profile, n: number): boolean {
  if (n < 1 || n > STEPS.length) return false;
  return n <= START_STEP[p.classe] || isDone(p, n - 1);
}

/** L'étape à jouer maintenant : la première ouverte et pas encore réussie. */
export function currentStep(p: Profile): number {
  const start = START_STEP[p.classe];
  for (let n = start; n <= STEPS.length; n++) if (isUnlocked(p, n) && !isDone(p, n)) return n;
  for (let n = 1; n < start; n++) if (!isDone(p, n)) return n;
  return STEPS.length;
}

export function totalStars(p: Profile): number {
  return Object.values(p.steps).reduce((sum, r) => sum + r.bestStars, 0);
}

export function addPractice(p: Profile, day: number, seconds: number): Profile {
  if (seconds <= 0) return p;
  const key = String(day);
  return { ...p, practice: { ...p.practice, [key]: Math.min(86_400, (p.practice[key] ?? 0) + Math.round(seconds)) } };
}

export interface StepOutcome {
  readonly profile: Profile;
  readonly stars: 1 | 2 | 3;
  readonly previousStars: number;
  readonly creature: CreatureId | null;
  /** L'étape suivante vient d'être débloquée. */
  readonly unlocked: number | null;
}

export function completeStep(p: Profile, n: number, results: readonly ExerciseResult[], day: number, seconds: number): StepOutcome {
  const s = step(n);
  const stars = starsFor(results);
  const prev = stepRecord(p, n);
  const wasUnlocked = isUnlocked(p, n + 1);
  const record: StepRecord = {
    bestStars: Math.max(prev?.bestStars ?? 0, stars) as StepRecord['bestStars'],
    times: (prev?.times ?? 0) + 1,
    lastDay: day,
  };
  const creature = s.creature && !p.creatures.includes(s.creature) ? s.creature : null;
  let next: Profile = {
    ...p,
    steps: { ...p.steps, [String(n)]: record },
    mastery: applyResults(p.mastery, results, day),
    creatures: creature ? [...p.creatures, creature] : p.creatures,
  };
  next = addPractice(next, day, seconds);
  const unlocked = !wasUnlocked && n < STEPS.length && isUnlocked(next, n + 1) ? n + 1 : null;
  return { profile: next, stars, previousStars: prev?.bestStars ?? 0, creature, unlocked };
}

export function completeRevision(p: Profile, results: readonly ExerciseResult[], day: number, seconds: number): Profile {
  return addPractice({ ...p, mastery: applyResults(p.mastery, results, day) }, day, seconds);
}

/** Compétences des étapes ouvertes. */
export function unlockedSkills(p: Profile): string[] {
  return [...new Set(STEPS.filter((s) => isUnlocked(p, s.n)).flatMap((s) => s.skills))];
}

/** Compétences proposées en révision (vide si rien n'a encore été travaillé). */
export function revisionSkills(p: Profile, day: number, limit = 4): string[] {
  return toReview(p.mastery, unlockedSkills(p), day, limit);
}

export function needsRevision(p: Profile, day: number): boolean {
  return revisionSkills(p, day, 1).length > 0 && Object.keys(p.mastery).length >= 2;
}

/** Jours consécutifs avec au moins une minute de pratique (aujourd'hui ou hier inclus). */
export function streak(p: Profile, today: number): number {
  const has = (d: number): boolean => (p.practice[String(d)] ?? 0) >= 60;
  let d = has(today) ? today : today - 1;
  let n = 0;
  while (has(d)) {
    n++;
    d--;
  }
  return n;
}

export function minutesToday(p: Profile, today: number): number {
  return Math.floor((p.practice[String(today)] ?? 0) / 60);
}

export interface DomaineStat {
  readonly id: Domaine;
  readonly label: string;
  /** Moyenne de maîtrise des compétences travaillées (0-1). */
  readonly score: number;
  readonly vues: number;
  readonly total: number;
  readonly acquises: number;
}

export function domaineStats(p: Profile): DomaineStat[] {
  return DOMAINES.map(({ id, label }) => {
    const skills = SKILLS.filter((s) => s.domaine === id);
    const seen = skills.filter((s) => statOf(p.mastery, s.id).seen > 0);
    const score = seen.length ? seen.reduce((a, s) => a + masteryScore(statOf(p.mastery, s.id)), 0) / seen.length : 0;
    const acquises = skills.filter((s) => etat(statOf(p.mastery, s.id)) === 'acquis').length;
    return { id, label, score, vues: seen.length, total: skills.length, acquises };
  });
}

export interface SkillRow {
  readonly id: string;
  readonly label: string;
  readonly etat: Etat;
  readonly score: number;
  readonly seen: number;
  readonly correct: number;
}

export function skillRows(p: Profile): SkillRow[] {
  return SKILLS.map((s) => {
    const st = statOf(p.mastery, s.id);
    return { id: s.id, label: s.label, etat: etat(st), score: masteryScore(st), seen: st.seen, correct: st.correct };
  });
}
