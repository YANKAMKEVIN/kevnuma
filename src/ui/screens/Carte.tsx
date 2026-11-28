/**
 * La carte de l'archipel : six îles, huit étapes chacune, et le bateau de
 * Numa sur l'étape à jouer.
 */
import type { JSX } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { creatureUrl, ileUrl, objetUrl, sceneUrl } from '../../app/assets';
import { useApp, useProfile } from '../../app/context';
import { CREATURE_NOMS, ILES, START_STEP, stepsOf, type Step } from '../../domain/curriculum';
import { currentStep, isDone, isUnlocked, minutesToday, needsRevision, stepRecord, streak, totalStars } from '../../domain/progress';
import { skill } from '../../domain/skills';
import { Icon } from '../components/icons';
import { Bouton, BoutonRond, Etoiles, Feuille, Numa } from '../components/kit';

/** Décalage horizontal des étapes : un chemin qui serpente. */
const ZIGZAG = [0, 1, 2, 1, 0, -1, -2, -1];

export function Carte({ focus }: { focus?: number | undefined }): JSX.Element {
  const { go, today, state } = useApp();
  const [profile] = useProfile();
  const day = today();
  const cur = currentStep(profile);
  const [sheet, setSheet] = useState<Step | null>(null);
  const revision = needsRevision(profile, day);
  const minutes = minutesToday(profile, day);
  const goal = profile.settings.dailyGoal;

  useEffect(() => {
    const el = document.querySelector(`[data-testid="etape-${focus ?? cur}"]`);
    if (el && 'scrollIntoView' in el) el.scrollIntoView({ block: 'center', behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <div class="carte-fond" style={{ backgroundImage: `url(${sceneUrl('ocean')})` }}>
      <header class="barre">
        <button type="button" class="barre__profil" onClick={() => go({ name: 'accueil' })} aria-label="Changer d’explorateur" data-testid="changer-explorateur">
          <img src={objetUrl(profile.avatar)} alt="" width={44} height={44} />
          <span class="barre__nom">{profile.name}</span>
        </button>
        <div class="barre__compteurs">
          <span class="compteur compteur--etoiles" title="Étoiles" data-testid="total-etoiles">
            <Icon name="etoile" size={20} /> {totalStars(profile)}
          </span>
          <span class="compteur compteur--serie" title="Jours d’affilée">
            <Icon name="flamme" size={20} /> {streak(profile, day)}
          </span>
          <span class="compteur compteur--objectif" title={`Objectif : ${goal} minutes par jour`}>
            <span class="anneau" style={{ '--p': `${Math.min(1, minutes / goal) * 100}%` }} />
            {minutes}/{goal} min
          </span>
        </div>
        <nav class="barre__actions">
          <BoutonRond icon="poisson" label="Aquarium" onClick={() => go({ name: 'aquarium' })} testid="bouton-aquarium" badge={profile.creatures.length || undefined} tone="ocean" />
          <BoutonRond icon="eclair" label="Défi des tables" onClick={() => go({ name: 'defi' })} testid="bouton-defi" tone="soleil" />
          {revision && <BoutonRond icon="boucle" label="Révisions du jour" onClick={() => go({ name: 'seance', kind: { type: 'revision' }, run: Date.now() })} testid="bouton-revision" tone="corail" pulse />}
        </nav>
      </header>

      <main class="archipel" data-testid="carte">
        {ILES.map((ile) => {
          const steps = stepsOf(ile.n);
          const stars = steps.reduce((a, s) => a + (stepRecord(profile, s.n)?.bestStars ?? 0), 0);
          const open = isUnlocked(profile, steps[0]!.n);
          return (
            <section key={ile.n} class={`ile ile--${ile.n}${open ? '' : ' ile--fermee'}`} aria-label={ile.nom} data-testid={`ile-${ile.n}`}>
              <div class="ile__entete">
                <img class="ile__image" src={ileUrl(ile.n)} alt="" width={220} height={165} />
                <div class="ile__texte">
                  <span class="ile__classe">{ile.classe}</span>
                  <h2 class="ile__nom">{ile.nom}</h2>
                  <p class="ile__resume">{ile.resume}</p>
                  <span class="ile__etoiles">
                    <Icon name="etoile" size={18} /> {stars} / {steps.length * 3}
                  </span>
                </div>
              </div>
              <ol class="chemin">
                {steps.map((s, i) => {
                  const unlocked = isUnlocked(profile, s.n);
                  const done = isDone(profile, s.n);
                  const rec = stepRecord(profile, s.n);
                  const here = s.n === cur;
                  return (
                    <li key={s.n} class="chemin__pas" style={{ '--x': ZIGZAG[i] }}>
                      <button
                        type="button"
                        class={`pas${done ? ' pas--fait' : ''}${unlocked ? '' : ' pas--ferme'}${s.tresor ? ' pas--tresor' : ''}${here ? ' pas--ici' : ''}`}
                        disabled={!unlocked}
                        aria-label={`Étape ${s.n} : ${s.titre}${unlocked ? '' : ' (fermée)'}`}
                        data-testid={`etape-${s.n}`}
                        onClick={() => setSheet(s)}
                      >
                        {s.tresor ? <Icon name="trophee" size={34} /> : !unlocked ? <Icon name="cadenas" size={26} /> : <span>{s.n - (ile.n - 1) * 8}</span>}
                      </button>
                      {here && <Numa pose="idle" size={64} class="pas__numa" />}
                      {rec && <Etoiles n={rec.bestStars} size={16} />}
                      {s.creature && !profile.creatures.includes(s.creature) && unlocked && (
                        <img class="pas__cadeau" src={creatureUrl(s.creature)} alt="" width={34} height={34} title="Une créature à gagner" />
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
        <p class="archipel__fin">
          {state.save.profiles.length > 1 ? 'Chaque explorateur a sa propre carte.' : 'De nouvelles îles t’attendent au fil de l’année.'}
        </p>
      </main>

      {sheet && (
        <Feuille titre={sheet.titre} onClose={() => setSheet(null)} testid="depart">
          <div class="depart">
            <img class="depart__ile" src={ileUrl(sheet.ile)} alt="" width={160} height={120} />
            <p class="depart__surtitre">
              {ILES[sheet.ile - 1]!.nom} · étape {sheet.n - (sheet.ile - 1) * 8}
              {sheet.n < START_STEP[profile.classe] && !isDone(profile, sheet.n) ? ' · révision' : ''}
            </p>
            <h2 class="depart__titre">{sheet.titre}</h2>
            <ul class="depart__competences">
              {sheet.skills.slice(0, 4).map((k) => (
                <li key={k}>{skill(k).label}</li>
              ))}
              {sheet.skills.length > 4 && <li>… et {sheet.skills.length - 4} autres</li>}
            </ul>
            {stepRecord(profile, sheet.n) && <Etoiles n={stepRecord(profile, sheet.n)!.bestStars} size={30} />}
            {sheet.creature && !profile.creatures.includes(sheet.creature) && (
              <p class="depart__cadeau">
                <img src={creatureUrl(sheet.creature)} alt="" width={44} height={44} /> À gagner : {CREATURE_NOMS[sheet.creature]}
              </p>
            )}
            <Bouton tone="soleil" icon="jouer" big onClick={() => go({ name: 'seance', kind: { type: 'etape', step: sheet.n }, run: Date.now() })} testid="commencer">
              {sheet.tresor ? 'Chercher le trésor' : 'C’est parti !'}
            </Bouton>
          </div>
        </Feuille>
      )}
    </div>
  );
}
