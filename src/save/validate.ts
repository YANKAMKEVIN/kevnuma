/**
 * Validation « réparatrice » : on garde tout ce qui est valide et on remplace
 * le reste par des valeurs par défaut, pour ne jamais perdre une progression
 * entière à cause d'un champ abîmé.
 */
import { CREATURES, STEPS, type CreatureId } from '../domain/curriculum';
import type { MasteryMap, SkillStat } from '../domain/mastery';
import { CLASSES, hasSkill, type Classe } from '../domain/skills';
import { AVATARS, DEFAULT_SETTINGS, SAVE_VERSION, type AvatarId, type Profile, type ProfileSettings, type SaveData, type StepRecord } from './schema';

type Unknown = Record<string, unknown>;

const isObj = (v: unknown): v is Unknown => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, def: number, min = -Infinity, max = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
const int = (v: unknown, def: number, min = -Infinity, max = Infinity): number => Math.round(num(v, def, min, max));
const str = (v: unknown, def: string, maxLen = 40): string => (typeof v === 'string' ? v.slice(0, maxLen) : def);
const bool = (v: unknown, def: boolean): boolean => (typeof v === 'boolean' ? v : def);
const FORBIDDEN = new Set(['__proto__', 'constructor', 'prototype']);

function record<T>(v: unknown, item: (x: unknown, k: string) => T | null, maxKeys = 5000): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isObj(v)) return out;
  for (const [k, x] of Object.entries(v).slice(0, maxKeys)) {
    if (k.length > 60 || FORBIDDEN.has(k)) continue;
    const parsed = item(x, k);
    if (parsed !== null) out[k] = parsed;
  }
  return out;
}

function skillStat(v: unknown, k: string): SkillStat | null {
  if (!isObj(v) || !hasSkill(k)) return null;
  const seen = int(v.seen, 0, 0);
  return { box: int(v.box, 0, 0, 5), seen, correct: int(v.correct, 0, 0, seen), lastDay: int(v.lastDay, 0, 0) };
}

function stepRecord(v: unknown, k: string): StepRecord | null {
  const n = Number(k);
  if (!isObj(v) || !Number.isInteger(n) || n < 1 || n > STEPS.length) return null;
  return { bestStars: int(v.bestStars, 0, 0, 3) as StepRecord['bestStars'], times: int(v.times, 1, 0), lastDay: int(v.lastDay, 0, 0) };
}

function settings(v: unknown): ProfileSettings {
  if (!isObj(v)) return DEFAULT_SETTINGS;
  return {
    input: v.input === 'choix' || v.input === 'clavier' ? v.input : 'auto',
    sfx: bool(v.sfx, DEFAULT_SETTINGS.sfx),
    voix: bool(v.voix, DEFAULT_SETTINGS.voix),
    speechRate: num(v.speechRate, DEFAULT_SETTINGS.speechRate, 0.6, 1.2),
    dailyGoal: int(v.dailyGoal, DEFAULT_SETTINGS.dailyGoal, 5, 30),
    chrono: bool(v.chrono, DEFAULT_SETTINGS.chrono),
  };
}

export function profile(v: unknown): Profile | null {
  if (!isObj(v) || typeof v.id !== 'string' || v.id.length === 0) return null;
  const creatures = Array.isArray(v.creatures)
    ? [...new Set(v.creatures.filter((c): c is CreatureId => CREATURES.includes(c as CreatureId)))]
    : [];
  return {
    id: str(v.id, '', 40),
    name: str(v.name, 'Explorateur', 20).trim() || 'Explorateur',
    avatar: AVATARS.includes(v.avatar as AvatarId) ? (v.avatar as AvatarId) : 'poisson',
    classe: CLASSES.includes(v.classe as Classe) ? (v.classe as Classe) : 'CP',
    createdDay: int(v.createdDay, 0, 0),
    steps: record(v.steps, stepRecord, 100),
    mastery: record(v.mastery, skillStat, 200) as MasteryMap,
    creatures,
    practice: record(v.practice, (x) => (typeof x === 'number' && x >= 0 ? Math.min(86_400, Math.round(x)) : null), 3000),
    defis: record(v.defis, (x) => (typeof x === 'number' && x >= 0 ? Math.min(999, Math.round(x)) : null), 50),
    settings: settings(v.settings),
  };
}

/** Valide une sauvegarde déjà migrée à la version courante. */
export function validateSave(v: unknown): SaveData | null {
  if (!isObj(v) || v.version !== SAVE_VERSION || !Array.isArray(v.profiles)) return null;
  const profiles: Profile[] = [];
  const ids = new Set<string>();
  for (const raw of v.profiles.slice(0, 8)) {
    const p = profile(raw);
    if (p && !ids.has(p.id)) {
      ids.add(p.id);
      profiles.push(p);
    }
  }
  const activeId = typeof v.activeId === 'string' && ids.has(v.activeId) ? v.activeId : (profiles[0]?.id ?? null);
  return { version: SAVE_VERSION, profiles, activeId, voiceURI: typeof v.voiceURI === 'string' ? v.voiceURI.slice(0, 200) : null };
}
