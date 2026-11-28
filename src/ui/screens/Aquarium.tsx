/**
 * L'aquarium : les créatures gagnées nagent, les autres attendent leur île.
 */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { creatureUrl } from '../../app/assets';
import { useApp, useProfile } from '../../app/context';
import { CREATURE_NOMS, CREATURES, ILES, STEPS, type CreatureId } from '../../domain/curriculum';
import { EnTete, Feuille } from '../components/kit';

const ORIGINE: Readonly<Record<string, number>> = Object.fromEntries(STEPS.flatMap((s) => (s.creature ? [[s.creature, s.n]] : [])));

export function Aquarium(): JSX.Element {
  const { go } = useApp();
  const [profile] = useProfile();
  const [zoom, setZoom] = useState<CreatureId | null>(null);
  const owned = new Set(profile.creatures);
  return (
    <main class="ecran aquarium" data-testid="aquarium">
      <EnTete titre="Mon aquarium" onRetour={() => go({ name: 'carte' })}>
        <span class="compteur">{owned.size} / {CREATURES.length}</span>
      </EnTete>
      <div class="aquarium__bassin">
        <div class="bulles" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 53) % 100}%`, animationDelay: `${(i % 7) * 0.7}s`, width: `${6 + (i % 4) * 4}px`, height: `${6 + (i % 4) * 4}px` }} />
          ))}
        </div>
        <ul class="aquarium__grille">
          {CREATURES.map((c, i) => {
            const has = owned.has(c);
            const n = ORIGINE[c]!;
            const ile = ILES[Math.ceil(n / 8) - 1]!;
            return (
              <li key={c}>
                <button
                  type="button"
                  class={`creature${has ? ' creature--la' : ' creature--absente'}`}
                  style={{ animationDelay: `${i * 0.37}s` }}
                  data-testid={`creature-${c}`}
                  aria-label={has ? CREATURE_NOMS[c] : `Créature mystère de l’${ile.nom}`}
                  onClick={() => has && setZoom(c)}
                >
                  <img src={creatureUrl(c)} alt="" width={110} height={110} draggable={false} />
                  <span class="creature__nom">{has ? CREATURE_NOMS[c] : '?'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p class="aquarium__aide">Chaque île cache deux créatures : à la 4e étape et dans son trésor.</p>
      {zoom && (
        <Feuille titre={CREATURE_NOMS[zoom]} onClose={() => setZoom(null)}>
          <div class="zoom-creature">
            <img src={creatureUrl(zoom)} alt="" width={220} height={220} />
            <h2>{CREATURE_NOMS[zoom]}</h2>
            <p>Trouvé sur l’{ILES[Math.ceil(ORIGINE[zoom]! / 8) - 1]!.nom}.</p>
          </div>
        </Feuille>
      )}
    </main>
  );
}
