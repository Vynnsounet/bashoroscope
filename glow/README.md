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

## Rappels
Réglables dans **Moi → Mes rappels**. Les notifications se déclenchent quand l'appli est ouverte ou en arrière-plan.
Pour être prévenu·e appli fermée, exporter les rappels vers le calendrier du téléphone (fichier `.ics`).
