/**
 * Une séance : 10 exercices (12 pour un trésor), deux essais chacun, puis
 * correction expliquée par Numa. Le bilan s'affiche à la fin.
 */
import type { JSX } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useApp, useProfile } from '../../app/context';
import { sceneUrl } from '../../app/assets';
import type { SessionKind } from '../../app/state';
import { playSfx } from '../../audio/sfx';
import { step } from '../../domain/curriculum';
import { spoken } from '../../domain/format';
import { completeRevision, completeStep, currentStep, revisionSkills, type StepOutcome } from '../../domain/progress';
import { answer, next, startSession, type Session } from '../../domain/session';
import { BoutonRond, Bouton, Numa, Bulle } from '../components/kit';
import { Choix, Clavier, Signes, Texte } from '../exercices/Reponses';
import { Visuel } from '../visuels/Visuel';
import { Bilan } from './Bilan';

type Phase = 'question' | 'juste' | 'reessaie' | 'corrige';

const BRAVOS = ['Bravo !', 'Super !', 'Génial !', 'Exactement !', 'Bien joué !', 'Parfait !', 'Tu assures !', 'Excellent !'];
const PRESQUE = ['Presque ! Essaie encore.', 'Pas tout à fait… Réessaie !', 'Oups ! Regarde bien et réessaie.'];
/** Temps maximal compté par exercice (l'enfant a pu s'absenter). */
const MAX_SECONDS_PER_EXERCISE = 90;

