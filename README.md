# Numa, l’archipel des nombres

Appli de mathématiques pour les 5-10 ans (programme français du CP au CM2), en PWA hors ligne.
L’enfant navigue avec **Numa**, une loutre de mer exploratrice, sur 6 îles et 48 étapes :
nombres, calcul, tables, problèmes, fractions et décimaux.

- **46 compétences**, chacune avec un générateur d’exercices à trois niveaux (infini, jamais deux fois le même).
- **Adaptation en direct** : deux réussites → plus difficile ; une erreur → plus facile + exercice de remédiation.
- **Deux essais**, puis **correction expliquée** (stratégie + visuel : cadres à dix, barres de dizaines, droite graduée, parts…).
- **Distracteurs = erreurs typiques** (retenue oubliée, chiffres inversés, « 3,45 > 3,5 »…).
- **Révisions espacées** (boîtes de Leitner) et bouton « Révisions » quand c’est utile.
- **Défi des tables** chronométré (ou 20 calculs sans chrono), records et médailles.
- **Aquarium** : 12 créatures à gagner.
- **Espace parents** derrière une barrière : progrès par domaine et par compétence, temps de pratique,
  réglages (classe, saisie, voix, chrono, objectif), export/import de la sauvegarde, méthode expliquée.
- Voix française (synthèse du navigateur) avec sous-titres si aucune voix n’est disponible.
- Aucun compte, aucune publicité, aucune donnée envoyée.

## Développement

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # types + lint + tests unitaires + build
npm run build && npx playwright test --trace off   # parcours navigateur (tablette + mobile)
node scripts/budget.mjs                             # budget de poids
```

## Architecture

```
src/domain/        logique pure, testée (aucune dépendance à l’interface)
  gen/             générateurs d’exercices par domaine (numération, calcul, tables, problèmes, fractions, décimaux)
  skills.ts        catalogue des 46 compétences
  curriculum.ts    les 6 îles et 48 étapes
  session.ts       moteur de séance adaptatif (déterministe par graine)
  mastery.ts       maîtrise par boîtes de Leitner
  progress.ts      déblocage, étoiles, créatures, statistiques
  defi.ts          défi des tables
src/save/          sauvegarde versionnée : enveloppe + somme de contrôle, copie de secours, migrations, validation réparatrice
src/ui/            écrans Preact (enfant, parents), visuels SVG dessinés par le code
src/assets/        illustrations SVG (Numa, îles, décors, objets, créatures)
e2e/               parcours complets Playwright
```

Les tests unitaires vérifient notamment, pour **chaque compétence × chaque niveau × 150 graines**,
que la réponse est juste (l’expression affichée est recalculée), que les choix contiennent la bonne
réponse sans doublon et que les visuels restent affichables.

Direction artistique : voir [docs/DIRECTION-ARTISTIQUE.md](docs/DIRECTION-ARTISTIQUE.md).
