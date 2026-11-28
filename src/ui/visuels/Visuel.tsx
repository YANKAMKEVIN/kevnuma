/**
 * Les supports visuels des exercices, dessinés en SVG par le code
 * (matériel de numération, cadres à dix, droite graduée, fractions…).
 */
import type { JSX } from 'preact';
import { objetUrl } from '../../app/assets';
import { fmt } from '../../domain/format';
import type { ObjetId, Visual } from '../../domain/types';

const INK = '#1E2A4A';

export function Visuel({ v, compact = false }: { v: Visual; compact?: boolean }): JSX.Element {
  return (
    <div class={`visuel visuel--${v.kind}${compact ? ' visuel--compact' : ''}`} data-testid="visuel" data-kind={v.kind}>
      {render(v)}
    </div>
  );
}

function render(v: Visual): JSX.Element {
  switch (v.kind) {
    case 'objets':
      return <Objets objet={v.objet} groups={v.groups} />;
    case 'blocs':
      return <Blocs c={v.centaines} d={v.dizaines} u={v.unites} />;
    case 'cadre10':
      return <Cadres filled={v.filled} added={v.added ?? 0} frames={v.frames} />;
    case 'droite':
      return <Droite {...v} />;
    case 'fraction':
      return <Fraction shape={v.shape} parts={v.parts} shaded={v.shaded} />;
    case 'rangees':
      return <Rangees rows={v.rows} cols={v.cols} />;
    case 'partage':
      return <Partage total={v.total} parts={v.parts} objet={v.objet} />;
  }
}

