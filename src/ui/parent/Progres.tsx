/**
 * Progrès d'un enfant : résumé, domaines, temps de pratique, compétences.
 */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { objetUrl } from '../../app/assets';
import { useApp } from '../../app/context';
import { STEPS } from '../../domain/curriculum';
import type { Etat } from '../../domain/mastery';
import { domaineStats, isDone, skillRows, streak, totalStars } from '../../domain/progress';
import type { Profile } from '../../save/schema';

const ETATS: Readonly<Record<Etat, string>> = { nouveau: 'Pas encore vu', fragile: 'À retravailler', 'en-cours': 'En progrès', acquis: 'Acquis' };

export function Progres(): JSX.Element {
  const { state } = useApp();
  const profiles = state.save.profiles;
  const [id, setId] = useState(state.save.activeId ?? profiles[0]?.id ?? null);
  const p = profiles.find((x) => x.id === id) ?? profiles[0];
  if (!p) return <p class="vide">Aucun explorateur pour l’instant. Créez-en un depuis l’accueil.</p>;
  return (
    <div class="progres" data-testid="progres">
      {profiles.length > 1 && (
        <div class="selecteur" role="radiogroup" aria-label="Enfant">
          {profiles.map((x) => (
            <button type="button" role="radio" aria-checked={x.id === p.id} key={x.id} class={`puce${x.id === p.id ? ' puce--active' : ''}`} onClick={() => setId(x.id)}>
              <img src={objetUrl(x.avatar)} alt="" width={24} height={24} /> {x.name}
            </button>
          ))}
        </div>
      )}
      <Resume p={p} />
      <h3>Par domaine</h3>
      <ul class="domaines">
        {domaineStats(p).map((d) => (
          <li key={d.id} class="domaine" data-testid={`domaine-${d.id}`}>
            <span class="domaine__nom">{d.label}</span>
            <span class="jauge" aria-label={`${Math.round(d.score * 100)} %`}>
              <span class={`jauge__plein jauge__plein--${d.id}`} style={{ width: `${Math.round(d.score * 100)}%` }} />
            </span>
            <span class="domaine__detail">
              {d.vues ? `${Math.round(d.score * 100)} % · ${d.acquises}/${d.total} acquises` : 'pas encore abordé'}
            </span>
          </li>
        ))}
      </ul>
      <h3>Temps de pratique (14 jours)</h3>
      <Pratique p={p} />
      <Competences p={p} />
    </div>
  );
}

function Resume({ p }: { p: Profile }): JSX.Element {
  const { today } = useApp();
  const day = today();
  const week = Array.from({ length: 7 }, (_, i) => p.practice[String(day - i)] ?? 0).reduce((a, b) => a + b, 0);
  const done = STEPS.filter((s) => isDone(p, s.n)).length;
  const tiles: [string, string][] = [
    [`${done}/${STEPS.length}`, 'étapes réussies'],
    [String(totalStars(p)), 'étoiles'],
    [`${p.creatures.length}/12`, 'créatures'],
    [`${Math.round(week / 60)} min`, 'cette semaine'],
    [`${streak(p, day)} j`, 'jours d’affilée'],
  ];
  return (
    <div class="tuiles">
      {tiles.map(([v, l]) => (
        <div class="tuile" key={l}>
          <strong>{v}</strong>
          <span>{l}</span>
        </div>
      ))}
    </div>
  );
}

function Pratique({ p }: { p: Profile }): JSX.Element {
  const { today } = useApp();
  const day = today();
  const days = Array.from({ length: 14 }, (_, i) => day - 13 + i);
  const mins = days.map((d) => Math.round((p.practice[String(d)] ?? 0) / 60));
  const max = Math.max(p.settings.dailyGoal, ...mins);
  const goalY = 100 - (p.settings.dailyGoal / max) * 90;
  return (
    <svg class="pratique" viewBox="0 0 280 120" role="img" aria-label={`Minutes par jour : ${mins.join(', ')}`}>
      <path d={`M0 ${goalY}H280`} class="pratique__objectif" />
      {mins.map((m, i) => {
        const h = (m / max) * 90;
        return (
          <g key={i}>
            <rect x={i * 20 + 3} y={100 - h} width="14" height={Math.max(h, 1.5)} rx="3" class={m >= p.settings.dailyGoal ? 'pratique__barre pratique__barre--ok' : 'pratique__barre'} />
            {i % 2 === 1 && (
              <text x={i * 20 + 10} y="116" text-anchor="middle" class="pratique__jour">
                {new Date(days[i]! * 86_400_000).getUTCDate()}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Competences({ p }: { p: Profile }): JSX.Element {
  const rows = skillRows(p);
  const seen = rows.filter((r) => r.etat !== 'nouveau');
  const fragiles = seen.filter((r) => r.etat === 'fragile');
  return (
    <>
      {fragiles.length > 0 && (
        <div class="conseil" data-testid="a-retravailler">
          <strong>À retravailler ensemble :</strong> {fragiles.map((r) => r.label).join(', ')}.
        </div>
      )}
      <h3>Compétences travaillées ({seen.length})</h3>
      {seen.length === 0 ? (
        <p class="vide">Les compétences apparaîtront ici après la première étape.</p>
      ) : (
        <table class="competences">
          <thead>
            <tr>
              <th>Compétence</th>
              <th>Réussite</th>
              <th>État</th>
            </tr>
          </thead>
          <tbody>
            {seen.map((r) => (
              <tr key={r.id}>
                <td>{r.label}</td>
                <td>
                  {r.correct}/{r.seen}
                </td>
                <td>
                  <span class={`etat etat--${r.etat}`}>{ETATS[r.etat]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
