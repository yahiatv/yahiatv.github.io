# PROJECT_STATE — Yahia TV Official Website & LG webOS TV Web App

## 1. Objectifs Principaux & Vision
- Site vitrine officiel et portail de téléchargement de **Yahia TV** (`https://yahiatv.github.io/`) basé sur le design Stitch (`projects/7309162218920860276`) et les règles `ui-ux-pro-max`.
- Connexion directe des téléchargements APK TV & Mobile au même endpoint que la mise à jour In-App (`Anisghd-lab/Yahia-TV-Releases`), tout en conservant `Anisghd-lab/Yahia-TV` privé et intact.
- **Web App Smart TV LG webOS (`https://yahiatv.github.io/tv/`)** : portage OTT identique à l'application Android Yahia TV (`com.ghdinteractivestudio.yahiatv`, `GHD INTERACTIVE STUDIO`) en `1920x1080` pour navigateur webOS, alimenté par le Worker Edge dédié `yahia-tv-webos-api`.

## 2. État d'Avancement Réel
- **Site Vitrine & Téléchargement** : `index.html`, `download.html`, `releases.js`, `404.html`, `.nojekyll`, `README.md`, 6 visuels `assets/`, bandeau défilant vert `#C7F36B` (`9622344` / `http://aftv.news/9622344`), accès direct vers `tv/index.html`.
- **Edge Worker dédié Web App** (`worker/yahia-tv-webos-api.js` déployé sur Cloudflare `yahia-tv-webos-api.dili-express-notifications-dispatcher.workers.dev`) :
  - `/api/home`, `/api/catalog` (`noel`, `movies`, `series`, `animes`, `documentaires`), `/api/platform` (11 plateformes : Netflix, Prime Video, Disney+, Apple TV+, HBO Max, Canal+, Paramount+, Crunchyroll, ADN, TF1+, france.tv), `/api/search`, `/api/detail` (saisons, épisodes, similaires), `/api/watch` (résolution native HLS/MP4 sans pub), `/api/live` (toutes les 954 chaînes + EPG `guide`), `/api/live/play` + `/api/stream` (résolution XOR `miaw.ltd/api/tv/frame` + `northlive.lol` `PLAY_TOKEN`/`play_url` et réécriture HLS CORS `*`).
- **Web App LG webOS (`tv/`)** : `tv/index.html`, `tv/styles.css`, `tv/providers.js`, `tv/player.js`, `tv/app.js`, `tv/appinfo.json`, `tv/manifest.webmanifest`, `tv/icon.png` (192x192), `tv/largeIcon.png` (512x512).
- **Tests automatisés validés** :
  - `tests/webos-tv.test.mjs` (`4/4` réussis) : `appinfo.json`/`manifest.webmanifest`, parsing M3U/logos, API Edge identique à l'app (Home + 954 chaînes + TF1 + Films + Netflix + Watch HLS) et rendu Chromium 1920x1080.
  - `tests/site.test.mjs` (`6/6` réussis) : intégrité HTML/Downloader `9622344`, téléchargement complet + SHA-256 des APK, rendu Chromium.
