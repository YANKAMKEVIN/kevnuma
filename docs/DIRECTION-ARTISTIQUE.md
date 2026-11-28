# Numa, l'archipel des nombres : direction artistique

## Intention
Une aventure en mer, lumineuse et rassurante. L'enfant navigue avec **Numa**, une petite
loutre de mer exploratrice, d'île en île ; chaque île est un chapitre du programme de maths
(CP → CM2). Le ton : album jeunesse moderne, aplats francs, formes rondes, aucun détail
agressif. Lisibilité d'abord : les nombres sont toujours le plus gros élément de l'écran.

## Palette (tokens CSS, `src/styles/tokens.css`)
| Rôle | Nom | Hex |
|---|---|---|
| Encre (texte, contours) | nuit | `#1E2A4A` |
| Encre douce | nuit-douce | `#55607E` |
| Fond | écume | `#FFF7E8` |
| Sable | sable | `#FBE7C2` / foncé `#E9C98F` |
| Mer claire | lagon | `#1FB5B0` / foncé `#0F7F86` / clair `#9BE6DE` |
| Mer profonde | océan | `#2C6FD6` / foncé `#1D4E9E` / clair `#A9C8F5` |
| Accent chaud | soleil | `#FFC23D` / foncé `#E09A12` |
| Accent | corail | `#FF7A59` / foncé `#D9573A` |
| Réussite | algue | `#4CC27A` / foncé `#2E8F55` |
| Magie / fractions | orchidée | `#9A6BF0` / foncé `#6E45C9` |
| Douceur | rose | `#FF8EB0` |

Pas d'autres couleurs saturées. Les ombres sont des aplats de la teinte foncée, pas du noir.

## Règles de dessin (SVG)
- Aplats, **contour encre `#1E2A4A` de 3 px** (`stroke-linejoin="round"`, `stroke-linecap="round"`)
  sur les personnages, objets et créatures ; pas de contour sur les décors lointains.
- Une seule ombre propre par forme (teinte foncée, découpe nette), un reflet blanc à 35 %
  en haut à gauche (lumière venant d'en haut à gauche).
- Dégradés **réservés aux ciels et à l'eau** des décors.
- Formes rondes, yeux en ovale encre avec un point blanc, joues roses à 50 %.
- Pas de texte dans les illustrations.
- Fichiers optimisés à la main : pas de métadonnées d'éditeur, `viewBox` obligatoire,
  pas de `width`/`height` fixes, pas d'images bitmap embarquées, < 12 Ko par objet,
  < 40 Ko par décor.

## Numa
Loutre de mer ronde (proportions 1:1,6 tête/corps, très chibi), fourrure cacao `#8A5A3C`
(ombre `#6B4329`), museau et ventre crème `#FBE3C6`, truffe encre, petites moustaches,
foulard corail noué au cou, boussole dorée en bandoulière. Poses : `idle`, `joie`,
`reflechit`, `encourage`, `bravo`, `dort`.

## Les îles (chapitres)
1. **Île aux Coquillages** (CP, nombres jusqu'à 20) : plage rose et turquoise, palmiers.
2. **Récif des Dizaines** (CP-CE1, jusqu'à 100) : récif corallien sous l'eau.
3. **Volcan des Calculs** (CE1, jusqu'à 1 000) : île volcanique chaleureuse, fumée douce.
4. **Jungle des Tables** (CE2, tables de multiplication) : mangrove verte, lianes.
5. **Phare des Partages** (CM1, division, fractions) : falaise et phare au crépuscule.
6. **Observatoire des Décimaux** (CM2, décimaux, proportionnalité) : île de nuit, coupole, étoiles.

## Typographie
- Titres : **Baloo 2** 800.
- Nombres et consignes : **Fredoka** 500-700 (chiffres ronds, « 1 » et « 7 » bien distincts).
- Taille minimale des nombres d'exercice : 44 px mobile, 64 px tablette.

## Interface
Cartes papier écume sur fond mer, coins 28 px, ombre « papier » décalée (4 px 6 px, encre 12 %).
Boutons épais à relief (bord inférieur foncé de 6 px qui s'enfonce au toucher).
Cibles tactiles ≥ 56 px. Animations courtes (≤ 400 ms), toutes coupées si
`prefers-reduced-motion`.
