/**
 * Réglages de l'enfant actif, et gestion des données (export, import, suppression).
 */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { activeProfile } from '../../app/state';
import type { InputPref } from '../../domain/session';
import { CLASSES } from '../../domain/skills';
import type { ProfileSettings } from '../../save/schema';
import { decode, serialize } from '../../save/storage';
import { Bouton } from '../components/kit';

export function Reglages(): JSX.Element {
  const { state, dispatch, speaker } = useApp();
  const p = activeProfile(state.save);
  if (!p) return <p class="vide">Aucun explorateur pour l’instant.</p>;
  const set = (patch: Partial<ProfileSettings>): void => dispatch({ type: 'profil', profile: { ...p, settings: { ...p.settings, ...patch } } });
  const voices = speaker.voices();
  return (
    <div class="reglages" data-testid="reglages">
      <p class="reglages__pour">
        Réglages de <strong>{p.name}</strong>
      </p>
      <Ligne titre="Classe" aide="Ouvre directement les îles de ce niveau (les précédentes restent accessibles).">
        <Segments value={p.classe} options={CLASSES.map((c) => [c, c])} onChange={(classe) => dispatch({ type: 'profil', profile: { ...p, classe } })} testid="reglage-classe" />
      </Ligne>
      <Ligne titre="Façon de répondre" aide="Automatique : choix multiples au début, clavier quand l’enfant progresse.">
        <Segments<InputPref> value={p.settings.input} options={[['auto', 'Auto'], ['choix', 'Choix'], ['clavier', 'Clavier']]} onChange={(input) => set({ input })} testid="reglage-saisie" />
      </Ligne>
      <Ligne titre="Lire les consignes à voix haute">
        <Interrupteur on={p.settings.voix} onChange={(voix) => set({ voix })} testid="reglage-voix" />
      </Ligne>
      <Ligne titre="Vitesse de la voix">
        <input type="range" min="0.6" max="1.2" step="0.05" value={p.settings.speechRate} onInput={(e) => set({ speechRate: Number(e.currentTarget.value) })} aria-label="Vitesse de la voix" />
      </Ligne>
      {voices.length > 1 && (
        <Ligne titre="Voix">
          <select value={state.save.voiceURI ?? ''} onChange={(e) => dispatch({ type: 'voix', uri: e.currentTarget.value || null })}>
            <option value="">Automatique</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name}
              </option>
            ))}
          </select>
        </Ligne>
      )}
      <Ligne titre="Bruitages">
        <Interrupteur on={p.settings.sfx} onChange={(sfx) => set({ sfx })} testid="reglage-sfx" />
      </Ligne>
      <Ligne titre="Défi chronométré" aide="Désactivé : le défi des tables devient 20 calculs sans chronomètre.">
        <Interrupteur on={p.settings.chrono} onChange={(chrono) => set({ chrono })} testid="reglage-chrono" />
      </Ligne>
      <Ligne titre="Objectif quotidien">
        <Segments value={String(p.settings.dailyGoal)} options={[['5', '5 min'], ['10', '10 min'], ['15', '15 min'], ['20', '20 min']]} onChange={(v) => set({ dailyGoal: Number(v) })} testid="reglage-objectif" />
      </Ligne>
    </div>
  );
}

function Ligne({ titre, aide, children }: { titre: string; aide?: string; children: JSX.Element }): JSX.Element {
  return (
    <div class="ligne">
      <div class="ligne__texte">
        <span class="ligne__titre">{titre}</span>
        {aide && <span class="ligne__aide">{aide}</span>}
      </div>
      <div class="ligne__controle">{children}</div>
    </div>
  );
}

function Segments<T extends string>(props: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; testid: string }): JSX.Element {
  return (
    <div class="segments" role="radiogroup" data-testid={props.testid}>
      {props.options.map(([v, l]) => (
        <button type="button" role="radio" key={v} aria-checked={props.value === v} class={`segment${props.value === v ? ' segment--actif' : ''}`} data-valeur={v} onClick={() => props.onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function Interrupteur({ on, onChange, testid }: { on: boolean; onChange: (v: boolean) => void; testid: string }): JSX.Element {
  return (
    <button type="button" role="switch" aria-checked={on} class={`interrupteur${on ? ' interrupteur--on' : ''}`} data-testid={testid} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

export function Donnees(): JSX.Element {
  const { state, dispatch } = useApp();
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const exporter = (): void => {
    const blob = new Blob([serialize(state.save)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `numa-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg('Sauvegarde exportée.');
  };
  const importer = (file: File): void => {
    void file.text().then((text) => {
      const save = decode(text);
      if (!save) return setMsg('Ce fichier n’est pas une sauvegarde de Numa valide.');
      dispatch({ type: 'remplacer', save });
    });
  };
  return (
    <div class="donnees" data-testid="donnees">
      <p>La progression est enregistrée uniquement sur cet appareil. Exportez-la pour la garder ou la transférer sur une autre tablette.</p>
      <div class="donnees__actions">
        <Bouton tone="ocean" icon="telecharger" onClick={exporter} testid="exporter">
          Exporter la sauvegarde
        </Bouton>
        <label class="bouton bouton--ecume">
          <span>Importer une sauvegarde</span>
          <input type="file" accept="application/json,.json" class="sr-only" data-testid="importer" onChange={(e) => e.currentTarget.files?.[0] && importer(e.currentTarget.files[0])} />
        </label>
      </div>
      {msg && <p role="status" class="donnees__msg" data-testid="donnees-msg">{msg}</p>}
      <h3>Explorateurs</h3>
      <ul class="donnees__profils">
        {state.save.profiles.map((p) => (
          <li key={p.id}>
            <span>
              {p.name} ({p.classe})
            </span>
            {confirm === p.id ? (
              <span class="donnees__confirm">
                Supprimer définitivement ?
                <Bouton tone="corail" onClick={() => { dispatch({ type: 'supprimer-profil', id: p.id }); setConfirm(null); }} testid="confirmer-suppression">Oui</Bouton>
                <Bouton tone="ecume" onClick={() => setConfirm(null)}>Non</Bouton>
              </span>
            ) : (
              <Bouton tone="ecume" icon="corbeille" onClick={() => setConfirm(p.id)} testid={`supprimer-${p.id}`}>
                Supprimer
              </Bouton>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
