/** La méthode expliquée aux parents. */
import type { JSX } from 'preact';
import { ILES } from '../../domain/curriculum';

export function Methode(): JSX.Element {
  return (
    <article class="methode">
      <h2>Comment Numa fait progresser votre enfant</h2>
      <p>
        Numa suit le programme officiel de mathématiques du CP au CM2 : nombres, calcul mental et posé, tables, problèmes, fractions et
        décimaux. L’archipel compte 6 îles et 48 étapes ; chaque étape mélange des exercices générés à l’infini, jamais deux fois les mêmes.
      </p>
      <h3>Une difficulté qui s’adapte en direct</h3>
      <p>
        Chaque compétence a trois niveaux. Deux réussites d’affilée font monter d’un cran ; une erreur fait redescendre et Numa propose aussitôt
        un exercice de la même famille pour consolider. Les premiers niveaux s’appuient sur du matériel visuel (cadres à dix, barres de dizaines,
        droite graduée, parts de gâteau), puis on passe au calcul de tête et à la saisie au clavier.
      </p>
      <h3>L’erreur, un moment pour apprendre</h3>
      <p>
        Deux essais par question. Après la seconde erreur, Numa montre la bonne réponse et explique une stratégie (passer par 10, décomposer,
        utiliser la table, aligner les virgules…). Les distracteurs proposés sont les erreurs typiques des enfants, pour les repérer et les corriger.
      </p>
      <h3>Des révisions espacées</h3>
      <p>
        Chaque compétence est suivie avec la méthode des boîtes de Leitner : ce qui est fragile revient vite, ce qui est acquis revient de plus en
        plus tard. Le bouton « Révisions » apparaît sur la carte quand il est temps de revoir quelque chose.
      </p>
      <h3>Les îles</h3>
      <ul>
        {ILES.map((i) => (
          <li key={i.n}>
            <strong>{i.nom}</strong> ({i.classe}) : {i.resume}
          </li>
        ))}
      </ul>
      <h3>Respect de la vie privée</h3>
      <p>Aucun compte, aucune publicité, aucune donnée envoyée sur Internet : tout reste sur cet appareil. L’appli fonctionne hors connexion.</p>
    </article>
  );
}
