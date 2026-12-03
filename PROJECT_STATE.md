# PROJECT_STATE — Yahia TV Official Website & LG webOS TV Web App

## 1. Objectifs Principaux & Vision
- Site vitrine officiel et portail de téléchargement de **Yahia TV** (`https://yahiatv.github.io/`) basé sur le design Stitch (`projects/7309162218920860276`) et les règles `ui-ux-pro-max`.
- Connexion directe des téléchargements APK TV & Mobile au même endpoint que la mise à jour In-App (`Anisghd-lab/Yahia-TV-Releases`), tout en conservant `Anisghd-lab/Yahia-TV` privé et intact.
- **Web App Smart TV LG webOS (`https://yahiatv.github.io/tv/`)** : portage OTT complet (`com.ghdinteractivestudio.yahiatv`, `GHD INTERACTIVE STUDIO`) en résolution `1920x1080` pour navigateur webOS, avec métadonnées `appinfo.json` + `manifest.webmanifest` pour épingler l'icône officielle sur l'écran d'accueil webOS.

## 2. État d'Avancement Réel
- **Site Vitrine & Téléchargement** : `index.html`, `download.html`, `releases.js`, `404.html`, `.nojekyll`, `README.md`, 6 visuels `assets/`, bandeau défilant vert `#C7F36B` (`9622344` / `http://aftv.news/9622344`), boutons d'accès direct vers `tv/index.html`.
- **Web App LG webOS (`tv/`)** :
  - `tv/index.html`, `tv/styles.css`, `tv/providers.js`, `tv/player.js`, `tv/app.js`
  - `tv/appinfo.json`, `tv/manifest.webmanifest`, `tv/icon.png` (192x192), `tv/largeIcon.png` (512x512)
  - Lecture directe CORS navigateur (Live TV IPTV-org FR/AR + Free-TV HD, Films Archive.org MP4, Documentaires NASA 4K, Séries TVMaze, favoris & reprise `localStorage`), lecteur HLS/MP4 (`hls.js` + HTML5 natif), navigation télécommande D-Pad + Back `461` + Magic Remote + guide d'épinglage webOS.
- **Tests automatisés validés (`10/10`)** via `node --test tests/webos-tv.test.mjs tests/site.test.mjs` (`0` échec).

## 3. Points de Vigilance Technique (CORS Navigateur)
- Les sources `miaw.tv` / `miaw.ltd` bloquent le chargement navigateur direct (`x-frame-options: DENY`, sans `Access-Control-Allow-Origin`). En environnement navigateur pur sans passerelle CORS dédiée, l'application webOS utilise les flux Live TV & VOD CORS natifs (`IPTV-org`, `Free-TV`, `Archive.org`, `NASA Video`, `TVMaze`) et propose dans **Paramètres** un champ optionnel pour connecter une passerelle Cloudflare Worker `/proxy?url=`.
