/**
 * Espace parents : barrière, puis progrès, réglages, données et méthode.
 */
import type { JSX } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { createRng } from '../../domain/rng';
import { Icon, type IconName } from '../components/icons';
import { Bouton, EnTete } from '../components/kit';
import { checkGate, makeGate } from './gate';
import { Methode } from './Methode';
import { Progres } from './Progres';
import { Donnees, Reglages } from './Reglages';

type Onglet = 'progres' | 'reglages' | 'donnees' | 'methode';
const ONGLETS: readonly { id: Onglet; label: string; icon: IconName }[] = [
  { id: 'progres', label: 'Progrès', icon: 'graphique' },
  { id: 'reglages', label: 'Réglages', icon: 'reglages' },
  { id: 'donnees', label: 'Données', icon: 'telecharger' },
  { id: 'methode', label: 'Méthode', icon: 'livre' },
];

export function Parent(): JSX.Element {
  const { go, state } = useApp();
  const [open, setOpen] = useState(false);
  const [onglet, setOnglet] = useState<Onglet>('progres');
  const retour = (): void => go(state.save.activeId && open ? { name: 'accueil' } : { name: 'accueil' });
  if (!open) return <Barriere onOpen={() => setOpen(true)} onCancel={retour} />;
  return (
    <main class="ecran parent" data-testid="parent">
      <EnTete titre="Espace parents" onRetour={retour} />
      <nav class="onglets" role="tablist">
        {ONGLETS.map((o) => (
          <button
            type="button"
            role="tab"
            key={o.id}
            aria-selected={onglet === o.id}
            class={`onglet${onglet === o.id ? ' onglet--actif' : ''}`}
            data-testid={`onglet-${o.id}`}
            onClick={() => setOnglet(o.id)}
          >
            <Icon name={o.icon} size={20} />
            <span>{o.label}</span>
          </button>
        ))}
      </nav>
      <div class="parent__contenu" role="tabpanel">
        {onglet === 'progres' && <Progres />}
        {onglet === 'reglages' && <Reglages />}
        {onglet === 'donnees' && <Donnees />}
        {onglet === 'methode' && <Methode />}
      </div>
    </main>
  );
}

function Barriere({ onOpen, onCancel }: { onOpen: () => void; onCancel: () => void }): JSX.Element {
  const [salt, setSalt] = useState(0);
  const gate = useMemo(() => makeGate(createRng(Date.now() + salt)), [salt]);
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);
  return (
    <main class="ecran barriere" data-testid="barriere">
      <EnTete titre="Espace parents" onRetour={onCancel} />
      <div class="barriere__carte">
        <Icon name="cadenas" size={40} />
        <p>Cet espace est réservé aux adultes. Pour entrer, calculez :</p>
        <p class="barriere__question" data-testid="question" data-reponse={gate.answer}>
          {gate.a} × {gate.b} = <span class="inconnue inconnue--pleine">{value || '?'}</span>
        </p>
        {error && <p class="barriere__erreur" role="alert">Ce n’est pas ça. Un nouveau calcul vous est proposé.</p>}
        <div class="pave">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
            <button type="button" key={d} class="touche" data-testid={`touche-${d}`} onClick={() => value.length < 4 && setValue(value + d)}>
              {d}
            </button>
          ))}
          <button type="button" class="touche touche--effacer" aria-label="Effacer" onClick={() => setValue(value.slice(0, -1))}>
            <Icon name="effacer" size={26} />
          </button>
        </div>
        <Bouton
          tone="ocean"
          icon="valider"
          disabled={!value}
          testid="valider-barriere"
          onClick={() => {
            if (checkGate(gate, value)) onOpen();
            else {
              setError(true);
              setValue('');
              setSalt(salt + 1);
            }
          }}
        >
          Entrer
        </Bouton>
      </div>
    </main>
  );
}