export function Seance({ kind }: { kind: SessionKind }): JSX.Element {
  const { speaker, go, today, seed } = useApp();
  const [profile, setProfile] = useProfile();
  const day = today();

  const config = useMemo(() => {
    const skills = kind.type === 'etape' ? step(kind.step).skills : revisionSkills(profile, day);
    const fallback = step(currentStep(profile)).skills;
    const tresor = kind.type === 'etape' && step(kind.step).tresor;
    return {
      skills: skills.length ? skills : fallback,
      length: tresor ? 12 : 10,
      seed: seed(),
      input: profile.settings.input,
      ...(tresor ? { minLevel: 1 as const } : {}),
    };
  }, []);

  const [session, setSession] = useState<Session>(() => startSession(config, profile.mastery));
  const [phase, setPhase] = useState<Phase>('question');
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<StepOutcome | { profile: null; stars: 1 | 2 | 3 } | null>(null);
  const seconds = useRef(0);
  const shownAt = useRef(Date.now());
  const ex = session.current;
  const ile = kind.type === 'etape' ? step(kind.step).ile : step(currentStep(profile)).ile;

  const say = (text: string): void => {
    speaker.cancel();
    void speaker.say(text);
  };
  const consigne = (): string => ex.speech ?? `${spoken(ex.prompt)} ${ex.expression ? spoken(ex.expression) : ''}`;

  // Consigne lue à l'arrivée de chaque exercice.
  useEffect(() => {
    shownAt.current = Date.now();
    if (profile.settings.voix && !session.finished) say(consigne());
  }, [ex.id]);

  const countTime = (): void => {
    seconds.current += Math.min(MAX_SECONDS_PER_EXERCISE, (Date.now() - shownAt.current) / 1000);
    shownAt.current = Date.now();
  };

  const finish = (s: Session): void => {
    countTime();
    if (kind.type === 'etape') {
      const r = completeStep(profile, kind.step, s.results, day, seconds.current);
      setProfile(r.profile);
      setOutcome(r);
      playSfx('fanfare');
    } else {
      const p = completeRevision(profile, s.results, day, seconds.current);
      setProfile(p);
      setOutcome({ profile: null, stars: 3 });
      playSfx('fanfare');
    }
  };

  const advance = (s: Session): void => {
    countTime();
    const n = next(s);
    setTyped('');
    setMessage(null);
    setPhase('question');
    if (n.finished) {
      setSession(n);
      finish(n);
    } else setSession(n);
  };

  const submit = (given: string): void => {
    if (phase === 'juste' || phase === 'corrige') return;
    const r = answer(session, given);
    setSession(r.session);
    if (r.outcome === 'juste') {
      playSfx('bon');
      setPhase('juste');
      const bravo = BRAVOS[(session.results.length + session.config.seed) % BRAVOS.length]!;
      setMessage(bravo);
      if (profile.settings.voix) say(bravo);
      setTimeout(() => advance(r.session), 1100);
    } else if (r.outcome === 'reessaie') {
      playSfx('oups');
      setPhase('reessaie');
      setTyped('');
      const m = PRESQUE[session.results.length % PRESQUE.length]!;
      setMessage(m);
      if (profile.settings.voix) say(m);
    } else {
      playSfx('oups');
      setPhase('corrige');
      setMessage(null);
      setTyped('');
      say(spoken(ex.help.text));
    }
  };

  if (outcome) {
    return (
      <Bilan
        kind={kind}
        results={session.results}
        stars={outcome.stars}
        outcome={outcome.profile ? (outcome as StepOutcome) : null}
        onCarte={() => go({ name: 'carte', ...(kind.type === 'etape' ? { focus: kind.step } : {}) })}
        onRejouer={() => go({ name: 'seance', kind, run: Date.now() })}
        onSuivant={(n) => go({ name: 'seance', kind: { type: 'etape', step: n }, run: Date.now() })}
      />
    );
  }

  const locked = phase === 'juste' || phase === 'corrige';
  const total = session.config.length;
  const done = session.results.length;
  const titre = kind.type === 'etape' ? step(kind.step).titre : 'Révisions';
  const decimal = ex.answer.includes(',');

  return (
    <div class="seance-fond" style={{ backgroundImage: `url(${sceneUrl(`scene-${ile}`)})` }}>
      <main
        class={`ecran seance seance--${phase}`}
        data-testid="seance"
        data-reponse={ex.answer}
        data-mode={ex.mode}
        data-skill={ex.skill}
        data-niveau={ex.level}
      >
        <header class="seance__haut">
          <BoutonRond icon="croix" label="Quitter la séance" onClick={() => go({ name: 'carte' })} testid="quitter" />
          <div class="perles" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={`${titre} : exercice ${done + 1} sur ${total}`}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} class={`perle${i < done ? (session.results[i]!.firstTry ? ' perle--or' : ' perle--ok') : ''}${i === done ? ' perle--ici' : ''}`} />
            ))}
          </div>
          <BoutonRond icon="son" label="Réécouter la consigne" onClick={() => say(consigne())} testid="ecouter" />
        </header>

        <section class={`carte-exo${phase === 'reessaie' ? ' secoue' : ''}`} key={ex.id}>
          <p class="carte-exo__consigne" data-testid="consigne">
            <Texte text={ex.prompt} />
          </p>
          {ex.visual && <Visuel v={ex.visual} />}
          {ex.expression && (
            <p class="expression" data-testid="expression">
              <Texte inconnue text={ex.expression} typed={ex.mode === 'clavier' ? typed : phase === 'juste' ? ex.answer : undefined} etat={phase === 'juste' ? 'juste' : undefined} />
            </p>
          )}
          {ex.mode === 'clavier' && !ex.expression && (
            <p class="expression expression--saisie" data-testid="saisie">
              <span class={`inconnue${typed ? ' inconnue--pleine' : ''}${phase === 'juste' ? ' inconnue--juste' : ''}`}>{typed || '?'}</span>
            </p>
          )}
        </section>

        <section class="seance__reponse">
          {ex.mode === 'choix' && <Choix choices={ex.choices} disabled={session.tried} good={phase === 'juste' ? ex.answer : null} locked={locked} onPick={submit} />}
          {ex.mode === 'signe' && <Signes disabled={session.tried} good={phase === 'juste' ? ex.answer : null} locked={locked} onPick={submit} />}
          {ex.mode === 'clavier' && <Clavier value={typed} onChange={setTyped} onSubmit={() => submit(typed)} decimal={decimal} locked={locked} />}
        </section>

        {message && (
          <div class={`retour retour--${phase}`} data-testid="retour-message">
            <Numa pose={phase === 'juste' ? 'joie' : 'encourage'} size={84} />
            <Bulle>{message}</Bulle>
          </div>
        )}

        {phase === 'corrige' && (
          <div class="correction" role="dialog" aria-label="Correction" data-testid="correction">
            <div class="correction__carte">
              <div class="correction__tete">
                <Numa pose="reflechit" size={96} />
                <div>
                  <p class="correction__titre">Regarde bien :</p>
                  <p class="correction__reponse">
                    La réponse est <strong data-testid="bonne-reponse"><Texte text={ex.answer} /></strong>
                  </p>
                </div>
              </div>
              <p class="correction__aide">
                <Texte text={ex.help.text} />
              </p>
              {ex.help.visual && <Visuel v={ex.help.visual} compact />}
              <div class="correction__actions">
                <BoutonRond icon="son" label="Réécouter l'explication" onClick={() => say(spoken(ex.help.text))} />
                <Bouton tone="soleil" icon="check" big onClick={() => advance(session)} testid="compris">
                  J'ai compris
                </Bouton>
              </div>
            </div>
          </div>
        )}
        <p class="sr-only" aria-live="polite">
          {phase === 'juste' ? `Bonne réponse : ${ex.answer}` : ''}
        </p>
      </main>
    </div>
  );
}
