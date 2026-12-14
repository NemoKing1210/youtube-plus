# YouTube Plus

<!-- yp:readme -->
<p align="center">

<img src="https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/site/src/assets/favicon.svg" width="72" height="72" alt="YouTube Plus">

</p>

<p align="center">

[![CI](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml)
[![Site web](https://img.shields.io/badge/website-nemoking1210.github.io-1f6feb?style=for-the-badge&labelColor=0d1117)](https://nemoking1210.github.io/youtube-plus/)
[![Installer le userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)
[![Licence : MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-0.69.0-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/CHANGELOG.md)

</p>

<p align="center">

[English](https://github.com/NemoKing1210/youtube-plus/blob/main/README.md) · [Русский](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ru.md) · [中文](https://github.com/NemoKing1210/youtube-plus/blob/main/README.zh.md) · [Español](https://github.com/NemoKing1210/youtube-plus/blob/main/README.es.md) · [Português](https://github.com/NemoKing1210/youtube-plus/blob/main/README.pt.md) · [Deutsch](https://github.com/NemoKing1210/youtube-plus/blob/main/README.de.md) · **Français** · [日本語](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ja.md)

</p>
<!-- /yp:readme -->

Un userscript pour [YouTube](https://www.youtube.com) qui retire l'encombrement
de l'interface et ajoute quelques améliorations du lecteur — configuré depuis un
panneau de réglages qui s'ancre à droite et montre chaque changement sur la page
à mesure que vous le faites.

> **Statut :** `0.69.0`. Interface nettoyée avec aperçu en direct et une
> miniature de la page par groupe, contrôles de grille et de cartes vidéo,
> Apparence qui repeint YouTube lui-même, outils et raccourcis du lecteur,
> défilement automatique des Shorts, estimations de « je n'aime pas », un panneau
> de commentaires avec filtre anti-spam et traduction, huit langues d'interface
> et un journal de diagnostic avec fil d'Ariane qui ne dure que la session.

> Les `@updateURL` / `@downloadURL` du script pointent vers GitHub `main` —
> l'URL d'installation brute ci-dessous est toujours la version la plus récente.

## Installation rapide

1. Installez un gestionnaire d'userscripts ([Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) ou
   [ScriptCat](https://scriptcat.org/) recommandés).
2. Installez depuis GitHub (URL brute ci-dessous).

**URL d'installation (GitHub — la plus récente) :**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js
```

[![Installer](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)

### Installation depuis l'URL (tableau de bord)

| Gestionnaire | Chemin |
|--------------|--------|
| Tampermonkey | Tableau de bord → **Utilitaires** → **Installer depuis l'URL** |
| Violentmonkey | Tableau de bord → **+** → **Installer depuis l'URL** |
| ScriptCat | **Installer depuis l'URL** avec l'URL brute |

### Installation manuelle

1. Ouvrez le [`youtube-plus.user.js`](https://github.com/NemoKing1210/youtube-plus/blob/main/youtube-plus.user.js) compilé dans ce dépôt (ou lancez `npm run build` après clonage).
2. Copiez tout le contenu du fichier.
3. Dans votre gestionnaire d'userscripts, créez un nouveau script et collez le code.
4. Enregistrez et activez le script.

Ouvrez les réglages depuis l'engrenage **YouTube Plus** de l'en-tête, depuis la
ligne **YouTube Plus** du menu latéral de YouTube, depuis la commande de menu du
gestionnaire, ou avec `Ctrl+M`.

## Mises à jour

Les gestionnaires d'userscripts compatibles mettent le script à jour
automatiquement depuis le fichier brut de GitHub grâce à ses métadonnées
`@updateURL` / `@downloadURL` — rien à réinstaller. Chaque version et sa date
figurent dans [CHANGELOG.md](CHANGELOG.md), et l'onglet **Mises à jour** des
réglages liste les points forts de chaque version.

Étapes de publication pour les mainteneurs : voir [AGENTS.md § Releases](AGENTS.md#releases).

## Captures d'écran

Le vrai userscript sur de vraies pages YouTube.

![Panneau de réglages avec la page Interface ouverte](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/settings-panel.png)

**Réglages** — un seul rail ancré pour chaque option, qui prévisualise chaque changement sur la page à mesure que vous le faites.

| | |
|---|---|
| ![Une page de vidéo repeinte dans un thème d'apparence vert](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/watch-page.png)<br>**Page de vidéo** — Apparence repeint YouTube lui-même dans votre thème, couleur d'accent et fond ; ici toute la page tourne dans un thème vert | ![Une grille de chaîne avec des badges vu et des dates de visionnage](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/cards.png)<br>**Cartes vidéo** — vos propres colonnes de grille, et un badge de coche avec la date sur chaque vidéo terminée |
| ![Panneau des commentaires avec recherche, filtres et horodatages](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/comments.png)<br>**Commentaires** — chargez jusqu'à 1 000 commentaires, puis cherchez, filtrez, sautez par horodatage et traduisez sur place | ![Le nombre de « je n'aime pas » et la barre de notation sous une vidéo](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/dislikes.png)<br>**Je n'aime pas** — une estimation facultative de Return YouTube Dislike, affichée à côté du nombre de « j'aime » avec une barre de proportion |

## Fonctionnalités

### Notifications

Dans **Général → Notifications**, choisissez gauche, centre ou droite le long du
bord supérieur ou inférieur. La valeur par défaut est **Centre en bas**. Chaque
notification a une icône d'état, un titre, un message et un bouton de fermeture.
Réglez la durée sur `0` pour garder les notifications visibles jusqu'à leur
fermeture. Les animations suivent la préférence système de mouvement réduit.

### Interface

Ouvrez un groupe dans **Réglages → Interface** pour choisir les éléments à
masquer. Les changements sont prévisualisés sur la page à mesure que vous les
faites ; **Enregistrer** les conserve et **Annuler** restaure les réglages
enregistrés.

- **En-tête** : la barre supérieure de chaque page. Masquez le bouton de menu, le
  logo YouTube, le code pays, la zone de recherche, la recherche vocale, le
  bouton de l'assistant IA, Créer, les notifications ou votre photo de profil. Le
  côté gauche, la zone de recherche et le côté droit ont chacun un interrupteur
  maître qui masque tout le bloc.
- **Barre latérale** : le menu dans son ordre réel — **Haut du menu** (Accueil,
  Shorts, Abonnements), **Vous** (Historique, Playlists, À regarder plus tard,
  Vidéos aimées, Téléchargements), **Explorer**, **Plus de YouTube** (YouTube
  Premium, YouTube Music, YouTube Kids, Boutique) et **Pied de page**. Chaque
  groupe a un interrupteur maître qui masque tout le bloc, et chaque entrée garde
  le sien. La ligne YouTube Plus du menu a son propre interrupteur.
- **Accueil** : les rayons Shorts et les cartes Shorts (activés par défaut ; cette
  règle est globale, elle masque donc aussi les résultats Shorts dans la
  recherche), les publications, le direct, les à venir, les vidéos vues, les
  mixes et les puces de filtres.
- **Abonnements** : le rayon « Les plus pertinents » (expérimental), les vidéos
  vues, le direct, les à venir et les mixes.
- **Recherche** : les rayons, les vidéos vues, le direct et les résultats à venir.
- **Page de vidéo** : les vidéos associées, les commentaires, le chat en direct,
  les articles et produits, le panneau de playlist, la description, les actions,
  la transcription, les suggestions de fin de vidéo, les cartes d'information et
  l'overlay de pause.
- **Colonnes de la page vidéo** : place la colonne secondaire (suggestions,
  chat, playlist) avant le lecteur et les commentaires. Désactivé par défaut.
- **Boutons rapides sur la page de vidéo** (facultatifs) : des boutons à côté des
  boutons J’aime, ou sous le titre de la vidéo, pour afficher ou masquer les
  commentaires et la colonne de suggestions sans ouvrir les réglages. Désactivés
  par défaut.
- **Ne pas charger le contenu masqué** : tant qu’un bloc est masqué, le marqueur
  de continuation de YouTube l’est aussi, donc le défilement ne demande pas la
  page suivante. Mesuré sur la page de vidéo, masquer les deux blocs a supprimé
  toutes les requêtes `/next` ; la première page de suggestions fait partie du
  document de la vidéo et ne peut pas être économisée.
- **Page de chaîne** : l'onglet Shorts (expérimental), les publications, la bande
  annonce et les éléments en direct ou à venir.

Survolez un interrupteur pour isoler son effet : la règle est levée et ses cibles
sont entourées sur la page. Avec l'aperçu en direct, chaque modification est déjà
visible. Chaque groupe s'ouvre aussi avec une miniature de la partie de la page
qu'il modifie : les éléments masqués par une règle active apparaissent en
fantôme, et survoler un interrupteur les entoure dans l'exemple. La miniature
reste épinglée en haut de son groupe pendant que ses interrupteurs défilent, et
les groupes repliables s'ouvrent et se ferment avec animation ; ouvrir l'un ferme
celui que vous aviez ouvert, et le groupe déplié est marqué d'un contour d'accent
tandis que son fond reste identique (le mouvement réduit désactive l'animation).
Chaque règle de masquage porte une description d'une ligne, et chaque groupe de
la barre latérale peut être masqué d'un coup ou entrée par entrée.

#### Disposition

- **Colonnes par page** pour l'Accueil, les Abonnements et la Chaîne : `auto`, ou
  1 à 8 colonnes fixes. `auto` choisit 1 à 8 colonnes selon la largeur
  disponible et suit les redimensionnements de la fenêtre. Réglez le nombre de
  colonnes dans le groupe de chaque page.
- **Largeur de la miniature** pour le mode `auto` (160–640 px, 320 px par
  défaut), l'**espacement** de la grille (0–64 px) et l'**intervalle entre
  éléments** (0–32 px). `auto` ajuste les cartes à cette largeur au lieu de les
  étirer sur toute la ligne.

Utilisez **Interface → Disposition** pour la grille commune. La disposition a son
propre interrupteur, indépendant de celui du masquage des éléments.

#### Cartes vidéo

Utilisez **Interface → Carte vidéo** pour l'apparence de chaque carte vidéo, où
qu'elle apparaisse (Accueil, recherche, abonnements, la barre latérale d'une
vidéo). La section a son propre interrupteur, elle fonctionne donc avec la grille
activée ou non :

- **Masquer les avatars de chaîne**, masquer les **métadonnées** vues/date, ou
  afficher les **titres complets** au lieu de les tronquer.
- **Aperçu au survol** : **Autoriser** laisse l'aperçu de YouTube tel quel,
  **Lire en muet** garde l'aperçu animé mais le rend silencieux (le lecteur
  principal n'est jamais touché), et **Masquer** le retire tandis que la
  miniature reste cliquable.
- **Habillage de la miniature** (son propre groupe) : masquer le **bouton
  « … »**, masquer les **boutons au survol** (Regarder plus tard, Ajouter à la
  file), des **coins droits**, **flouter chaque miniature** de 0 à 20 px et
  remplacer les **miniatures animées** par leur image fixe (expérimental —
  YouTube échange la source sur place, et l'interrupteur réagit à cet échange).
- **Vidéos vues** : le marqueur de reprise de YouTube (une vidéo regardée à
  moitié) reçoit un **badge** de coche, une miniature **assombrie**, une carte
  **estompée**, une carte en **noir et blanc**, une miniature **floutée** avec
  son propre rayon (1–24 px), ou la carte est **repliée en bandeau étiqueté** ou
  **masquée** entièrement. L'assombrissement et l'estompage prennent une
  intensité de 15 % à 90 % ; le survol et le focus clavier restaurent la carte,
  y compris le flou et le bandeau. Masquer utilise `display: none`, donc dans la
  grille de l'Accueil la case repliée reste vide ; le bandeau est l'option
  recommandée pour un fil plus soigné. Les vidéos non vues ne sont jamais
  marquées, car YouTube n'expose aucun indicateur fiable de « entièrement
  regardée ».
- **Mémoriser les vidéos terminées** (facultatif) : YouTube ne marque qu'une
  vidéo arrêtée à mi-chemin, donc une vidéo regardée jusqu'au bout n'est jamais
  marquée. Activé, le script garde une liste des vidéos terminées sur cet
  appareil — écrite quand une vidéo se termine ou atteint 90 % — et les mêmes
  styles badge/assombrissement/estompage/noir et blanc/flou/repli/masquage ainsi
  que les règles **Masquer les vues** s'y appliquent aussi. **Afficher la date de
  visionnage** ajoute la date enregistrée à la miniature. L'onglet **Cache**
  montre combien de vidéos sont mémorisées et efface l'historique ; les entrées
  expirent au bout de 180 jours, la liste est limitée à 5 000 identifiants et
  reste sur cet appareil (elle ne fait pas partie d'une sauvegarde des réglages).
- **Marquer vu à la main** (facultatif) : un bouton de coche sur les cartes et
  les lignes de playlist marque ou démarque une vidéo sans la lire. Il écrit le
  même historique local, donc les styles « vu », la règle **Masquer les vues**
  et le filtre des playlists réagissent aussitôt ; il fonctionne sans
  **Mémoriser les vidéos terminées** et n’apparaît pas sur les publicités, les
  Shorts ni les directs.

Le bloc s'ouvre sur une miniature qui suit vos modifications, et survoler un
interrupteur entoure dans l'exemple la partie qu'il change.

#### Apparence

**Réglages → Apparence** habille YouTube Plus lui-même et repeint YouTube
lui-même avec la même palette — il n'y a pas d'interrupteur séparé pour le site.
La section a son propre interrupteur et s'ouvre sur une miniature en direct d'un
panneau de réglages :

- **Thème** : **Auto** suit le thème clair ou sombre de YouTube, ou fige
  l'interface du script en **Clair** ou **Sombre**.
- **Couleur d'accent** : neuf préréglages — rouge, orange, jaune, vert,
  turquoise, bleu, violet, rose et ardoise — ou n'importe quelle couleur via le
  sélecteur ou une valeur hexadécimale. L'accent pilote les boutons, les champs,
  la barre latérale des réglages, les menus déroulants, les interrupteurs et les
  surbrillances, et les contrôles prennent ses teintes et bordures douces plutôt
  qu'un aplat uniforme ; la pilule de recherche de l'en-tête le reprend en un
  seul contour, et la cibler éclaircit le bord avec un anneau doux. La valeur par
  défaut conserve le rouge de YouTube.
- **Fond** : garder la surface du thème, la **teinter** avec l'accent, ou choisir
  une couleur **personnalisée**.
- **Police** : la pile par défaut, la police système, une pile à empattements ou
  à chasse fixe, ou une famille de polices personnalisée. **Utiliser aussi sur
  YouTube** l'applique à la page, et apparaît dès qu'une police autre que celle
  par défaut est choisie.
- **Effets** : **Verre** floute le panneau, les notifications et les boîtes de
  dialogue derrière une surface translucide ; **Réduire le mouvement** supprime
  les animations du script et le défilement fluide.
- **Nuit** : atténue toute la page (0–80 %) et ajoute un **filtre lumière
  bleue** chaud (0–80 %). Tous deux sont des overlays traversables au clic, donc
  l'en-tête, le lecteur et le panneau continuent de fonctionner ; appliquez-les
  toujours, **quand la page est sombre**, ou **selon un horaire** entre deux
  heures (une plage comme 22:00 à 07:00 traverse minuit). L'overlay est
  revérifié chaque minute et quand vous revenez à l'onglet, et l'interrupteur le
  coupe entièrement.

Avec Apparence activée, les surfaces, textes, icônes et couleurs d'appel à
l'action de YouTube suivent le thème, l'accent et le fond choisis, et son menu,
ses menus déroulants, boutons et champs prennent les teintes de l'accent.
Désactiver la section restaure YouTube tel qu'il était.

Le texte, les bordures et les contrôles sont dérivés de la surface réelle, si
bien qu'un fond clair personnalisé reste lisible et que les contrôles natifs
suivent son jeu de couleurs. Chaque option a une description d'une ligne, et la
survoler met en évidence la partie de la miniature qu'elle change.

### Fil

Réordonne les cartes déjà chargées sur l'accueil, les abonnements et l'onglet
Vidéos d'une chaîne — les plus longues, les plus courtes ou les plus vues
d'abord — avec le sélecteur au-dessus de la grille ou dans **Paramètres →
Interface → Fil**. Les publicités, les cartes épinglées et les nouveaux lots
gardent leur place ; rien n'est téléchargé et l'ordre de YouTube revient dès
que le tri est désactivé.

Les filtres sur la même grille masquent ou atténuent les Shorts, les directs
et les cartes à venir, les cartes d’une plage de durée choisie ou les cartes
sans badge de durée ; ils s’appliquent aussi aux résultats de recherche.

Les outils du fil sont désactivés par défaut : activez **Outils du fil** dans
**Paramètres → Interface → Fil** pour utiliser le tri et les filtres.

### Playlists

Une barre de filtres au-dessus de toute playlist — y compris Regarder plus
tard — et de la file de la page de lecture restreint les éléments déjà chargés
par titre, état de visionnage et durée, avec un compteur « N sur M affichées ».
Les vidéos partiellement vues comptent comme non vues ; seul le repère à 90 %
ou l’historique local compte comme terminé. Rien n’est réordonné, supprimé ni
réécrit, et les mixes n’ont pas de barre.

La barre peut aussi afficher le nombre d’éléments chargés et la durée totale,
et un bouton facultatif retire les éléments terminés via le menu de YouTube
après une confirmation qui indique le nombre exact.

Une sélection multiple facultative ajoute une case à chaque ligne et une barre
fixe avec le nombre, la durée totale, Effacer, Inverser, Retirer et Ajouter à la
file d’attente. Maj+clic sélectionne une plage, Espace bascule la case au focus
et Échap efface. Les deux actions cliquent tour à tour le menu propre à YouTube
de chaque ligne ; le retrait est confirmé avec le nombre, et une navigation, un
changement de réglages ou une ligne en échec arrêtent l’exécution et signalent le
résultat partiel. Les mixes n’ont pas de cases.

### Dossiers de playlists

Les dossiers du guide de gauche regroupent vos playlists sans les modifier :
créez, renommez et supprimez des dossiers dans **Paramètres → Groupes**, puis
choisissez un dossier pour chaque playlist affichée par le guide ou la page
Playlists. Un dossier s’ouvre en liens simples, retient son état replié et
s’affiche même avec une seule playlist. Un interrupteur optionnel marque les
lignes natives qui appartiennent à un dossier et les masque en CSS ; les lignes
restent donc dans la page. Une playlist que YouTube ne renvoie plus est marquée
**Indisponible** jusqu’à ce que vous la retiriez.

### Chaînes

Sur **youtube.com/feed/channels**, une barre au-dessus de la liste exporte les
chaînes auxquelles vous êtes abonné — nom, handle, URL, identifiant de chaîne et
nombre d’abonnés — dans un fichier CSV ou JSON. **Exporter** clique sur la
continuation de YouTube jusqu’à ce que la liste soit complète, affiche le nombre
chargé et un bouton Arrêter, et s’arrête à la limite choisie (100–5000, 5000 par
défaut) dans **Paramètres → Sauvegarde**. Le fichier est écrit localement ; rien
n’est envoyé et aucun abonnement n’est modifié.

**Activité des chaînes** (désactivée par défaut) marque chaque carte comme
**active**, **inactive** ou **inconnue** à partir du flux RSS public de la
chaîne et filtre la liste selon ce statut. Le seuil est de 180 jours par défaut.
**Se désabonner des inactives** n’agit que sur les chaînes inactives dont
l’identifiant est connu, confirme le nombre et clique le menu de chaque carte ;
les chaînes inconnues ne sont jamais touchées. Les requêtes sont anonymes et ne
contiennent que des identifiants ou handles publics.

**Notifications de nouvelles publications** (désactivées par défaut) vérifient
les chaînes choisies toutes les 15–120 minutes tant qu’un onglet YouTube est
ouvert et visible, mémorisent la vidéo la plus récente de chaque chaîne et
affichent une notification de bureau par nouvelle publication. La première
vérification ne fait que mémoriser les vidéos actuelles, les heures calmes
masquent le message sans perdre l’état, et la limite par vérification garde le
reste pour plus tard. Cela ajoute l’autorisation `GM_notification` ; sans elle,
le message apparaît comme un avis dans la page. Les requêtes sont les mêmes
appels RSS anonymes.

### Groupes d’abonnements

**Paramètres → Groupes** classe les chaînes auxquelles vous êtes abonné dans des
groupes nommés et colorés ; une chaîne peut appartenir à plusieurs. Sur
**youtube.com/feed/subscriptions**, un sélecteur au-dessus du fil ne garde que
les cartes du groupe choisi, indique combien sont affichées et le signale quand
le groupe n’a aucune vidéo chargée ; **Tous** rétablit le fil. Un bouton en
grille sur chaque carte ouvre les mêmes groupes, pour affecter une chaîne sans
quitter la page. Les groupes restent sur cet appareil, voyagent dans la
sauvegarde des paramètres et n’en sortent jamais.

**Flux de groupes** (désactivé par défaut) charge les dernières publications
publiques des chaînes d’un groupe via le RSS de YouTube dans **Paramètres →
Organiser**, un groupe à la fois. Un clic est nécessaire, les requêtes sont
anonymes et ne portent que des identifiants ou noms publics de chaînes, et les
résultats sont mis en cache le temps configuré. Le RSS renvoie les 15 dernières
publications par chaîne, sans nombres de vues.

### Lecteur

- **Qualité préférée** jusqu'à 4320p (8K), limitée par ce que YouTube propose ;
  appliquée une fois, vérifiée une fois, retentée au plus une fois
- **Volume** : un volume cible facultatif. Avec **Mémoriser le volume** activé,
  le dernier volume que vous avez réglé à la main est restauré ; jusque-là (et
  toujours avec la mémoire désactivée) le pourcentage configuré s'applique
- **Lire en boucle** la vidéo actuelle
- **Vitesse par défaut** (0,25×–2×) appliquée au démarrage d'une vidéo
- **Mémoriser la position** (facultatif) : reprend là où vous vous êtes arrêté,
  de 10 à 15 s avant la fin
- **Bouton d'image dans l'image** dans les contrôles du lecteur
- **Bouton de capture** : capture l'image actuelle en PNG nommée d'après la vidéo
  et sa position (`youtube-<id>-0105.png`). Enregistrez-la dans un fichier ou
  copiez-la dans le presse-papiers ; rien n'est envoyé. La capture est locale,
  donc une image que le navigateur refuse de lire (une publicité, un flux d'une
  autre origine) affiche une notification et laisse le lecteur fonctionner
- **Boutons supplémentaires du lecteur** : reculer ou avancer de 10 secondes,
  changer la vitesse par pas de 0,25×, copier le lien à la seconde actuelle ou
  seulement l'ID de la vidéo et — désactivé par défaut — copier la transcription
  (Maj-clic télécharge le même TXT que celui exporté par Comment Kit). Chaque
  bouton a son propre interrupteur. **Statistiques pour les curieux** est
  expérimental et désactivé par défaut : il ouvre le propre élément de menu de
  YouTube quand le lecteur en a un et se masque quand il n'y en a pas
- **Filtre d'image** : préréglages (**Éclatant**, **Cinéma**, **Chaud**,
  **Froid**) ou **Personnalisé** avec des curseurs de luminosité, contraste,
  saturation et teinte. Le filtre n'atteint que la vidéo en cours de lecture,
  donc les miniatures, les aperçus au survol, les sous-titres et les contrôles
  gardent leurs propres couleurs, et une publicité n'est jamais teintée
- **Mode cinéma sur chaque vidéo** (facultatif) : ouvre chaque vidéo en mode
  cinéma exactement une fois. Votre sortie manuelle du mode cinéma est respectée
  pour cette vidéo
- **Atténuation cinéma** (facultatif) : estompe les vidéos associées et les
  commentaires autour du lecteur, éventuellement seulement pendant la lecture.
  Le plein écran l'emporte toujours, et les pages autres que celle d'une vidéo ne
  sont jamais atténuées
- **Bouton de remplissage de la fenêtre** : étire le lecteur sur la fenêtre du
  navigateur sans le plein écran du navigateur. Appuyez à nouveau, quittez la
  page ou passez en plein écran et la mise en page normale revient
- **Raccourcis clavier** : liez n'importe quelle action du lecteur —
  lecture/pause, saut, vitesse, volume, vidéo précédente/suivante, plein écran,
  cinéma, PiP, boucle, sous-titres, j'aime/je n'aime pas, copie du lien ou de
  l'ID de la vidéo et captures — à vos propres touches. Les valeurs livrées
  gardent `Alt+P` pour le PiP et `[` / `]` pour la vitesse ; tout le reste
  commence non lié pour ne prendre aucun raccourci natif de YouTube. Cliquez un
  champ et appuyez sur une touche pour la lier, Retour arrière pour délier, et
  **Rétablir les valeurs par défaut** pour revenir à la carte livrée. Un accord
  partagé est signalé sous la liste, et les combinaisons Ctrl/⌘ appartiennent au
  navigateur, elles sont donc rejetées plutôt que de ne rien faire en silence.

La vitesse est appliquée une fois par vidéo : une vitesse choisie à la main n'est
pas écrasée avant la vidéo suivante. L'onglet Lecteur s'ouvre sur un exemple en
direct du lecteur qui suit les valeurs choisies ; chaque option a une description
d'une ligne, et la survoler met en évidence la partie de l'exemple qu'elle change.

### Shorts

Activez la fonction dans **Réglages → Interface → Shorts** pour passer
automatiquement au Short suivant.
**Défilement automatique** met en pause un Short terminé et affiche un anneau de
compte à rebours rouge autour du bouton de relecture. Appuyez sur le bouton pour
recommencer, ou attendez le Short suivant.
**Ignorer les vidéos longues** avance quand le Short actuel dépasse la durée
configurée. Les deux interrupteurs partagent un délai de 0 à 10 secondes, avec
5 secondes par défaut. Un délai de 0 avance immédiatement. La fonction démarre
désactivée.

### Je n'aime pas

Activez **Je n'aime pas** dans les réglages pour afficher les estimations de
[Return YouTube Dislike](https://returnyoutubedislike.com) sur les pages de vidéo
et dans les Shorts. Vous pouvez choisir un format de nombre et personnaliser la
barre de proportion et l'infobulle sur les pages de vidéo.
Dans les Shorts, l'estimation apparaît sous le contrôle natif « je n'aime pas ».
Quand ce contrôle est absent, une icône en lecture seule et un compteur occupent
leur propre emplacement sous « J'aime » et héritent de l'apparence des contrôles
Shorts adjacents.
La fonction démarre désactivée. Une fois activée, elle envoie l'ID de la vidéo
actuelle à `returnyoutubedislikeapi.com` et met les résultats en cache pour la
session actuelle.
L'onglet Je n'aime pas s'ouvre sur un exemple en direct de la ligne de notation
et de l'infobulle ; chaque option a une description d'une ligne, et la survoler
met en évidence la partie qu'elle change.

### Commentaires

Activez **Commentaires** dans les réglages, puis ouvrez le panneau depuis le
bouton à côté du contrôle de tri des commentaires de YouTube quand l'en-tête est
disponible.
Utilisez **Rechercher** pour filtrer et trier les commentaires chargés. **Résultats par page** dans **Paramètres → Commentaires** définit le nombre de lignes affichées à la fois par Rechercher, Chronologie et Transcription ; 0, la valeur par défaut, garde toute la liste sur une seule page. Le champ de recherche porte sur le texte du commentaire et sur le pseudo de l’auteur. Sur une
page de vidéo, **Chronologie** regroupe les commentaires par horodatage.
Sélectionnez un horodatage pour y sauter, ou utilisez **Défilement automatique**
pour suivre la lecture. Le défilement manuel ou la pagination mettent le suivi en
pause jusqu'à ce que vous réactiviez le défilement automatique. Par défaut, un
commentaire de la chronologie s'ouvre quand la lecture atteint son horodatage.
Sélectionnez **Afficher le commentaire** pour le révéler plus tôt, ou désactivez
ce comportement dans **Réglages → Commentaires**. La recherche place **Filtres**
et **Actions** sous le champ de recherche. Filtres, Actions, Télécharger et le
bouton à trois points ouvrent des menus au-dessus de la liste. La recherche et la
chronologie affichent l'avatar YouTube de l'auteur quand il est disponible. Les commentaires avec une image ou un GIF joint affichent une miniature sous le
texte ; sélectionnez-la pour ouvrir l'image en taille réelle. Les horodatages d'un commentaire sont mis en évidence et cliquables : sélectionnez-en un pour y amener le lecteur, ou maintenez-le enfoncé pour lire un aperçu à partir de ce moment jusqu'au relâchement.
Utilisez le compteur de réponses sous un commentaire pour déplier son fil et
charger plus de réponses. Pendant le chargement des réponses, le fil affiche une
ligne de remplacement scintillante par réponse en route (jusqu'à huit), et une
fois un fil entièrement chargé, le compteur correspond aux réponses qu'il montre
réellement.
L'en-tête affiche le nombre de commentaires chargés et offre des contrôles
d'actualisation et de réglages. **Charger plus** demande plus de commentaires à
YouTube. **Réglages → Commentaires → Source des commentaires** choisit leur
origine : **Automatique** utilise l'API de commentaires de YouTube et se rabat
sur la liste de la page en cas d'échec ; **Liste de la page** fait défiler et lit
la page comme avant ; **API YouTube** utilise toujours l'API.

Le panneau suit la hauteur du lecteur par défaut. Faites glisser sa poignée de
redimensionnement ou choisissez une hauteur dans **Réglages → Commentaires**.
Double-cliquez la poignée ou appuyez sur Entrée quand elle a le focus pour revenir
au dimensionnement automatique. Le bouton d'épinglage en bas à droite verrouille
le panneau sur la hauteur du lecteur et masque la poignée ; désépinglez-le pour
restaurer le comportement de hauteur précédent. L'état épinglé est mémorisé. Les
mêmes réglages vous laissent choisir l'onglet d'ouverture et **Ouvrir par
défaut**, activé sur une nouvelle installation. Fermer le panneau désactive cette
option, l'ouvrir la réactive, et le choix est mémorisé.
Le panneau des commentaires a son propre réglage de **Thème** : **Comme YouTube** suit la page, tandis que **Clair** ou **Sombre** repeint le panneau, les cartes du lecteur et les aperçus de la barre de progression même si YouTube utilise l'autre thème. **Échap** ferme le panneau.
Le panneau et son bouton d'ouverture restent hors du plein écran, y compris le
plein écran de fenêtre avec F11, et reviennent quand le plein écran se termine.

À l'ouverture, le panneau charge les commentaires par lots jusqu'à atteindre
1 000 ou que YouTube n'en ait plus. Le chargement maintient la page et le panneau
en place.
Pendant qu'un lot est en route, la liste montre des lignes de remplacement
scintillantes ; les nouveaux commentaires apparaissent en fondu, et les lignes
déjà à l'écran gardent leur place au lieu d'être re-rendues.
Vous pouvez arrêter le chargement depuis le panneau et changer la cible dans les
réglages. Réglez-la sur 0 pour un chargement manuel. Le panneau garde son état
ouvert ou fermé quand vous passez à une autre vidéo et quand vous rechargez la
page. Le bouton Commentaires est un ouvreur de la page de vidéo ; les pages de
chaîne ne l'affichent jamais, et les directs tiennent à la fois le bouton et le
panneau hors de la page parce que leur discussion vit dans le chat.

Dans **Réglages → Commentaires → Commentaires dans le lecteur**, activez ou
désactivez les cartes automatiques de commentaires ou réglez leur position, durée
d'affichage, nombre maximum, opacité et animation. Les cartes apparaissent quand
la lecture atteint l'horodatage d'un commentaire et affichent l'avatar de l'auteur
et le nombre de « j'aime » YouTube. Par défaut, jusqu'à deux cartes peuvent
apparaître dans le coin supérieur droit, chacune pendant cinq secondes de temps
vidéo. Un interrupteur contrôle les cartes en fenêtre comme en plein écran ;
**Masquer les cartes en plein écran** les désactive uniquement là et est désactivé
par défaut. L'opacité s'applique tant que vous ne pointez pas vers les cartes ;
survoler ou focaliser une carte la rend totalement opaque. **Garder les cartes au
survol** laisse une carte à l'écran tant que le pointeur ou le focus clavier
repose dessus, même après la fin de son temps, pour que vous finissiez de la lire.
**Minimum de « j'aime » sur les cartes** masque les cartes de commentaires sous le
nombre de « j'aime » choisi, uniquement dans l'overlay du lecteur ; 0 garde tous
les commentaires. **Commentaires par horodatage** limite combien de commentaires partageant un
horodatage apparaissent dans la Chronologie, les cartes du lecteur et les aperçus
de la barre ; **Ordre dans un horodatage** choisit leur ordre. Par défaut, deux
commentaires restent, les plus aimés d'abord, et 0 les affiche tous.

**Souligner les « j'aime » populaires** teinte le nombre de « j'aime » d'un
commentaire avec la couleur d'accent proportionnellement à sa popularité parmi les
commentaires chargés, pour que les commentaires les plus aimés ressortent d'un
coup d'œil. L'accent apparaît dans les résultats de recherche, la chronologie, les
lignes de réponses, l'aperçu de la barre de progression et les cartes du lecteur.

Chaque contrôle de l'onglet Commentaires porte une description d'une ligne de son
effet. Un aperçu en direct en haut de l'onglet montre le panneau et les cartes du
lecteur tels qu'ils seront ; survoler ou focaliser un réglage met en évidence la
partie de l'aperçu qu'il change, et l'aperçu suit chaque valeur à mesure que vous
la modifiez.

La carte de chaleur de la barre de progression est facultative. Ses marqueurs
sont posés sur la barre de progression de la vidéo. **Nombre maximum de marqueurs
sur la barre** limite combien apparaissent et fusionne les commentaires proches
dans les marqueurs restants ; 0 les ajuste à la largeur de la barre. Survolez un
marqueur ou focalisez-le avec le clavier pour prévisualiser les commentaires.
Sélectionnez-le pour sauter à son premier horodatage.
L'onglet **Transcription** fonctionne avec le contenu que YouTube a chargé sur la
page.
Exportez les résultats disponibles en CSV, JSON ou TXT. Importez le CSV en UTF-8
avec un séparateur virgule dans Excel ou LibreOffice.

La fonction Commentaires démarre désactivée. Elle traite le contenu localement et
garde un cache facultatif de courte durée des commentaires. Les contrôles de
réponses utilisent la pagination propre à YouTube. YouTube décide quelles
transcriptions et quels commentaires sont disponibles pour le panneau.

### Filtre de commentaires

Activez **Filtre de commentaires** dans les réglages pour masquer, flouter ou
marquer les commentaires qui ressemblent à du spam. La fonction démarre
désactivée, et rien n'est masqué tant que vous ne l'activez pas.

Les règles intégrées notent le nom affiché du commentateur — des pseudonymes qui
ressemblent à des domaines, des mots de spam translittérés, des suffixes
numériques et des signaux similaires — et, éventuellement, le texte du
commentaire. Chaque règle a un poids et son propre interrupteur. Les poids des
règles correspondantes s'additionnent, et un commentaire n'est filtré qu'au niveau
du **Seuil de filtrage** (4 par défaut) ou au-delà, donc une seule règle
correspondante de faible poids — par exemple un pseudonyme à trois tirets bas —
ne masque jamais un utilisateur normal. Les règles de texte sont désactivées par
défaut.

Ajoutez vos propres règles sous **Règles personnalisées** : correspondance avec
l'auteur, le texte ou les deux, par sous-chaîne, mot entier, valeur exacte ou
expression régulière, avec un nom et un poids facultatifs. Les motifs invalides,
vides et trop complexes sont marqués sur place et ne s'exécutent jamais. Les
auteurs listés dans **Auteurs autorisés**, un par ligne, ne sont jamais filtrés
quel que soit le score ; la correspondance ignore la casse, les espaces
supplémentaires et un `@` initial.

Une action s'applique aux deux surfaces. **Masquer** retire le commentaire et
propose **Afficher**, plus un interrupteur **Afficher les filtrés** et un compteur
de filtrés dans le panneau.
**Flouter** garde le commentaire en place et le révèle au survol ou au focus
clavier.
**Marquer** le garde avec un badge de pourcentage sur YouTube et une puce dans le
panneau. Chaque ligne filtrée du panneau propose **Autoriser l'auteur**, et un
commentaire natif masqué propose **Autoriser cet auteur** ; une autorisation
donnée pendant que les réglages sont ouverts est conservée à l'enregistrement. Le
propriétaire de la vidéo et les auteurs vérifiés sont exemptés par défaut, et
**Afficher le badge de score** ajoute le pourcentage aussi aux avis natifs
Masquer et Flouter ; la puce de score d'une ligne du panneau est toujours
affichée.

**Essayer une règle** évalue les réglages en brouillon à mesure que vous tapez un
nom d'auteur et un texte de commentaire, avec une option pour traiter l'auteur
comme propriétaire de la chaîne ou vérifié. Il affiche le score, le seuil, chaque
règle correspondante avec son poids et toute exemption, et il fonctionne même
quand le filtre est désactivé.

Le filtre s'applique à la propre section de commentaires de YouTube, y compris
les commentaires des publications de chaîne, et dans la Recherche et la
Chronologie du panneau des commentaires ; chaque surface a son propre
interrupteur. Un parent masqué emporte ses réponses avec lui, et les réponses
filtrées sous un parent visible sont comptées dans le fil. Le filtrage du panneau
se fait au rendu, donc les modifications de règles s'appliquent aux commentaires
déjà chargés et ne réécrivent jamais le cache local.

### Traduction

Activez **Traduction** dans les réglages pour avoir un bouton **Traduire** sur la
description de la vidéo, sur les commentaires de YouTube et sur les lignes du
panneau des commentaires. Sur YouTube, le bouton est en haut à droite d'un
commentaire, à côté de son menu à trois points, et sous la description à côté des
propres contrôles de YouTube ; dans le panneau des commentaires, chaque ligne
l'affiche à l'extrémité droite, à côté du menu de la ligne. Le contrôle de
traduction de YouTube est masqué tant que le nôtre est disponible. La fonction
démarre activée et utilise Google Traduction, qui ne nécessite ni compte ni clé.

Un clic affiche la traduction sous le texte d'origine. Appuyez à nouveau sur le
bouton pour la masquer, utilisez l'icône de copie pour copier le résultat, ou
**Réessayer** quand le fournisseur échoue. Choisissez **Au lieu de l'original**
sous **Afficher la traduction** pour masquer le texte source pendant que la
traduction est ouverte — il est seulement masqué, jamais supprimé, et revient
quand vous fermez la traduction. Avec **Quand traduire → Automatiquement**, les
commentaires visibles et la description se traduisent sans clic, deux requêtes à
la fois, et une requête automatique échouée est retentée au bout d'une minute.

**Traduire vers** suit la langue de l'interface par défaut et s'applique à toutes
les surfaces. **Traduire uniquement ces langues** et **Ne jamais traduire ces
langues** évitent le travail selon la langue détectée par le fournisseur ; un
commentaire déjà dans la langue cible reste tel quel et ne reçoit pas de
traduction. Un commentaire dans une langue ignorée affiche un court avis au lieu
d'une traduction. **Masquer les messages d'erreur** garde les échecs du
fournisseur silencieux ; le bouton Traduire reste disponible pour réessayer.

Les traductions sont mises en cache 24 heures par défaut, donc revenir à une vidéo
ou remonter vers un commentaire est instantané. L'onglet **Cache** montre l'espace
utilisé par le cache de traductions à côté de l'historique des vidéos vues, et
efface l'un ou l'autre seul ou les deux ensemble ; 0 heure désactive le cache.
Google Traduction est utilisé sans clé ; DeepL, Microsoft Translator, OpenAI,
Yandex Translate et un LibreTranslate auto-hébergé sont disponibles avec vos
propres identifiants, qui restent dans ce navigateur. Le texte n'est envoyé au
fournisseur choisi que lorsque vous traduisez ou que le mode automatique tourne ;
les réglages, le cache et les filtres de langue restent locaux.

### Sélecteurs CSS personnalisés

Ajoutez vos propres sélecteurs CSS dans l'onglet Interface pour masquer des
éléments supplémentaires. Chaque entrée devient `selector { display: none
!important }` dans la feuille de style générée. Pour qu'un sélecteur collé ne
s'échappe pas de cette règle, la saisie est limitée à 300 caractères et 50
entrées ; les sélecteurs contenant `{`, `}`, `;`, `@`, un saut de ligne, une barre
oblique inversée ou un délimiteur de commentaire CSS (`/*`, `*/`) sont rejetés,
tout comme les entrées vides et en double.

### Journal

L'onglet **Journal** des réglages est un journal de diagnostic limité à la
session en cours : niveaux de capture de **Désactivé** à **Débogage** (par
défaut **Avertissements**), une liste en direct avec filtres par niveau et par
zone, recherche, pause, compteurs par niveau, détails et pile dépliables, copie
du contenu filtré ou du journal entier, téléchargement en texte ou JSON, et
effacement. Le tampon conserve 1000 entrées par défaut (100–5000), ne survit pas
à un rechargement et ne quitte pas ce navigateur : corps de requête, en-têtes,
cookies, texte des commentaires et noms d'auteurs ne sont pas enregistrés. Le
fil d'Ariane couvre le démarrage, la navigation, les changements de réglages, le
lancement des fonctions, les requêtes HTTP, le thème et les actions de
l'interface, et chaque entrée porte une zone (`core`, `interface`, `http`,
`commentKit`, …) ainsi que le code `YP-####` pour les erreurs.

## Réglages

Enregistrés par le gestionnaire d'userscripts (stockage GM) sous
`yp_settings_v1` ; chaque option ci-dessous vit dans le schéma de la
fonctionnalité, donc un ancien blob de réglages est migré et normalisé au
chargement.

- Ouvrez les réglages depuis l'engrenage de l'en-tête, depuis la ligne **YouTube
  Plus** du menu déployé, depuis le menu du gestionnaire d'userscripts, ou avec
  `Ctrl+M`. L'engrenage, la ligne du menu et le raccourci basculent le panneau.
- Le panneau s'ancre à droite et pousse la page sur le côté au lieu de la
  couvrir, donc chaque changement est visible pendant que vous le faites. La page
  continue de défiler et reste utilisable ; le panneau n'est pas modal.
- Chaque modification est prévisualisée sur la page immédiatement.
  **Enregistrer** persiste et ferme ; **Annuler**, le bouton de fermeture,
  `Escape`, l'engrenage, la ligne du menu et `Ctrl+M` restaurent les réglages
  enregistrés. **Réinitialiser** prévisualise les valeurs par défaut sans les
  enregistrer.
- Faites glisser le bord gauche du panneau, ou focalisez-le et utilisez
  Gauche/Droite/Début/Fin, pour le redimensionner entre 340 et 800 px. Il s'ouvre
  à 640 px, et la largeur est mémorisée d'une session à l'autre. Sous 400 px, le
  rail d'onglets se replie en icônes. Dans une fenêtre de largeur téléphone
  (moins de 720 px), le panneau occupe toute la largeur, et votre largeur
  mémorisée revient quand la fenêtre s'agrandit.
- Le panneau se rouvre sur le dernier onglet utilisé, même après un rechargement.
  L'ouvrir depuis le panneau des commentaires saute quand même directement à
  l'onglet Commentaires.
- Stylé pour correspondre à YouTube en thèmes clair et sombre, avec un rail
  d'onglets vertical et un marqueur actif coulissant. Naviguez entre les onglets
  avec les flèches ou focalisez la recherche avec `/`. Chaque ligne de réglage
  s'illumine d'un léger voile d'accent au survol, sur chaque onglet.
- Recherchez dans tous les réglages et descriptions de cartes, y compris les
  onglets que vous n'avez pas ouverts ; un résultat vide affiche un indice et un
  **Effacer la recherche** en un clic
- L'onglet Général s'ouvre sur un exemple en direct de l'entrée des réglages,
  l'indice `Ctrl+M` et une notification dans le coin choisi. Il montre aussi la
  langue en brouillon, pour que vous voyiez la langue de l'interface avant
  d'enregistrer.
- **Chaînes → Onglet d'arrivée** ouvre un lien de chaîne sur l'onglet choisi —
  Vidéos, Shorts, Playlists, En direct, Communauté ou À propos — au lieu de
  l'Accueil de YouTube. Toutes les racines de chaîne fonctionnent (`/@handle`,
  `/channel/ID`, `/c/name`, `/user/name`, y compris un `/featured` final), et la
  requête et le hash sont conservés. La redirection utilise `replace`, donc
  Retour ne rebondit pas à travers elle ; les onglets, les pages en direct, les
  vidéos et la recherche ne sont pas touchés. **Par défaut** conserve le
  comportement de YouTube.
- L'onglet Apparence habille le panneau et toute la page : thème, accent, fond,
  police et effets, prévisualisés sur une miniature pendant que vous modifiez.
- L'onglet Traduction définit le fournisseur, la langue cible, la traduction
  manuelle ou automatique, où apparaît le résultat et quelles surfaces
  reçoivent un bouton ; il prévisualise aussi un commentaire traduit.
- L'onglet Cache rassemble ce que le script garde sur cet appareil : le cache de
  traductions et l'historique des vidéos vues partagent une jauge, avec une
  couleur et une valeur pour chaque entité, et peuvent être configurés, effacés
  un par un ou ensemble.
- Onglet Sauvegarde : un résumé de ce que contient une copie, téléchargez ou
  copiez les réglages **enregistrés** en JSON — jamais le brouillon
  prévisualisé — puis restaurez depuis un fichier déposé ou du texte collé, qui
  est validé avant toute application ; une réinitialisation protégée restaure
  toutes les valeurs par défaut
- L'onglet Journal est un journal de diagnostic limité à la session : choisissez
  le niveau de capture, suivez la liste en direct avec les filtres par niveau et
  par zone et la recherche, ouvrez une entrée pour ses détails et sa pile,
  copiez la vue filtrée ou tout le journal, téléchargez-le en texte ou JSON et
  effacez-le. Le tampon conserve 1000 entrées et est vide après un rechargement.
- Onglet Mises à jour : les points forts de chaque version, les plus récentes en
  premier, avec le journal complet à un clic. Un point sur l'onglet marque une
  version que vous n'avez pas encore ouverte
- Onglet À propos : une introduction guidée — version, auteur et liens du
  dépôt, les six domaines de fonctionnalités, licence, langues de l'interface,
  une note de confidentialité et le journal complet
- Anglais, russe, chinois, espagnol, portugais, allemand, français et japonais

## Développement

```bash
npm install
npm test             # tests unitaires node:test
npm run build        # paquet de production → dist/ + copié à la racine du dépôt
npm run ci           # vérification i18n + build + vérification des artefacts
```

Architecture et recettes de fonctionnalités : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Boucle de développement et vérification des sélecteurs :
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Contribuer

Les contributions sont bienvenues. Lisez [CONTRIBUTING.md](CONTRIBUTING.md) pour
la configuration, les conventions et la liste de vérification des pull requests ;
le backlog des tâches est dans [TODO.md](TODO.md).

## Sécurité

Signalez les vulnérabilités en privé — voir [SECURITY.md](SECURITY.md).
N'ouvrez pas d'issue publique pour un problème de sécurité.

## Autres scripts Plus

La même approche — un panneau de réglages, le même aspect — pour d'autres sites.

| Script | Ce qu'il fait | Installer |
| --- | --- | --- |
| [Steam Plus](https://github.com/NemoKing1210/steam-plus) | Traduction et un panneau de réglages pour la boutique et la communauté Steam. | [Installer](https://raw.githubusercontent.com/NemoKing1210/steam-plus/main/steam-plus.user.js) |
| [X Plus](https://github.com/NemoKing1210/x-plus) | Traduction, téléchargement de médias et nettoyage de l'interface pour X. | [Installer](https://raw.githubusercontent.com/NemoKing1210/x-plus/main/x-plus.user.js) |
| [GitHub Plus](https://github.com/NemoKing1210/github-plus) | Un panneau de réglages et une galerie plein écran pour les images en Markdown rendu. | [Installer](https://raw.githubusercontent.com/NemoKing1210/github-plus/main/github-plus.user.js) |
| [Letterboxd Plus](https://github.com/NemoKing1210/letterboxd-plus) | Notes de films externes et améliorations de l'interface. | [Installer](https://raw.githubusercontent.com/NemoKing1210/letterboxd-plus/main/letterboxd-plus.user.js) |
| [Backloggd Plus](https://github.com/NemoKing1210/backloggd-plus) | Informations de jeu supplémentaires et une interface plus riche. | [Installer](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js) |

## Licence

[MIT](LICENSE).

Un projet indépendant, sans lien avec YouTube ni Google.
