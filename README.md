# Quanteieri

Calendario personale: per ogni giorno scegli una o più icone e, se vuoi, scrivi una nota accanto a ognuna. Poi guardi le statistiche.

Tre progetti separati, ognuno con il suo `package.json`:

| Cartella | Cosa contiene | Tecnologie |
| --- | --- | --- |
| [`api/`](api) | API REST e database | Node.js, Fastify, SQLite (better-sqlite3) |
| [`web/`](web) | Sito web | React, Vite |
| [`app/`](app) | App Android | Expo, React Native |

Sito e app non toccano mai il database: passano sempre dall'API (`/api/v1`).
Le icone sono di [Phosphor Icons](https://phosphoricons.com) (licenza MIT); l'elenco delle chiavi
è in `api/src/icons.ts` e va tenuto uguale in `web/src/lib/icons.tsx` e `app/lib/icons.tsx`.

Tutte le librerie usate sono open source e gratuite.

Per metterlo su un server: [`deploy/`](deploy).

## Avvio in locale

```bash
cd api && npm install && npm run dev     # http://127.0.0.1:3000/api/v1/health
cd web && npm install && npm run dev     # http://localhost:5173
cd app && npm install && npx expo start
```
