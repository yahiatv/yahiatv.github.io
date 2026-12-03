# PROJECT_STATE — Yahia TV Official Website

## 1. Objectifs Principaux & Vision
- Site vitrine officiel et portail de téléchargement de **Yahia TV** (`https://yahiatv.github.io/`) basé sur le design Stitch (`projects/7309162218920860276`) et les règles `ui-ux-pro-max`.
- Connexion directe et dynamique des téléchargements APK TV & Mobile au même endpoint que la mise à jour In-App (`Anisghd-lab/Yahia-TV-Releases`), tout en gardant le code source (`Anisghd-lab/Yahia-TV`) privé.
- Barre passante horizontale sous la barre de navigation affichant le code Downloader (`9622344`) et le lien direct (`http://aftv.news/9622344`) avec la couleur verte de l'icône (`#C7F36B`).

## 2. État d'Avancement Réel
- **Pages & Assets** : `index.html`, `download.html`, `releases.js`, `404.html`, `.nojekyll`, `README.md`, 6 visuels locaux dans `assets/`.
- **Barre passante Downloader** : ajoutée sous `<nav>` sur `index.html` et `download.html` (défilement infini, pause au survol/focus, support `prefers-reduced-motion`, copie au clic sur `9622344`, lien `http://aftv.news/9622344`, thème vert `#C7F36B`).
- **Tests automatisés (`6/6`)** via `node --test tests/site.test.mjs` :
  - Sélection exacte TV vs Mobile dans `releases.js` et fallback `DEFAULT_RELEASE`.
  - Intégrité HTML, présence du bandeau `#downloader-ticker-bar` sous `</nav>`, code `9622344`, lien `http://aftv.news/9622344` et couleur `#C7F36B`.
  - Serveur HTTP statique (`200` sur toutes les pages/images).
  - Téléchargement complet des deux APK depuis `Anisghd-lab/Yahia-TV-Releases` avec contrôle signature `PK` (`504b0304`), taille et checksum `SHA256SUMS.txt`.
  - Rendu headless Chromium sur `index.html` et `download.html`.

## 3. Lacunes, Dettes Techniques & Points de Vigilance
- **Push API/Git vers `yahiatv/yahiatv.github.io`** : bloqué tant que l'organisation `yahiatv` refuse le fine-grained PAT actuel (> 366 jours, ID `22394274`). Un token classic (`repo`, `admin:org`, `workflow`) ou un fine-grained PAT <= 366 jours sur `yahiatv` est requis pour `git push`.

## 4. Ce qu'il Reste à Faire
- Pousser ce commit sur `yahiatv/yahiatv.github.io` (`main`) et vérifier la mise à jour en direct sur `https://yahiatv.github.io/`.
