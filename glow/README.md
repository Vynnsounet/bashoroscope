# Glow 🌷

Petite appli (PWA) cosy pour suivre skincare, dents, douche et cheveux, avec XP, séries, quêtes, mascotte, suivi de la peau (stress, cycle, photos) et rappels.
Toutes les données restent sur l'appareil.

## Lancer en local
```
npm install
npm run dev
```

## Publier sur ton téléphone (GitHub Pages)
1. Fusionne la branche dans `main`.
2. Sur GitHub : **Settings → Pages → Source : GitHub Actions**.
3. Le workflow `.github/workflows/glow-pages.yml` publie l'appli à `https://<utilisateur>.github.io/<repo>/`.
4. Ouvre ce lien sur le téléphone puis « Ajouter à l'écran d'accueil » (sur iPhone : Safari → Partager).

HTTPS est requis pour la caméra (scan, photos) et les notifications. Sur iPhone, les notifications ne fonctionnent qu'une fois l'appli ajoutée à l'écran d'accueil (iOS 16.4+).

## Application Android (APK)
L'appli est aussi empaquetée en vraie app Android avec Capacitor (dossier `android/`).

**Télécharger** : une fois la branche fusionnée dans `main`, le workflow `glow-apk.yml` construit l'APK et le publie dans
**Releases → « Glow (dernier APK) » → `Glow.apk`** (ou dans les artifacts de l'exécution du workflow).

**Installer** : ouvrir `Glow.apk` sur le téléphone et autoriser l'installation depuis cette source (« sources inconnues »).
Les mises à jour s'installent par-dessus sans perdre les données : l'APK est toujours signé avec la même clé (`android/glow-debug.keystore`).
Cette clé est publique dans le dépôt : elle convient pour un usage personnel, pas pour publier sur le Play Store.

**Compiler en local** (JDK 17+ et SDK Android avec la plateforme 34) :
```
npm install
npm run android:apk
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

Dans l'APK, les rappels sont de vraies notifications Android programmées : elles sonnent même appli fermée.
Sur Android 12+, autoriser « alarmes et rappels » pour une ponctualité à la minute (bouton dans Moi → Mes rappels).

## Rappels
Réglables dans **Moi → Mes rappels**. Les notifications se déclenchent quand l'appli est ouverte ou en arrière-plan.
Pour être prévenu·e appli fermée, exporter les rappels vers le calendrier du téléphone (fichier `.ics`).

## Banque de produits

`public/products.json` (~53 000 produits, recherche et codes-barres hors ligne) est générée depuis l'export public d'[Open Beauty Facts](https://openbeautyfacts.org), © ses contributeurs, licence [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
Pour la régénérer : télécharger `en.openbeautyfacts.org.products.csv.gz` (static.openbeautyfacts.org/data), le décompresser, puis `node scripts/build-products.mjs export.csv`.
