# wrappedIO

Récap annuel 2026 façon « Wrapped » pour Stremio, Nuvio (via Trakt) et Trakt.

- `public/index.html` : interface en stories (tap / flèches), sans build
- `api/stremio.js` : login Stremio + lecture de la bibliothèque (identifiants non stockés)
- `api/trakt.js` : historique Trakt 2026 (profil public)

## Déploiement (Vercel)
Variable d'environnement : `TRAKT_CLIENT_ID` (app Trakt, https://trakt.tv/oauth/applications).

## Limites
- Stremio ne conserve qu'un cumul par titre : stats approximatives, mois = dernier visionnage.
- Nuvio : passe par Trakt (sync Trakt activée dans Nuvio). Lecture directe du backend Nuvio non implémentée.
