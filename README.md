# wrappedIO

Récap annuel 2026 de ta bibliothèque Stremio.

- `public/index.html` : intro et récap en stories, sans build
- `api/stremio.js` : login Stremio + lecture de la bibliothèque (identifiants non stockés)

## Limites
- Stremio ne conserve qu'un cumul par titre : stats approximatives, mois = dernier visionnage.

## Déploiement sur VPS (Docker)
```bash
git clone https://github.com/Wallacecleaver/wrappedIO && cd wrappedIO
docker compose up -d --build   # écoute sur 127.0.0.1:3000
```
Reverse proxy HTTPS (Caddy) : `wrapped.tondomaine.fr { reverse_proxy 127.0.0.1:3000 }`
puis un enregistrement DNS A vers l'IP du VPS (Cloudflare : proxy activé ou non).

## Stockage et dashboard
- Données dans `DATA_DIR` (`/data`, volume Docker `wrapped-data`) : compteurs anonymes uniquement, jamais d'identifiants.
- Dashboard : `/admin`, protégé par `ADMIN_PASSWORD` (mets-le dans `.env`). Il affiche les stats Stremio et le **mode Noël**.
- Pour les anciennes journées qui mélangeaient plusieurs sources, le nombre de récaps Stremio est conservé. Le total horaire quotidien mélangé est exclu des stats.

## Visuels

L’intro utilise les [captures de l’application desktop publiées par Stremio](https://blog.stremio.com/stremio-brand-update-app-redesign/).
