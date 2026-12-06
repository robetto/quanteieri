# Quanteieri: API

Node.js + Fastify + SQLite. Tutte le rotte sono sotto `/api/v1` e parlano JSON.

```bash
npm install
cp .env.example .env   # poi imposta JWT_SECRET
npm run dev            # http://127.0.0.1:3000/api/v1/health
npm test
```

## Login

- Il token di accesso (`accessToken`) dura 15 minuti e va nell'header `Authorization: Bearer <token>`.
- Il token di rinnovo (`refreshToken`) dura 90 giorni; `POST /auth/refresh` lo sostituisce con uno nuovo.
- Password cifrate con scrypt (incluso in Node). Login, registrazione e rinnovo: massimo 10 richieste al minuto per IP.

## Rotte

| Metodo e percorso | Login | Cosa fa |
| --- | --- | --- |
| `GET /health` | no | Controllo che il server sia vivo |
| `GET /icons` | no | Elenco delle icone (`key`, `label`) |
| `POST /auth/anonymous` | no | Crea un utente anonimo. Corpo: `{ device? }` |
| `POST /auth/register` | facoltativo | `{ email, password, device? }`. Con il token di un anonimo, l'anonimo diventa registrato e tiene i suoi giorni |
| `POST /auth/login` | no | `{ email, password, device? }` |
| `POST /auth/refresh` | no | `{ refreshToken }` → nuovi token |
| `POST /auth/logout` | no | `{ refreshToken }` → chiude la sessione |
| `GET /entries?from=AAAA-MM-GG&to=AAAA-MM-GG` | sì | Giorni dell'intervallo (max 400 giorni) |
| `PUT /entries/:date` | sì | `{ items }` crea o sostituisce il giorno: `items` è un elenco da 1 a 10 righe `{ icon, note? }`; la stessa icona può ripetersi. Solo oggi e i giorni passati fino a 5 anni indietro, altrimenti `400 date_not_editable` |
| `DELETE /entries/:date` | sì | Cancella il giorno |
| `GET /stats?from=&to=` | sì | Totale, conteggi per icona, per mese, serie più lunga. Senza date: tutto |
| `POST /visits` | sì | `{ date }`: oggi, nel fuso dell'utente, ha aperto il sito o l'app. Serve ai premi |
| `GET /awards` | sì | Tutti i premi con avanzamento e data; `fresh` elenca quelli ottenuti con questa chiamata |
| `GET /settings`, `PUT /settings` | sì | Oggetto JSON libero (max 10 KB) |
| `GET /me` | sì | Profilo |
| `PUT /me/email` | sì | `{ email, password }` cambia l'email. `400 wrong_password`, `409 email_taken` |
| `PUT /me/password` | sì | `{ currentPassword, newPassword }` cambia la password, chiude tutte le sessioni e restituisce nuovi token |
| `GET /me/export` | sì | Tutti i dati dell'utente: profilo, impostazioni, giorni |
| `DELETE /me` | sì | Cancella account e tutti i dati |

Errori: `400 { error: "invalid_input", issues: [...] }`, `401`, `409 email_taken`, `429` troppe richieste.
