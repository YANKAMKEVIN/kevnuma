/**
 * Défi des tables : 60 secondes (ou 20 calculs sans chrono si le parent l'a choisi).
 */
import type { JSX } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { useApp, useProfile } from '../../app/context';
import { playSfx } from '../../audio/sfx';
import { answerDefi, DEFI_COUNT, DEFI_SECONDS, DEFI_SETS, medal, startDefi, type Defi as DefiState } from '../../domain/defi';
import { Icon } from '../components/icons';
import { Bouton, Confettis, EnTete, Numa } from '../components/kit';
import { Clavier } from '../exercices/Reponses';

type Phase = { name: 'menu' } | { name: 'jeu'; defi: DefiState; left: number } | { name: 'fin'; defi: DefiState; best: boolean };

export function Defi(): JSX.Element {
  const { go, seed } = useApp();
  const [profile, setProfile] = useProfile();
  const chrono = profile.settings.chrono;
  const [phase, setPhase] = useState<Phase>({ name: 'menu' });
  const [typed, setTyped] = useState('');
  const [flash, setFlash] = useState<'ok' | 'ko' | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const end = (d: DefiState): void => {
    const prev = profile.defis[d.set.id] ?? 0;
    const best = d.correct > prev;
    if (best) setProfile({ ...profile, defis: { ...profile.defis, [d.set.id]: d.correct } });
    playSfx('fanfare');
    setPhase({ name: 'fin', defi: d, best });
  };

  // Chronomètre.
  useEffect(() => {
    if (phase.name !== 'jeu' || !chrono) return;
    const t = setInterval(() => {
      const p = phaseRef.current;
      if (p.name !== 'jeu') return;
      if (p.left <= 1) end(p.defi);
      else setPhase({ ...p, left: p.left - 1 });
    }, 1000);
    return () => clearInterval(t);
  }, [phase.name]);

  if (phase.name === 'menu') {
    return (
      <main class="ecran defi" data-testid="defi-menu">
        <EnTete titre="Défi des tables" onRetour={() => go({ name: 'carte' })} />
        <div class="defi__intro">
          <Numa pose="encourage" size={110} />
          <p>{chrono ? `Un maximum de bonnes réponses en ${DEFI_SECONDS} secondes !` : `${DEFI_COUNT} calculs, prends ton temps.`}</p>
        </div>
        <ul class="defi__series">
          {DEFI_SETS.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                class="serie"
                data-testid={`serie-${s.id}`}
                onClick={() => {
                  setTyped('');
                  setPhase({ name: 'jeu', defi: startDefi(s.id, seed()), left: DEFI_SECONDS });
                }}
              >
                <span class="serie__nom">{s.label}</span>
                <span class="serie__record">
                  <Icon name="trophee" size={18} /> {profile.defis[s.id] ?? 0}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
    );
  }

  if (phase.name === 'fin') {
    const m = chrono ? medal(phase.defi.correct) : null;
    return (
      <main class="ecran defi defi--fin" data-testid="defi-fin">
        {phase.best && <Confettis />}
        <div class="bilan__carte">
          <Numa pose={phase.best ? 'bravo' : 'joie'} size={140} />
          <h1 class="bilan__titre">{phase.best ? 'Nouveau record !' : 'Défi terminé !'}</h1>
          <p class="bilan__score" data-testid="defi-score">
            <strong>{phase.defi.correct}</strong> bonne{phase.defi.correct > 1 ? 's' : ''} réponse{phase.defi.correct > 1 ? 's' : ''} sur {phase.defi.answered}
          </p>
          {m && <p class={`medaille medaille--${m}`}>Médaille {m === 'or' ? 'd’or' : m === 'argent' ? 'd’argent' : 'de bronze'}</p>}
          {phase.defi.mistakes.length > 0 && (
            <div class="defi__erreurs">
              <p>À revoir :</p>
              <ul>
                {phase.defi.mistakes.slice(0, 6).map((q, i) => (
                  <li key={i}>
                    {q.a} × {q.b} = <strong>{q.answer}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div class="bilan__actions">
          <Bouton tone="ecume" icon="carte" onClick={() => go({ name: 'carte' })}>
            Carte
          </Bouton>
          <Bouton tone="soleil" icon="boucle" big onClick={() => setPhase({ name: 'menu' })} testid="defi-rejouer">
            Rejouer
          </Bouton>
        </div>
      </main>
    );
  }

  const { defi, left } = phase;
  const submit = (): void => {
    if (!typed) return;
    const r = answerDefi(defi, Number(typed));
    playSfx(r.ok ? 'bon' : 'oups');
    setFlash(r.ok ? 'ok' : 'ko');
    setTimeout(() => setFlash(null), 350);
    setTyped('');
    if (!chrono && r.defi.answered >= DEFI_COUNT) end(r.defi);
    else setPhase({ name: 'jeu', defi: r.defi, left });
  };
  return (
    <main class={`ecran defi defi--jeu${flash ? ` defi--${flash}` : ''}`} data-testid="defi-jeu" data-reponse={defi.current.answer}>
      <header class="defi__haut">
        <button type="button" class="rond rond--ecume" aria-label="Arrêter" onClick={() => end(defi)} data-testid="defi-stop">
          <Icon name="croix" />
        </button>
        {chrono ? (
          <div class="minuteur" role="timer" aria-label={`${left} secondes`}>
            <span class="minuteur__barre" style={{ width: `${(left / DEFI_SECONDS) * 100}%` }} />
            <span class="minuteur__texte">
              <Icon name="chrono" size={18} /> {left} s
            </span>
          </div>
        ) : (
          <div class="minuteur">
            <span class="minuteur__texte">
              {defi.answered + 1} / {DEFI_COUNT}
            </span>
          </div>
        )}
        <span class="compteur compteur--etoiles" data-testid="defi-points">
          <Icon name="check" size={20} /> {defi.correct}
        </span>
      </header>
      <p class="expression expression--defi">
        {defi.current.a} × {defi.current.b} = <span class={`inconnue${typed ? ' inconnue--pleine' : ''}`}>{typed || '?'}</span>
      </p>
      <Clavier value={typed} onChange={setTyped} onSubmit={submit} decimal={false} locked={false} />
    </main>
  );
}
