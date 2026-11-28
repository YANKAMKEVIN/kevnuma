/**
 * Icônes d'interface dessinées au trait (24 × 24), arrondies comme le reste de la DA.
 */
import type { JSX } from 'preact';

export type IconName =
  | 'retour' | 'son' | 'etoile' | 'cadenas' | 'poisson' | 'eclair' | 'boucle' | 'effacer' | 'valider'
  | 'plus' | 'check' | 'croix' | 'maison' | 'reglages' | 'telecharger' | 'importer' | 'chrono' | 'flamme'
  | 'carte' | 'jouer' | 'livre' | 'corbeille' | 'graphique' | 'ampoule' | 'trophee';

const PATHS: Readonly<Record<IconName, JSX.Element>> = {
  retour: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  son: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  etoile: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" fill="currentColor" />,
  cadenas: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="3" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  poisson: (
    <>
      <path d="M3.5 12c3-4.5 9-6 13.5-2l3.5-3v10l-3.5-3c-4.5 4-10.5 2.5-13.5-2z" />
      <circle cx="8.5" cy="11" r=".9" fill="currentColor" />
    </>
  ),
  eclair: <path d="M13 3 5.5 13.5H11L10 21l8-11h-5.5z" />,
  boucle: (
    <>
      <path d="M19 12a7 7 0 1 1-2.1-5" />
      <path d="M19.5 4.5V8H16" />
    </>
  ),
  effacer: (
    <>
      <path d="M9 5.5h10.5v13H9L3.5 12z" />
      <path d="m12 9.5 5 5M17 9.5l-5 5" />
    </>
  ),
  valider: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  croix: <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />,
  maison: (
    <>
      <path d="M4 11 12 4.5l8 6.5" />
      <path d="M6 9.5V19h12V9.5M10 19v-5h4v5" />
    </>
  ),
  reglages: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
    </>
  ),
  telecharger: (
    <>
      <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  importer: (
    <>
      <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  chrono: (
    <>
      <circle cx="12" cy="13.5" r="7" />
      <path d="M12 13.5V10M10 3.5h4M18 7l1.5-1.5" />
    </>
  ),
  flamme: <path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.6 3-5.5 3.6-9.3 2 1.2 3.2 3 3.4 5 1-.6 1.6-1.6 1.8-2.8 2.4 1.9 4.2 4.3 4.2 7.1 0 3.5-2.5 6.2-6.5 6.2z" />,
  carte: (
    <>
      <path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" />
      <path d="M9 4.5v13M15 6.5v13" />
    </>
  ),
  jouer: <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />,
  livre: (
    <>
      <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" />
      <path d="M12 6.5v13" />
    </>
  ),
  corbeille: (
    <>
      <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
      <path d="M10 11v5M14 11v5" />
    </>
  ),
  graphique: (
    <>
      <path d="M4 20h16" />
      <path d="M7 16v-4M12 16V7M17 16v-7" />
    </>
  ),
  ampoule: (
    <>
      <path d="M9 17.5h6M10 20.5h4" />
      <path d="M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3.5z" />
    </>
  ),
  trophee: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7M9.5 17h5" />
    </>
  ),
};

export function Icon({ name, size = 24 }: { name: IconName; size?: number }): JSX.Element {
  return (
    <svg
      class="icone"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
