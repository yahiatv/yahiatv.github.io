# Yahia TV — Site Officiel

Site vitrine et portail de téléchargement officiel de **Yahia TV** (Android TV, Smartphone & Tablette).

## Fonctionnalités
- **Design Stitch officiel** (`#0B0D18`, mode sombre OLED, maquettes TV/Tablette/Mobile, galerie interactive, guide d'installation, FAQ).
- **Synchronisation directe avec l'In-App Update** : `releases.js` interroge le dépôt officiel [`Anisghd-lab/Yahia-TV-Releases`](https://github.com/Anisghd-lab/Yahia-TV-Releases/releases/latest) et met automatiquement à jour les liens directs des APK (`yahia-tv-tv-v*.apk` et `yahia-tv-mobile-v*.apk`), tailles et empreintes `SHA256SUMS.txt`.

## Tests
```bash
node --test tests/site.test.mjs
```


