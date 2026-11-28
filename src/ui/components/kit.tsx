/**
 * Briques d'interface partagées : boutons, en-tête, Numa, étoiles, confettis.
 */
import type { ComponentChildren, JSX } from 'preact';
import { numaUrl, objetUrl, type NumaPose } from '../../app/assets';
import { playSfx } from '../../audio/sfx';
import { Icon, type IconName } from './icons';

export type Tone = 'lagon' | 'soleil' | 'corail' | 'algue' | 'ocean' | 'orchidee' | 'ecume';

export function Bouton(props: {
  children: ComponentChildren;
  onClick: () => void;
  tone?: Tone;
  icon?: IconName;
  big?: boolean;
  disabled?: boolean;
  testid?: string;
  label?: string;
}): JSX.Element {
  const { tone = 'lagon', big, icon } = props;
  return (
    <button
      type="button"
      class={`bouton bouton--${tone}${big ? ' bouton--grand' : ''}`}
      disabled={props.disabled}
      data-testid={props.testid}
      aria-label={props.label}
      onClick={() => {
        playSfx('tap');
        props.onClick();
      }}
    >
      {icon && <Icon name={icon} size={big ? 28 : 22} />}
      <span>{props.children}</span>
    </button>
  );
}

export function BoutonRond(props: {
  icon: IconName;
  label: string;
  onClick: () => void;
  tone?: Tone;
  testid?: string;
  pulse?: boolean;
  badge?: string | number | undefined;
}): JSX.Element {
  return (
    <button
      type="button"
      class={`rond rond--${props.tone ?? 'ecume'}${props.pulse ? ' rond--pulse' : ''}`}
      aria-label={props.label}
      title={props.label}
      data-testid={props.testid}
      onClick={() => {
        playSfx('tap');
        props.onClick();
      }}
    >
      <Icon name={props.icon} />
      {props.badge !== undefined && <span class="rond__badge">{props.badge}</span>}
    </button>
  );
}

export function Numa({ pose = 'idle', size = 120, class: cls = '' }: { pose?: NumaPose; size?: number; class?: string }): JSX.Element {
  return <img class={`numa numa--${pose} ${cls}`} src={numaUrl(pose)} alt="Numa" width={size} height={size} draggable={false} />;
}

export function Objet({ id, size = 48 }: { id: string; size?: number }): JSX.Element {
  return <img class="objet" src={objetUrl(id)} alt="" width={size} height={size} draggable={false} decoding="async" />;
}

export function Etoiles({ n, max = 3, size = 22 }: { n: number; max?: number; size?: number }): JSX.Element {
  return (
    <span class="etoiles" role="img" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} class={i < n ? 'etoile etoile--on' : 'etoile'}>
          <Icon name="etoile" size={size} />
        </span>
      ))}
    </span>
  );
}

export function Bulle({ children, class: cls = '' }: { children: ComponentChildren; class?: string }): JSX.Element {
  return (
    <div class={`bulle ${cls}`} role="status" aria-live="polite">
      {children}
    </div>
  );
}

export function EnTete(props: { titre: string; onRetour: () => void; children?: ComponentChildren }): JSX.Element {
  return (
    <header class="entete">
      <BoutonRond icon="retour" label="Retour" onClick={props.onRetour} testid="retour" />
      <h1 class="entete__titre">{props.titre}</h1>
      <div class="entete__droite">{props.children}</div>
    </header>
  );
}

const CONFETTI = ['#FF7A59', '#FFC23D', '#4CC27A', '#1FB5B0', '#9A6BF0', '#FF8EB0', '#2C6FD6'];

export function Confettis({ count = 30 }: { count?: number }): JSX.Element {
  return (
    <div class="confettis" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: CONFETTI[i % CONFETTI.length],
            animationDelay: `${(i % 7) * 0.08}s`,
            animationDuration: `${1.6 + (i % 5) * 0.25}s`,
            borderRadius: i % 3 === 0 ? '50%' : '3px',
          }}
        />
      ))}
    </div>
  );
}

/** Feuille modale simple (dialogue accessible). */
export function Feuille(props: { titre: string; onClose: () => void; children: ComponentChildren; testid?: string }): JSX.Element {
  return (
    <div class="voile" onClick={props.onClose}>
      <div
        class="feuille"
        role="dialog"
        aria-modal="true"
        aria-label={props.titre}
        data-testid={props.testid}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" class="feuille__fermer" aria-label="Fermer" onClick={props.onClose} data-testid="fermer">
          <Icon name="croix" />
        </button>
        {props.children}
      </div>
    </div>
  );
}
