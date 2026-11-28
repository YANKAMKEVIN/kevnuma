/**
 * Affichage du calcul et zones de réponse : choix, clavier numérique, signes.
 */
import type { JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import { playSfx } from '../../audio/sfx';
import { Icon } from '../components/icons';

/** Fraction empilée (3/4 → trois quarts). */
export function Frac({ n, d }: { n: string; d: string }): JSX.Element {
  return (
    <span class="frac" aria-label={`${n} sur ${d}`}>
      <span class="frac__n">{n}</span>
      <span class="frac__d">{d}</span>
    </span>
  );
}

/** Texte avec fractions empilées et « ? » mis en valeur (rempli par la saisie). */
export function Texte({ text, typed, etat, inconnue = false }: { text: string; typed?: string | undefined; etat?: string | undefined; inconnue?: boolean }): JSX.Element {
  const parts = text.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').split(inconnue ? /(\d+\/\d+|\?)/g : /(\d+\/\d+)/g).filter((p) => p !== '');
  return (
    <>
      {parts.map((p, i) => {
        const f = /^(\d+)\/(\d+)$/.exec(p);
        if (f) return <Frac key={i} n={f[1]!} d={f[2]!} />;
        if (p === '?') {
          return (
            <span key={i} class={`inconnue${typed ? ' inconnue--pleine' : ''}${etat ? ` inconnue--${etat}` : ''}`} data-testid="inconnue">
              {typed || '?'}
            </span>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

export function Choix(props: {
  choices: readonly string[];
  disabled: readonly string[];
  good: string | null;
  locked: boolean;
  onPick: (c: string) => void;
}): JSX.Element {
  const long = props.choices.some((c) => c.length > 9);
  return (
    <div class={`choix${long ? ' choix--long' : ''} choix--${props.choices.length}`} role="group" aria-label="Réponses">
      {props.choices.map((c) => {
        const off = props.disabled.includes(c);
        return (
          <button
            type="button"
            key={c}
            class={`choix__btn${off ? ' choix__btn--faux' : ''}${props.good === c ? ' choix__btn--juste' : ''}`}
            disabled={off || props.locked}
            data-testid="choix"
            data-choix={c}
            onClick={() => props.onPick(c)}
          >
            <Texte text={c} />
          </button>
        );
      })}
    </div>
  );
}

export function Signes(props: { disabled: readonly string[]; good: string | null; locked: boolean; onPick: (c: string) => void }): JSX.Element {
  const labels: Record<string, string> = { '<': 'plus petit que', '=': 'égal à', '>': 'plus grand que' };
  return (
    <div class="signes" role="group" aria-label="Signes">
      {['<', '=', '>'].map((s) => (
        <button
          type="button"
          key={s}
          class={`signes__btn${props.disabled.includes(s) ? ' choix__btn--faux' : ''}${props.good === s ? ' choix__btn--juste' : ''}`}
          disabled={props.disabled.includes(s) || props.locked}
          aria-label={labels[s]}
          data-testid="choix"
          data-choix={s}
          onClick={() => props.onPick(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

const MAX_DIGITS = 9;

export function Clavier(props: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  decimal: boolean;
  locked: boolean;
}): JSX.Element {
  const { value, onChange, decimal, locked } = props;
  const press = (k: string): void => {
    if (locked) return;
    playSfx('tap');
    if (k === 'del') return onChange(value.slice(0, -1));
    if (k === ',') {
      if (!decimal || value.includes(',')) return;
      return onChange((value || '0') + ',');
    }
    if (value.replace(',', '').length >= MAX_DIGITS) return;
    onChange(value === '0' ? k : value + k);
  };
  // Clavier physique (tablette avec clavier, ordinateur).
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key >= '0' && e.key <= '9') press(e.key);
      else if (e.key === ',' || e.key === '.') press(',');
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Enter' && value) props.onSubmit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', decimal ? ',' : '', '0', 'del'];
  return (
    <div class="clavier" role="group" aria-label="Clavier">
      <div class="clavier__touches">
        {keys.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button
              type="button"
              key={k}
              class={`touche${k === 'del' ? ' touche--effacer' : ''}`}
              disabled={locked}
              aria-label={k === 'del' ? 'Effacer' : k === ',' ? 'Virgule' : k}
              data-testid={`touche-${k === ',' ? 'virgule' : k}`}
              onClick={() => press(k)}
            >
              {k === 'del' ? <Icon name="effacer" size={30} /> : k}
            </button>
          ),
        )}
      </div>
      <button type="button" class="touche touche--valider" disabled={locked || value === '' || value.endsWith(',')} data-testid="valider" onClick={props.onSubmit}>
        <Icon name="valider" size={30} />
        <span>Valider</span>
      </button>
    </div>
  );
}
