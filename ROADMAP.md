# Roadmap

Stato aggiornato al 6 dicembre 2026. Quando uno step è finito ed è in `main`, spunta la casella.

> Le fasi 5, 6 e 7 hanno gli stessi numeri usati nei segnaposto del codice ("In arrivo nella fase 5").
> Le altre sono state ricostruite a partire dal codice esistente: il piano originale non era stato salvato nel repo.

| Fase | Cosa | Stato |
| --- | --- | --- |
| 1 | Struttura dei tre progetti | Fatta |
| 2 | API: utenti e accesso | Fatta |
| 3 | API: voci del calendario | Fatta |
| 4 | Accesso su sito e app | Fatta, da provare su browser e telefono |
| 5 | Calendario | Da fare |
| 6 | Statistiche | API fatta, schermate da fare |
| 7 | Impostazioni | API fatta, schermate da fare |
| 8 | Pubblicazione di API e sito sulla VPS | Da fare |
| 9 | Build Android e prove | Da fare |
| 10 | Pubblicazione su Google Play | Da fare |

## Fase 1: struttura dei tre progetti

- [x] Cartelle separate `api/`, `web/`, `app/`, ognuna con il suo `package.json`
- [x] API Fastify con SQLite e sistema di migrazioni
- [x] Schema iniziale del database: `users`, `sessions`, `entries`, `settings`
- [x] Endpoint `/api/v1/health` e `/api/v1/icons`, con test
- [x] Sito React + Vite con tre pagine segnaposto
- [x] App Expo con tre tab segnaposto
- [x] 10 icone Phosphor con chiavi condivise tra API, sito e app

## Fase 2: API, utenti e accesso

- [x] Utente anonimo creato al primo avvio: `POST /auth/anonymous`
- [x] Registrazione con email e password, hash scrypt: `POST /auth/register`
- [x] Un anonimo che si registra tiene i suoi giorni
- [x] Login con token di accesso (15 minuti) e token di rinnovo (90 giorni): `POST /auth/login`
- [x] Rinnovo con rotazione del token e logout: `POST /auth/refresh`, `POST /auth/logout`
- [x] Controllo del token su tutte le rotte protette
- [x] Validazione con zod e limite di 10 richieste al minuto su login e registrazione
- [x] Test
- [x] Revisione e unione della PR #2 in `main`

## Fase 3: API, voci del calendario

- [x] `GET /entries?from=&to=`: voci di un intervallo, massimo 400 giorni
- [x] `PUT /entries/:date`: crea o sostituisce il giorno, icona obbligatoria e nota facoltativa
- [x] `DELETE /entries/:date`
- [x] Validazione di data, icona e nota
- [x] Ogni utente vede e modifica solo le proprie voci
- [x] Test

## Fase 4: accesso su sito e app

- [x] Client API con token e rinnovo automatico (`web/src/lib/api.ts`, `app/lib/api.ts`)
- [x] Avvio senza registrazione come utente anonimo
- [x] Sito: pagine di login e registrazione, salvataggio della sessione
- [x] App: schermate di login e registrazione, token in `expo-secure-store`
- [x] Logout
- [ ] Prova a mano nel browser e sull'emulatore Android

## Fase 5: calendario

- [ ] Guida di stile: colori, caratteri e componenti di base (lo stile attuale è provvisorio)
- [ ] Vista mensile con l'icona scelta in ogni giorno
- [ ] Passaggio al mese precedente e successivo, tasto "oggi"
- [ ] Tocco su un giorno: scelta dell'icona e nota
- [ ] Modifica e cancellazione di una voce
- [ ] Stati di caricamento ed errore
- [ ] Sito (`web/src/pages/Calendar.tsx`)
- [ ] App (`app/app/index.tsx`)

## Fase 6: statistiche

- [x] API: `GET /stats?from=&to=` con totale, conteggi per icona e per mese, serie più lunga
- [ ] Sito (`web/src/pages/Stats.tsx`)
- [ ] App (`app/app/statistiche.tsx`)

## Fase 7: impostazioni

- [x] API: `GET` e `PUT /settings`, oggetto JSON libero
- [x] API: `GET /me` e `DELETE /me` per profilo e cancellazione dell'account
- [ ] Primo giorno della settimana, tema chiaro o scuro
- [ ] Cambio email e password (manca anche nell'API)
- [ ] Esportazione dei propri dati
- [ ] Cancellazione dell'account dall'app e dal sito (richiesta da Google Play)
- [ ] Sito (`web/src/pages/Settings.tsx`)
- [ ] App (`app/app/impostazioni.tsx`)

## Fase 8: pubblicazione di API e sito sulla VPS

Va fatta prima della fase 10: l'app pubblicata deve parlare con un'API in HTTPS, e Google Play chiede due pagine web pubbliche.

- [ ] Dominio che punta alla VPS
- [ ] Build dell'API e avvio come servizio (systemd)
- [ ] Caddy: HTTPS, file statici di `web/dist`, proxy di `/api` verso la porta 3000
- [ ] File `.env` di produzione (con `JWT_SECRET`) e cartella del database fuori dal repo
- [ ] Backup automatico del file SQLite
- [ ] Procedura di aggiornamento (pull, build, riavvio)
- [ ] Pagina pubblica con l'informativa sulla privacy
- [ ] Pagina pubblica per chiedere la cancellazione dell'account e dei dati

## Fase 9: build Android e prove

- [ ] Confermare il nome del pacchetto in `app/app.json` (ora `com.quanteieri.app`): dopo il primo caricamento su Google Play non si può più cambiare
- [ ] Icona, icona adattiva, splash e nome definitivi
- [ ] `EXPO_PUBLIC_API_URL` che punta al dominio di produzione
- [ ] Account Expo e `eas.json` con i profili di build (APK per le prove, AAB per lo store)
- [ ] Firma dell'app: chiave di caricamento gestita da EAS
- [ ] Prova dell'APK su un telefono vero, con l'API di produzione

## Fase 10: pubblicazione su Google Play

- [ ] Creare l'app nella Play Console (account sviluppatore già attivo)
- [ ] Scheda dello store: descrizione breve e completa, icona 512×512, immagine in evidenza 1024×500, almeno 2 screenshot del telefono
- [ ] Informativa sulla privacy: indirizzo della pagina della fase 8
- [ ] Modulo "Sicurezza dei dati": email, note e voci del calendario raccolte, cifratura in transito, cancellazione possibile
- [ ] Indirizzo per la cancellazione dell'account (pagina della fase 8)
- [ ] Questionario sulla classificazione dei contenuti, pubblico di destinazione, dichiarazione sugli annunci
- [ ] Primo caricamento dell'AAB a mano nella Play Console, traccia di test interno
- [ ] Test chiuso: se l'account sviluppatore è personale e creato dopo il 13 novembre 2023, servono almeno 12 tester per 14 giorni prima di poter chiedere la produzione
- [ ] Account di servizio Google per caricare le versioni successive con `eas submit`
- [ ] Invio in revisione e rilascio in produzione
- [ ] Procedura per gli aggiornamenti: aumento di `versionCode`, build, invio
