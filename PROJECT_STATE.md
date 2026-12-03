# PROJECT_STATE — Yahia TV Official Website

## 1. Objectifs Principaux & Vision
- Site vitrine officiel et portail de téléchargement de **Yahia TV** basé fidèlement sur le design Stitch (`projects/7309162218920860276`) et les guidelines `ui-ux-pro-max`.
- Connexion directe et dynamique des téléchargements APK TV & Mobile au même endpoint que la mise à jour In-App (`Anisghd-lab/Yahia-TV-Releases`), tout en gardant le code source (`Anisghd-lab/Yahia-TV`) privé.
- Déploiement public automatisé sur GitHub Pages.

## 2. État d'Avancement Réel
- **Pages & Assets implémentés** : `index.html`, `download.html`, `releases.js`, `404.html`, `.nojekyll`, `README.md`, 6 visuels locaux dans `assets/` (`logo-rounded.png`, `screen-accueil.jpg`, `screen-livetv.jpg`, `screen-detail.jpg`, `screen-catalogue.jpg`, `screen-plateformes.jpg`).
- **Tests automatisés validés (`6/6`)** via `node --test tests/site.test.mjs` :
  - Sélection exacte TV vs Mobile dans `releases.js` et fallback `DEFAULT_RELEASE`.
  - Intégrité HTML, zéro lien cassé, zéro URL distante résiduelle.
  - Serveur HTTP statique (HTTP 200 sur toutes les routes/images).
  - Téléchargement réel complet des deux APK depuis `Anisghd-lab/Yahia-TV-Releases` avec contrôle signature `PK` (`504b0304`), taille API et checksum `SHA256SUMS.txt`.
  - Rendu headless Chromium sur `index.html` et `download.html` confirmant l'hydratation dynamique des liens de téléchargement.

## 3. Lacunes, Dettes Techniques & Points de Vigilance
- **Domaine `www.yahiatv.github.io`** : Sur GitHub Pages, `*.github.io` requiert que le propriétaire du dépôt s'appelle `yahiatv` (organisation ou compte GitHub `yahiatv` créable manuellement, et sans préfixe `www.` qui n'est pas routé par GitHub sur `*.github.io` sans DNS personnalisé). Tant que le dépôt est hébergé sous `Anisghd-lab/yahiatv.github.io`, l'URL publique servie par GitHub Pages est `https://anisghd-lab.github.io/yahiatv.github.io/`.

## 4. Ce qu'il Reste à Faire
- Générer le graphe AST Graphify (`graphify extract . --code-only`).
- Créer le dépôt GitHub public `Anisghd-lab/yahiatv.github.io`, pousser `main` et activer GitHub Pages.
- Vérifier les réponses HTTP en production sur GitHub Pages.
