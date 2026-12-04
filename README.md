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

## Déploiement sur VPS (Docker)
```bash
git clone https://github.com/Wallacecleaver/wrappedIO && cd wrappedIO
echo "TRAKT_CLIENT_ID=ton_client_id" > .env
docker compose up -d --build   # écoute sur 127.0.0.1:3000
```
Reverse proxy HTTPS (Caddy) : `wrapped.tondomaine.fr { reverse_proxy 127.0.0.1:3000 }`
puis un enregistrement DNS A vers l'IP du VPS (Cloudflare : proxy activé ou non).

## Stockage et dashboard
- Données dans `DATA_DIR` (`/data`, volume Docker `wrapped-data`) : compteurs anonymes uniquement, jamais d'identifiants.
- Dashboard : `/admin`, protégé par `ADMIN_PASSWORD` (mets-le dans `.env`). Il affiche les stats et le **mode Noël** (neige + couleurs de fête sur le site public, désactivable d'un clic).
