/**
 * État global de l'appli : sauvegarde + navigation, via un réducteur pur.
 */
import type { Profile, SaveData } from '../save/schema';

export type SessionKind = { readonly type: 'etape'; readonly step: number } | { readonly type: 'revision' };

export type Route =
  | { readonly name: 'accueil' }
  | { readonly name: 'carte'; readonly focus?: number }
  | { readonly name: 'seance'; readonly kind: SessionKind; readonly run: number }
  | { readonly name: 'defi' }
  | { readonly name: 'aquarium' }
  | { readonly name: 'parent' };

export interface AppState {
  readonly save: SaveData;
  readonly route: Route;
}

export type Action =
  | { readonly type: 'naviguer'; readonly route: Route }
  | { readonly type: 'profil'; readonly profile: Profile }
  | { readonly type: 'ajouter-profil'; readonly profile: Profile }
  | { readonly type: 'supprimer-profil'; readonly id: string }
  | { readonly type: 'choisir-profil'; readonly id: string }
  | { readonly type: 'voix'; readonly uri: string | null }
  | { readonly type: 'remplacer'; readonly save: SaveData };

export function activeProfile(s: SaveData): Profile | null {
  return s.profiles.find((p) => p.id === s.activeId) ?? null;
}

export function reducer(state: AppState, action: Action): AppState {
  const save = state.save;
  switch (action.type) {
    case 'naviguer':
      return { ...state, route: action.route };
    case 'profil':
      return { ...state, save: { ...save, profiles: save.profiles.map((p) => (p.id === action.profile.id ? action.profile : p)) } };
    case 'ajouter-profil':
      if (save.profiles.length >= 8) return state;
      return { ...state, save: { ...save, profiles: [...save.profiles, action.profile], activeId: action.profile.id }, route: { name: 'carte' } };
    case 'supprimer-profil': {
      const profiles = save.profiles.filter((p) => p.id !== action.id);
      const activeId = save.activeId === action.id ? (profiles[0]?.id ?? null) : save.activeId;
      return { ...state, save: { ...save, profiles, activeId } };
    }
    case 'choisir-profil':
      return save.profiles.some((p) => p.id === action.id) ? { ...state, save: { ...save, activeId: action.id }, route: { name: 'carte' } } : state;
    case 'voix':
      return { ...state, save: { ...save, voiceURI: action.uri } };
    case 'remplacer':
      return { save: action.save, route: { name: 'accueil' } };
  }
}
