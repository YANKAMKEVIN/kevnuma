/**
 * Racine de l'appli : état, sauvegarde automatique, voix et navigation.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { setSfxEnabled } from '../audio/sfx';
import { createSpeaker, type Speaker } from '../audio/speech';
import { dayNumber } from '../domain/mastery';
import { persist, type KeyValueStore, type LoadResult } from '../save/storage';
import { Parent } from '../ui/parent/Parent';
import { Accueil } from '../ui/screens/Accueil';
import { Aquarium } from '../ui/screens/Aquarium';
import { Carte } from '../ui/screens/Carte';
import { Defi } from '../ui/screens/Defi';
import { Seance } from '../ui/screens/Seance';
import { AppContext, type AppContextValue } from './context';
import { activeProfile, reducer, type AppState, type Route } from './state';

const CHILD_ROUTES: ReadonlySet<Route['name']> = new Set(['carte', 'seance', 'defi', 'aquarium']);

export interface AppProps {
  readonly store: KeyValueStore;
  readonly initial: LoadResult;
  readonly speaker?: Speaker;
  /** Graines fixes (tests de bout en bout reproductibles). */
  readonly deterministic?: boolean;
}

export function App({ store, initial, speaker: injected, deterministic = false }: AppProps): JSX.Element {
  const [state, dispatch] = useReducer(reducer, null, (): AppState => ({ save: initial.save, route: { name: 'accueil' } }));
  const speaker = useMemo(() => injected ?? createSpeaker(), []);
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(initial.recovered ? 'La dernière sauvegarde était abîmée : la copie de secours a été restaurée.' : null);
  const seedCounter = useRef(1);
  const profile = activeProfile(state.save);

  // Sauvegarde automatique (regroupée) à chaque changement.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      const r = persist(store, state.save);
      if (r !== 'ok') setWarning(r === 'quota' ? 'Plus de place pour sauvegarder sur cet appareil.' : 'La sauvegarde a échoué.');
    }, 200);
    return () => clearTimeout(t);
  }, [state.save]);

  useEffect(() => {
    speaker.setVoice(state.save.voiceURI);
    if (profile) {
      speaker.setRate(profile.settings.speechRate);
      setSfxEnabled(profile.settings.sfx);
    }
  }, [state.save.voiceURI, profile?.settings]);

  // Sous-titres quand aucune voix française n'est disponible.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const off = speaker.onSpeak((text) => {
      if (speaker.available) return;
      setSubtitle(text);
      clearTimeout(timer);
      timer = setTimeout(() => setSubtitle(null), 2600);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);

  const ctx: AppContextValue = useMemo(
    () => ({
      state,
      dispatch,
      speaker,
      today: () => dayNumber(new Date()),
      seed: () => (deterministic ? seedCounter.current++ : (Math.random() * 2 ** 31) >>> 0),
      go: (route: Route) => {
        speaker.cancel();
        setSubtitle(null);
        dispatch({ type: 'naviguer', route });
        window.scrollTo(0, 0);
      },
    }),
    [state],
  );

  const route: Route = CHILD_ROUTES.has(state.route.name) && !profile ? { name: 'accueil' } : state.route;
  return (
    <AppContext.Provider value={ctx}>
      {screen(route)}
      {subtitle && (
        <div class="sous-titre" role="status" data-testid="sous-titre">
          {subtitle}
        </div>
      )}
      {warning && (
        <div class="alerte" role="alert">
          <span>{warning}</span>
          <button type="button" onClick={() => setWarning(null)} aria-label="Fermer">
            ×
          </button>
        </div>
      )}
    </AppContext.Provider>
  );
}

function screen(route: Route): JSX.Element {
  switch (route.name) {
    case 'accueil':
      return <Accueil />;
    case 'carte':
      return <Carte focus={route.focus} />;
    case 'seance':
      return <Seance key={route.run} kind={route.kind} />;
    case 'defi':
      return <Defi />;
    case 'aquarium':
      return <Aquarium />;
    case 'parent':
      return <Parent />;
  }
}
