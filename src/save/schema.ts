/**
 * Format de la sauvegarde (version courante) et valeurs par défaut.
 */
import type { CreatureId } from '../domain/curriculum';
import type { MasteryMap } from '../domain/mastery';
import type { InputPref } from '../domain/session';
import type { Classe } from '../domain/skills';
import type { ObjetId } from '../domain/types';

export const SAVE_VERSION = 1;

/** Les avatars reprennent les objets de la mer. */
export type AvatarId = Extract<ObjetId, 'poisson' | 'crabe' | 'tortue' | 'etoile' | 'coquillage' | 'bouee'>;
export const AVATARS: readonly AvatarId[] = ['poisson', 'crabe', 'tortue', 'etoile', 'coquillage', 'bouee'];

export interface StepRecord {
  readonly bestStars: 0 | 1 | 2 | 3;
  readonly times: number;
  readonly lastDay: number;
}

export interface ProfileSettings {
  readonly input: InputPref;
  readonly sfx: boolean;
  /** Lire les consignes à voix haute automatiquement. */
  readonly voix: boolean;
  /** Vitesse de la voix (0,6 – 1,2). */
  readonly speechRate: number;
  /** Objectif quotidien en minutes. */
  readonly dailyGoal: number;
  /** Autoriser le défi chronométré. */
  readonly chrono: boolean;
}

export interface Profile {
  readonly id: string;
  readonly name: string;
  readonly avatar: AvatarId;
  readonly classe: Classe;
  readonly createdDay: number;
  /** Étapes réussies, par numéro. */
  readonly steps: Readonly<Record<string, StepRecord>>;
  readonly mastery: MasteryMap;
  /** Créatures de l'aquarium, dans l'ordre d'obtention. */
  readonly creatures: readonly CreatureId[];
  /** Secondes de pratique par jour. */
  readonly practice: Readonly<Record<string, number>>;
  /** Meilleur score au défi, par série de tables. */
  readonly defis: Readonly<Record<string, number>>;
  readonly settings: ProfileSettings;
}

export interface SaveData {
  readonly version: typeof SAVE_VERSION;
  readonly profiles: readonly Profile[];
  readonly activeId: string | null;
  /** Voix choisie par le parent (identifiant navigateur). */
  readonly voiceURI: string | null;
}

export const DEFAULT_SETTINGS: ProfileSettings = {
  input: 'auto',
  sfx: true,
  voix: true,
  speechRate: 0.95,
  dailyGoal: 10,
  chrono: true,
};

export function emptySave(): SaveData {
  return { version: SAVE_VERSION, profiles: [], activeId: null, voiceURI: null };
}

export function newProfile(id: string, name: string, avatar: AvatarId, classe: Classe, day: number): Profile {
  return {
    id,
    name,
    avatar,
    classe,
    createdDay: day,
    steps: {},
    mastery: {},
    creatures: [],
    practice: {},
    defis: {},
    settings: DEFAULT_SETTINGS,
  };
}
