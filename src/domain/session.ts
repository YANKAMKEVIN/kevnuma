/**
 * Moteur de séance, pur et déterministe (graine) :
 *  - alterne les compétences de l'étape ;
 *  - adapte la difficulté en direct (deux réussites → plus dur, une erreur →
 *    plus facile, puis un exercice de remédiation sur la même compétence) ;
 *  - deux essais par exercice, puis correction expliquée.
 */
import { sameAnswer } from './format';
import { startLevel, statOf, type MasteryMap, record } from './mastery';
import { createRng, type Rng } from './rng';
import { skill } from './skills';
import type { Draft, Exercise, Level, Mode } from './types';

export type InputPref = 'auto' | 'choix' | 'clavier';

export interface SessionConfig {
  readonly skills: readonly string[];
  readonly length: number;
  readonly seed: number;
  readonly input: InputPref;
  /** Niveau minimal (les trésors démarrent au moins au niveau 1). */
  readonly minLevel?: Level;
}

export interface ExerciseResult {
  readonly skill: string;
  readonly firstTry: boolean;
  readonly level: Level;
}

export type Outcome = 'juste' | 'reessaie' | 'corrige';

export interface Session {
  readonly config: SessionConfig;
  readonly rng: Rng;
  readonly current: Exercise;
  readonly attempts: number;
  /** Réponses déjà essayées sur l'exercice courant. */
  readonly tried: readonly string[];
  readonly results: readonly ExerciseResult[];
  readonly levels: Readonly<Record<string, Level>>;
  readonly streaks: Readonly<Record<string, number>>;
  readonly usedKeys: readonly string[];
  /** Compétence imposée au prochain exercice (remédiation). */
  readonly remediate: string | null;
  readonly finished: boolean;
}

export function chooseMode(modes: readonly Mode[], level: Level, pref: InputPref): Mode {
  if (modes.includes('signe')) return 'signe';
  if (pref !== 'auto' && modes.includes(pref)) return pref;
  if (level === 2 && modes.includes('clavier')) return 'clavier';
  return modes[0] ?? 'choix';
}

export function buildChoices(rng: Rng, draft: Draft, mode: Mode, level: Level): string[] {
  if (mode === 'signe') return ['<', '=', '>'];
  if (mode === 'clavier') return [];
  const n = level === 0 ? 3 : 4;
  // Les deux erreurs typiques d'abord (elles sont instructives), puis du hasard.
  const typical = draft.distractors.slice(0, 2);
  const rest = rng.shuffle(draft.distractors.slice(2));
  const picked: string[] = [];
  for (const d of [...typical, ...rest]) {
    if (picked.length >= n - 1) break;
    if (!sameAnswer(d, draft.answer) && !picked.some((p) => sameAnswer(p, d))) picked.push(d);
  }
  return rng.shuffle([draft.answer, ...picked]);
}

function makeExercise(rng: Rng, skillId: string, level: Level, pref: InputPref, used: readonly string[], index: number): Exercise {
  const gen = skill(skillId).gen;
  let draft = gen(rng, level);
  for (let i = 0; i < 12 && used.includes(draft.key); i++) draft = gen(rng, level);
  const mode = chooseMode(draft.modes, level, pref);
  return { ...draft, id: `${index}-${draft.key}`, skill: skillId, level, mode, choices: buildChoices(rng, draft, mode, level) };
}

function pickSkill(s: Pick<Session, 'config' | 'results' | 'remediate'>): string {
  if (s.remediate) return s.remediate;
  const list = s.config.skills;
  // Tourniquet : chaque compétence revient régulièrement, départ selon la graine.
  return list[(s.results.length + s.config.seed) % list.length]!;
}

export function startSession(config: SessionConfig, mastery: MasteryMap): Session {
  if (config.skills.length === 0) throw new Error('Séance sans compétence');
  const rng = createRng(config.seed);
  const levels: Record<string, Level> = {};
  for (const k of config.skills) levels[k] = Math.max(config.minLevel ?? 0, startLevel(statOf(mastery, k))) as Level;
  const base = { config, rng, results: [], remediate: null };
  const first = pickSkill(base);
  const current = makeExercise(rng, first, levels[first]!, config.input, [], 0);
  return { ...base, current, attempts: 0, tried: [], levels, streaks: {}, usedKeys: [current.key], finished: false };
}

/** Enregistre une réponse. La séance n'avance pas toute seule : appeler `next`. */
export function answer(s: Session, given: string): { session: Session; outcome: Outcome } {
  if (s.finished) return { session: s, outcome: 'corrige' };
  const ok = sameAnswer(given, s.current.answer);
  const attempts = s.attempts + 1;
  if (ok) return { session: { ...s, attempts }, outcome: 'juste' };
  return { session: { ...s, attempts, tried: [...s.tried, given] }, outcome: attempts >= 2 ? 'corrige' : 'reessaie' };
}

/** Passe à l'exercice suivant après « juste » ou « corrige ». */
export function next(s: Session): Session {
  const sk = s.current.skill;
  const firstTry = s.attempts === 1 && s.tried.length === 0;
  const results = [...s.results, { skill: sk, firstTry, level: s.current.level }];
  const levels = { ...s.levels };
  const streaks = { ...s.streaks };
  let remediate: string | null = null;
  if (firstTry) {
    streaks[sk] = (streaks[sk] ?? 0) + 1;
    if (streaks[sk]! >= 2 && levels[sk]! < 2) {
      levels[sk] = (levels[sk]! + 1) as Level;
      streaks[sk] = 0;
    }
  } else {
    streaks[sk] = 0;
    levels[sk] = Math.max(s.config.minLevel ?? 0, levels[sk]! - 1) as Level;
    // Une seule remédiation d'affilée, pour ne pas enfermer l'enfant.
    remediate = s.remediate ? null : sk;
  }
  if (results.length >= s.config.length) {
    return { ...s, results, levels, streaks, remediate: null, finished: true, attempts: 0, tried: [] };
  }
  const base = { ...s, results, remediate };
  const nextSkill = pickSkill(base);
  const current = makeExercise(s.rng, nextSkill, levels[nextSkill]!, s.config.input, s.usedKeys, results.length);
  return { ...base, current, levels, streaks, attempts: 0, tried: [], usedKeys: [...s.usedKeys, current.key] };
}

export function score(results: readonly ExerciseResult[]): number {
  return results.filter((r) => r.firstTry).length;
}

export function starsFor(results: readonly ExerciseResult[]): 1 | 2 | 3 {
  if (results.length === 0) return 1;
  const ratio = score(results) / results.length;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return 1;
}

export function applyResults(mastery: MasteryMap, results: readonly ExerciseResult[], day: number): MasteryMap {
  return results.reduce((m, r) => record(m, r.skill, r.firstTry, day), mastery);
}
