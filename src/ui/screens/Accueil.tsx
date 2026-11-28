/**
 * Écran d'accueil : choisir son explorateur ou en créer un.
 */
import type { JSX } from 'preact';
import { useState } from 'preact/hooks';
import { useApp } from '../../app/context';
import { objetUrl, sceneUrl } from '../../app/assets';
import { totalStars } from '../../domain/progress';
import { CLASSES, type Classe } from '../../domain/skills';
import { AVATARS, newProfile, type AvatarId } from '../../save/schema';
import { Icon } from '../components/icons';
import { Bouton, BoutonRond, Numa } from '../components/kit';

const CLASSE_AGE: Readonly<Record<Classe, string>> = { CP: '6 ans', CE1: '7 ans', CE2: '8 ans', CM1: '9 ans', CM2: '10 ans' };

export function Accueil(): JSX.Element {
  const { state, dispatch, go, today } = useApp();
  const profiles = state.save.profiles;
  const [creating, setCreating] = useState(profiles.length === 0);

  return (
    <div class="accueil-fond" style={{ backgroundImage: `url(${sceneUrl('titre')})` }}>
      <main class="ecran accueil">
        <div class="accueil__parent">
          <BoutonRond icon="cadenas" label="Espace parents" onClick={() => go({ name: 'parent' })} testid="bouton-parent" />
        </div>
        <header class="logo">
          <Numa pose="joie" size={132} class="logo__numa" />
          <div>
            <h1 class="logo__titre">Numa</h1>
            <p class="logo__sous-titre">l’archipel des nombres</p>
          </div>
        </header>

        {creating ? (
          <NouvelExplorateur
            canCancel={profiles.length > 0}
            onCancel={() => setCreating(false)}
            onCreate={(name, avatar, classe) =>
              dispatch({ type: 'ajouter-profil', profile: newProfile(`p${Date.now().toString(36)}`, name, avatar, classe, today()) })
            }
          />
        ) : (
          <section class="explorateurs" aria-label="Qui joue ?">
            <h2 class="accueil__question">Qui part à l’aventure ?</h2>
            <div class="explorateurs__liste">
              {profiles.map((p) => (
                <button type="button" key={p.id} class="explorateur" data-testid="explorateur" onClick={() => dispatch({ type: 'choisir-profil', id: p.id })}>
                  <span class="explorateur__avatar">
                    <img src={objetUrl(p.avatar)} alt="" width={72} height={72} />
                  </span>
                  <span class="explorateur__nom">{p.name}</span>
                  <span class="explorateur__info">
                    <Icon name="etoile" size={18} /> {totalStars(p)} · {p.classe}
                  </span>
                </button>
              ))}
              {profiles.length < 8 && (
                <button type="button" class="explorateur explorateur--ajout" data-testid="ajouter-explorateur" onClick={() => setCreating(true)}>
                  <span class="explorateur__avatar">
                    <Icon name="plus" size={40} />
                  </span>
                  <span class="explorateur__nom">Nouveau</span>
                </button>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function NouvelExplorateur(props: { canCancel: boolean; onCancel: () => void; onCreate: (name: string, avatar: AvatarId, classe: Classe) => void }): JSX.Element {
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState<AvatarId | null>(null);
  const [classe, setClasse] = useState<Classe | null>(null);
  const valid = name.trim().length > 0 && avatar !== null && classe !== null;
  return (
    <form
      class="nouveau"
      data-testid="nouvel-explorateur"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) props.onCreate(name.trim().slice(0, 20), avatar, classe);
      }}
    >
      <h2 class="accueil__question">Nouvel explorateur</h2>
      <label class="nouveau__champ">
        <span>Ton prénom</span>
        <input
          type="text"
          value={name}
          maxLength={20}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          data-testid="prenom"
          onInput={(e) => setName(e.currentTarget.value)}
        />
      </label>
      <fieldset class="nouveau__groupe">
        <legend>Ton emblème</legend>
        <div class="avatars">
          {AVATARS.map((a) => (
            <button
              type="button"
              key={a}
              class={`avatar${avatar === a ? ' avatar--choisi' : ''}`}
              aria-pressed={avatar === a}
              aria-label={a}
              data-testid={`avatar-${a}`}
              onClick={() => setAvatar(a)}
            >
              <img src={objetUrl(a)} alt="" width={56} height={56} />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset class="nouveau__groupe">
        <legend>Ta classe</legend>
        <div class="classes">
          {CLASSES.map((c) => (
            <button
              type="button"
              key={c}
              class={`classe${classe === c ? ' classe--choisie' : ''}`}
              aria-pressed={classe === c}
              data-testid={`classe-${c}`}
              onClick={() => setClasse(c)}
            >
              <strong>{c}</strong>
              <small>{CLASSE_AGE[c]}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <div class="nouveau__actions">
        {props.canCancel && (
          <Bouton tone="ecume" onClick={props.onCancel}>
            Annuler
          </Bouton>
        )}
        <button type="submit" class="bouton bouton--soleil bouton--grand" disabled={!valid} data-testid="creer">
          <Icon name="jouer" size={28} />
          <span>C’est parti !</span>
        </button>
      </div>
    </form>
  );
}
