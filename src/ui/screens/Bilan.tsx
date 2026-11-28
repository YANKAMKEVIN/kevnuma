/**
 * Fin de séance : étoiles, score, créature gagnée, étape suivante.
 */
import type { JSX } from 'preact';
import { creatureUrl } from '../../app/assets';
import type { SessionKind } from '../../app/state';
import { CREATURE_NOMS, STEPS, step } from '../../domain/curriculum';
import type { StepOutcome } from '../../domain/progress';
import { score, type ExerciseResult } from '../../domain/session';
import { Bouton, Confettis, Etoiles, Numa } from '../components/kit';

const FEMININES: ReadonlySet<string> = new Set(['tortue-marine', 'pieuvre', 'meduse', 'raie', 'baleine']);

const MOTS: Readonly<Record<1 | 2 | 3, string>> = {
  3: 'Incroyable, un sans-faute ou presque !',
  2: 'Très beau travail !',
  1: 'Étape terminée ! Tu peux rejouer pour gagner plus d’étoiles.',
};

export function Bilan(props: {
  kind: SessionKind;
  results: readonly ExerciseResult[];
  stars: 1 | 2 | 3;
  outcome: StepOutcome | null;
  onCarte: () => void;
  onRejouer: () => void;
  onSuivant: (n: number) => void;
}): JSX.Element {
  const { kind, results, stars, outcome } = props;
  const ok = score(results);
  const etape = kind.type === 'etape' ? step(kind.step) : null;
  const nextN = etape && etape.n < STEPS.length ? etape.n + 1 : null;
  const creature = outcome?.creature ?? null;
  return (
    <main class="ecran bilan" data-testid="bilan">
      <Confettis />
      <div class="bilan__carte">
        <Numa pose={stars === 3 ? 'bravo' : 'joie'} size={150} class="bilan__numa" />
        <h1 class="bilan__titre">{etape ? (etape.tresor ? 'Trésor trouvé !' : 'Étape réussie !') : 'Révision réussie !'}</h1>
        {etape && <p class="bilan__sous-titre">{etape.titre}</p>}
        {etape && (
          <div class="bilan__etoiles" data-etoiles={stars}>
            <Etoiles n={stars} size={56} />
          </div>
        )}
        <p class="bilan__score" data-testid="score">
          <strong>{ok}</strong> sur {results.length} du premier coup
        </p>
        <p class="bilan__mot">{etape ? MOTS[stars] : 'Tes souvenirs sont bien rangés. À demain !'}</p>
        {outcome && outcome.stars > outcome.previousStars && outcome.previousStars > 0 && <p class="bilan__record">Nouveau record sur cette étape !</p>}
        {creature && (
          <div class="bilan__creature" data-testid="creature-gagnee">
            <img src={creatureUrl(creature)} alt="" width={120} height={120} />
            <p>
              {FEMININES.has(creature) ? 'Une' : 'Un'} <strong>{CREATURE_NOMS[creature].toLowerCase()}</strong> rejoint ton aquarium !
            </p>
          </div>
        )}
      </div>
      <div class="bilan__actions">
        {etape && (
          <Bouton tone="ecume" icon="boucle" onClick={props.onRejouer} testid="rejouer">
            Rejouer
          </Bouton>
        )}
        <Bouton tone="ecume" icon="carte" onClick={props.onCarte} testid="continuer-carte">
          Carte
        </Bouton>
        {nextN && (
          <Bouton tone="soleil" icon="jouer" big onClick={() => props.onSuivant(nextN)} testid="etape-suivante">
            Étape suivante
          </Bouton>
        )}
      </div>
    </main>
  );
}