function Objets({ objet, groups }: { objet: ObjetId; groups: readonly number[] }): JSX.Element {
  const total = groups.reduce((a, b) => a + b, 0);
  const size = total > 15 ? 34 : total > 8 ? 42 : 54;
  return (
    <div class="objets" role="img" aria-label={`${total} objets`}>
      {groups.map((g, gi) => (
        <div class="objets__groupe" key={gi}>
          {Array.from({ length: g }, (_, i) => (
            <img key={i} src={objetUrl(objet)} alt="" width={size} height={size} draggable={false} style={{ animationDelay: `${(gi * 5 + i) * 40}ms` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Blocs({ c, d, u }: { c: number; d: number; u: number }): JSX.Element {
  const S = 12;
  const plaques = Array.from({ length: c }, (_, i) => (
    <g key={`c${i}`} transform={`translate(${i * (S * 10 + 14)},0)`}>
      <rect width={S * 10} height={S * 10} rx="4" fill="#FFC23D" stroke={INK} stroke-width="2.5" />
      {Array.from({ length: 9 }, (_, k) => (
        <path key={k} d={`M${(k + 1) * S} 0V${S * 10}M0 ${(k + 1) * S}H${S * 10}`} stroke="#E09A12" stroke-width="1" />
      ))}
    </g>
  ));
  const x0 = c * (S * 10 + 14) + (c ? 10 : 0);
  const barres = Array.from({ length: d }, (_, i) => (
    <g key={`d${i}`} transform={`translate(${x0 + i * (S + 6)},0)`}>
      <rect width={S} height={S * 10} rx="3" fill="#1FB5B0" stroke={INK} stroke-width="2.5" />
      {Array.from({ length: 9 }, (_, k) => (
        <path key={k} d={`M0 ${(k + 1) * S}H${S}`} stroke="#0F7F86" stroke-width="1" />
      ))}
    </g>
  ));
  const x1 = x0 + d * (S + 6) + (d ? 12 : 0);
  const cubes = Array.from({ length: u }, (_, i) => (
    <rect key={`u${i}`} x={x1 + (i % 2) * (S + 5)} y={S * 10 - S - Math.floor(i / 2) * (S + 5)} width={S} height={S} rx="3" fill="#FF7A59" stroke={INK} stroke-width="2.5" />
  ));
  const w = Math.max(x1 + (u ? 2 * S + 8 : 0), 40);
  return (
    <svg viewBox={`-4 -4 ${w + 8} ${S * 10 + 8}`} class="blocs" role="img" aria-label={`${c} centaines, ${d} dizaines, ${u} unités`} style={{ maxWidth: `${Math.min(560, (w + 8) * 2.2)}px` }}>
      {plaques}
      {barres}
      {cubes}
    </svg>
  );
}

function Cadres({ filled, added, frames }: { filled: number; added: number; frames: 1 | 2 }): JSX.Element {
  const C = 30;
  const frame = (f: number): JSX.Element => (
    <g key={f} transform={`translate(${f * (C * 5 + 24)},0)`}>
      <rect width={C * 5} height={C * 2} rx="6" fill="#FFF7E8" stroke={INK} stroke-width="3" />
      {Array.from({ length: 10 }, (_, i) => {
        const idx = f * 10 + i;
        const x = (i % 5) * C;
        const y = Math.floor(i / 5) * C;
        const fill = idx < filled ? '#2C6FD6' : idx < filled + added ? '#FF7A59' : null;
        return (
          <g key={i}>
            <rect x={x} y={y} width={C} height={C} fill="none" stroke={INK} stroke-width="1.5" />
            {fill && <circle cx={x + C / 2} cy={y + C / 2} r={C * 0.36} fill={fill} stroke={INK} stroke-width="2" />}
          </g>
        );
      })}
    </g>
  );
  const w = frames * C * 5 + (frames - 1) * 24;
  return (
    <svg viewBox={`-3 -3 ${w + 6} ${C * 2 + 6}`} class="cadres" role="img" aria-label={`${filled + added} jetons`}>
      {Array.from({ length: frames }, (_, f) => frame(f))}
    </svg>
  );
}

function Droite(v: Extract<Visual, { kind: 'droite' }>): JSX.Element {
  const W = 600;
  const n = Math.round((v.max - v.min) / v.step);
  const x = (val: number): number => 20 + ((val - v.min) / (v.max - v.min)) * (W - 40);
  const near = (a: number, b: number): boolean => Math.abs(a - b) < v.step / 1000;
  return (
    <svg viewBox="0 0 600 120" class="droite" role="img" aria-label={`Droite graduée de ${fmt(v.min)} à ${fmt(v.max)}`}>
      <path d={`M8 70H${W - 8}`} stroke={INK} stroke-width="4" stroke-linecap="round" />
      <path d={`M${W - 20} 60l14 10-14 10`} fill="none" stroke={INK} stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
      {Array.from({ length: n + 1 }, (_, i) => {
        const val = v.min + i * v.step;
        const major = i % 5 === 0;
        const label = v.labels.some((l) => near(l, val));
        return (
          <g key={i}>
            <path d={`M${x(val)} ${major ? 56 : 61}V${major ? 84 : 79}`} stroke={INK} stroke-width={major ? 4 : 2.5} stroke-linecap="round" />
            {label && (
              <text x={x(val)} y="108" text-anchor="middle" class="droite__label">
                {fmt(val, v.decimals)}
              </text>
            )}
          </g>
        );
      })}
      <g transform={`translate(${x(v.target)},0)`} class="droite__drapeau">
        <path d="M0 58V14" stroke={INK} stroke-width="3.5" stroke-linecap="round" />
        <path d="M0 14h26l-7 9 7 9H0z" fill="#FF7A59" stroke={INK} stroke-width="3" stroke-linejoin="round" />
      </g>
    </svg>
  );
}

export function Fraction({ shape, parts, shaded }: { shape: 'disque' | 'barre'; parts: number; shaded: number }): JSX.Element {
  if (shape === 'barre') {
    const W = 360;
    const w = W / parts;
    return (
      <svg viewBox={`-3 -3 ${W + 6} 76`} class="fraction-vis" role="img" aria-label={`${shaded} parts coloriées sur ${parts}`}>
        {Array.from({ length: parts }, (_, i) => (
          <rect key={i} x={i * w} y="0" width={w} height="70" fill={i < shaded ? '#9A6BF0' : '#FFF7E8'} stroke={INK} stroke-width="3" />
        ))}
      </svg>
    );
  }
  const R = 80;
  const slice = (i: number): string => {
    const a0 = (i / parts) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
    const large = parts === 1 ? 1 : 0;
    return `M0 0L${R * Math.cos(a0)} ${R * Math.sin(a0)}A${R} ${R} 0 ${large} 1 ${R * Math.cos(a1)} ${R * Math.sin(a1)}Z`;
  };
  return (
    <svg viewBox="-86 -86 172 172" class="fraction-vis fraction-vis--disque" role="img" aria-label={`${shaded} parts coloriées sur ${parts}`}>
      {Array.from({ length: parts }, (_, i) => (
        <path key={i} d={slice(i)} fill={i < shaded ? '#9A6BF0' : '#FFF7E8'} stroke={INK} stroke-width="3" stroke-linejoin="round" />
      ))}
    </svg>
  );
}

function Rangees({ rows, cols }: { rows: number; cols: number }): JSX.Element {
  const C = 26;
  return (
    <svg viewBox={`-4 -4 ${cols * C + 8} ${rows * C + 8}`} class="rangees" role="img" aria-label={`${rows} rangées de ${cols}`} style={{ maxWidth: `${Math.min(520, cols * 44)}px` }}>
      {Array.from({ length: rows * cols }, (_, i) => (
        <circle key={i} cx={(i % cols) * C + C / 2} cy={Math.floor(i / cols) * C + C / 2} r={C * 0.36} fill={Math.floor(i / cols) % 2 ? '#1FB5B0' : '#2C6FD6'} stroke={INK} stroke-width="2" />
      ))}
    </svg>
  );
}

function Partage({ total, parts, objet }: { total: number; parts: number; objet: ObjetId }): JSX.Element {
  const per = Math.floor(total / parts);
  const reste = total - per * parts;
  const size = total > 20 ? 26 : 34;
  return (
    <div class="partage" role="img" aria-label={`${total} objets partagés en ${parts} parts${reste ? `, reste ${reste}` : ''}`}>
      {Array.from({ length: parts }, (_, p) => (
        <div class="partage__part" key={p}>
          {Array.from({ length: per }, (_, i) => (
            <img key={i} src={objetUrl(objet)} alt="" width={size} height={size} draggable={false} />
          ))}
        </div>
      ))}
      {reste > 0 && (
        <div class="partage__reste">
          {Array.from({ length: reste }, (_, i) => (
            <img key={i} src={objetUrl(objet)} alt="" width={size} height={size} draggable={false} />
          ))}
        </div>
      )}
    </div>
  );
}
