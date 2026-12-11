# Roadmap

Stato aggiornato all'11 dicembre 2026. Quando uno step è finito, spunta la casella.

Ordine deciso: **prima il sito, completo e pubblicato; poi l'app Android.**
Lo stile grafico riprende un esempio fornito all'inizio del progetto ("Click To Zoom Calendar").

| Fase | Cosa | Stato |
| --- | --- | --- |
| 1 | Struttura dei tre progetti | Fatta |
| 2 | API: utenti e accesso | Fatta |
| 3 | API: voci del calendario | Fatta |
| 4 | Sito: accesso, registrazione, ospite | Fatta |
| 5 | Sito: calendario | Fatta e rivista |
| 6 | Sito: statistiche | Fatta, revisione rimandata |
| 7 | Sito: impostazioni e temi | Fatta, revisione rimandata |
| 8 | Sito: premi | Fatta, revisione rimandata |
| 9 | Pubblicazione di API e sito sulla VPS | Fatta |
| 10 | App Android | In corso |
| 11 | Pubblicazione su Google Play | Da fare |
| 12 | Icone personalizzate | Più avanti |

Il codice delle fasi 2-9 è tutto nel ramo `main` (PR da #2 a #8, unite il 6 dicembre 2026).

Il 7 dicembre 2026 il sito è stato considerato finito: il calendario è stato rivisto, le revisioni di statistiche, impostazioni e premi sono rimandate a più avanti.

## Fase 1: struttura dei tre progetti

- [x] Cartelle separate `api/`, `web/`, `app/`, ognuna con il suo `package.json`
- [x] API Fastify con SQLite e sistema di migrazioni
- [x] Schema iniziale del database: `users`, `sessions`, `entries`, `settings`
- [x] Endpoint `/api/v1/health` e `/api/v1/icons`, con test
- [x] Sito React + Vite con tre pagine segnaposto
- [x] App Expo con tre tab segnaposto
- [x] 10 icone Phosphor con chiavi condivise tra API, sito e app

## Fase 2: API, utenti e accesso

- [x] Utente anonimo (ospite): `POST /auth/anonymous`
- [x] Registrazione con email e password, hash scrypt: `POST /auth/register`
- [x] Un ospite che si registra tiene i suoi giorni
- [x] Login con token di accesso (15 minuti) e token di rinnovo (90 giorni): `POST /auth/login`
- [x] Rinnovo con rotazione del token e logout: `POST /auth/refresh`, `POST /auth/logout`
- [x] Controllo del token su tutte le rotte protette
- [x] Validazione con zod e limite di 10 richieste al minuto su login e registrazione
- [x] Test

## Fase 3: API, voci del calendario

- [x] `GET /entries?from=&to=`: voci di un intervallo, massimo 400 giorni
- [x] `PUT /entries/:date`: crea o sostituisce il giorno, da 1 a 8 righe, ognuna con un'icona e una nota facoltativa
- [x] `DELETE /entries/:date`
- [x] Validazione di data, icona e nota
- [x] Si scrivono solo oggi e i giorni passati, fino a 5 anni indietro
- [x] Ogni utente vede e modifica solo le proprie voci
- [x] Test

## Fase 4: sito, accesso e ospite

- [x] Client API con token e rinnovo automatico (`web/src/lib/api.ts`)
- [x] Schermata di benvenuto: "Accedi", "Crea un account", "Procedi come ospite"
- [x] Pagine di login e registrazione, sessione salvata nel browser
- [x] Logout

## Fase 5: sito, calendario

- [x] Stile dell'esempio: sfondo sfumato, pannelli di vetro, carattere Rubik (font e immagine serviti dal sito)
- [x] Schermata principale con il mese attuale, icone e nota in ogni giorno
- [x] Calendario sempre della stessa misura: ogni mese è disegnato su 6 settimane
- [x] Bottoni "Precedente" e "Successivo": fino a 5 anni indietro e 2 anni avanti, più "Oggi"
- [x] Click su un giorno: il calendario si ingrandisce sul giorno, come nell'esempio
- [x] Nel giorno ingrandito: fino a 8 righe, ognuna con un'icona e una nota facoltativa; la stessa icona può ripetersi
- [x] Modifica e cancellazione di una voce
- [x] Giorni futuri non cliccabili; oggi e i giorni passati sì
- [x] Stati di caricamento ed errore
- [x] Provato in Chrome su schermo grande, portatile e telefono
- [x] Revisione insieme: giorno ingrandito con le icone in alto, massimo 8 righe, icone tutte della stessa misura, telefono con caselle alte e frecce, giorni futuri più sbiaditi

## Fase 6: sito, statistiche

- [x] API: `GET /stats?from=&to=` con totale, conteggi per icona e per mese, serie più lunga
- [x] Pagina nello stile del calendario, con i colori del tema scelto
- [x] Scelta del periodo: da sempre, quest'anno, ultimi 12 mesi, ultimi 30 giorni
- [x] Riquadri: giorni segnati, icone messe, serie più lunga, icona più usata
- [x] Grafico delle volte per icona e grafico dei giorni segnati per mese
- [x] Provato in Chrome su schermo grande e telefono
- [ ] Revisione insieme, più avanti: quali numeri e grafici servono davvero

## Fase 7: sito, impostazioni e temi

- [x] API: `GET` e `PUT /settings`, oggetto JSON libero
- [x] API: `GET /me` e `DELETE /me` per profilo e cancellazione dell'account
- [x] API: `PUT /me/email`, `PUT /me/password`, `GET /me/export`
- [x] Sei temi già pronti; quello predefinito (Aurora) ha i colori e la foto dell'esempio
- [x] Tema personalizzato: sei colori a scelta, partendo da un tema pronto
- [x] Tema salvato nelle impostazioni dell'utente e applicato a tutto il sito
- [x] Cambio email e password, confermati con la password attuale
- [x] Esportazione dei propri dati in un file JSON
- [x] Cancellazione dell'account o dei dati dell'ospite (richiesta anche da Google Play)
- [x] Provato in Chrome su schermo grande e telefono
- [ ] Revisione insieme, più avanti: colori dei temi, testi, dettagli da correggere

## Fase 8: sito, premi

Traguardi che si ottengono usando il calendario, come i trofei di Reddit. Un premio ottenuto resta, anche se poi si cancellano dei giorni.

- [x] API: `POST /visits` segna che oggi il sito o l'app sono stati aperti
- [x] API: `GET /awards` con i 19 premi, l'avanzamento e quelli appena ottenuti
- [x] Premi per le aperture di fila (3, 7, 30, 100, 365 giorni)
- [x] Premi per i giorni segnati (1, 5, 25, 100, 365) e per i giorni segnati di fila (3, 7, 30, 100)
- [x] Premi speciali: 10 icone diverse, 8 righe in un giorno, 10 e 100 note, account creato
- [x] Pagina "Premi" con quelli ottenuti e l'avanzamento degli altri
- [x] Annuncio in basso quando si ottiene un premio
- [x] Provato in Chrome su schermo grande e telefono
- [ ] Revisione insieme, più avanti: quali premi, nomi e soglie

## Fase 9: pubblicazione di API e sito sulla VPS

Va fatta prima della fase 11: l'app pubblicata deve parlare con un'API in HTTPS, e Google Play chiede due pagine web pubbliche.

I file sono nella cartella [`deploy/`](deploy). Il sito è in linea dal 7 dicembre 2026 su <https://quanteieri.betto.ceo>.

- [x] Dominio che punta alla VPS: `quanteieri.betto.ceo` (record A su GoDaddy, droplet DigitalOcean con Ubuntu 24.04)
- [x] Avvio dell'API come servizio (systemd): `deploy/quanteieri-api.service`
- [x] Caddy: HTTPS, file statici di `web/dist`, proxy di `/api` verso la porta 3000: `deploy/Caddyfile`
- [x] File di configurazione di produzione (con `JWT_SECRET`) e cartella del database fuori dal repo
- [x] Backup automatico del file SQLite, ogni notte, tenuto 14 giorni
- [x] Pulizia periodica di ospiti abbandonati e sessioni scadute (la fa l'API, una volta al giorno)
- [x] Procedura di aggiornamento: `deploy/aggiorna.sh`
- [x] Pagina pubblica con l'informativa sulla privacy: `/privacy` (testo da rileggere insieme)
- [x] Pagina pubblica per chiedere la cancellazione dell'account e dei dati: `/elimina-account`
- [x] Unire le PR in `main`: il server scarica il codice da lì
- [x] Prima installazione sul server con `deploy/installa.sh` e prova del sito in HTTPS
- [x] Prova di ripristino di una copia di sicurezza

## Fase 10: app Android

Stesse funzioni e stesso stile del sito, con molte animazioni: tra le schermate, sui bottoni, a ogni azione.
Si prova sul telefono con Expo Go, collegata all'API di produzione (`app/.env`, che non sta nel repo).

- [x] Client API con token in `expo-secure-store`, schermate di accesso e registrazione
- [x] Prima prova su un telefono con Expo Go (Expo SDK 58)
- [x] Stile del sito: sfondo con la foto o la sfumatura, pannelli di vetro, carattere Rubik; il tema si legge dalle impostazioni dell'utente
- [x] Schermata di benvenuto con "Procedi come ospite", come sul sito
- [x] Animazioni e vibrazioni in tutta l'app (Reanimated, Gesture Handler, Haptics)
- [x] Calendario con zoom sul giorno; il mese si cambia con le frecce o trascinando
- [x] Statistiche
- [x] Premi, con la segnalazione dell'apertura giornaliera e l'annuncio del premio
- [x] Impostazioni e temi: scelta del tema, cambio di email e password, esportazione, cancellazione dell'account
- [x] Giorno ingrandito con il vetro sfocato, come sul sito (da Android 12; sui telefoni più vecchi resta scuro e pieno)
- [x] Nome del pacchetto confermato: `com.quanteieri.app` (dopo il primo caricamento su Google Play non si può più cambiare)
- [x] Logo "QI" (la gambetta della Q è una sega, la I è seghettata): icona, icona adattiva e splash dell'app, icona e logo del sito
- [x] `EXPO_PUBLIC_API_URL` che punta al dominio di produzione (nei profili di `app/eas.json`)
- [x] `eas.json` con i profili di build (APK per le prove, AAB per lo store)
- [x] Aggiornamenti al volo con EAS Update: `expo-updates`, canali `preview` e `production`, `runtimeVersion` a impronta (fingerprint)
- [x] Account Expo e collegamento del progetto: @bertadev/quanteieri, projectId in `app/app.json`
- [x] Collegare gli aggiornamenti al progetto Expo (`updates.url` in `app/app.json`)
- [ ] Prova dell'APK su un telefono vero, con l'API di produzione
- [ ] Prova di un aggiornamento al volo (`npm run update:preview`) sull'APK installato

## Fase 11: pubblicazione su Google Play

- [ ] Creare l'app nella Play Console (account sviluppatore già attivo)
- [ ] Scheda dello store: descrizione breve e completa, icona 512×512, immagine in evidenza 1024×500, almeno 2 screenshot del telefono
- [ ] Informativa sulla privacy: indirizzo della pagina della fase 9
- [ ] Modulo "Sicurezza dei dati": email, note e voci del calendario raccolte, cifratura in transito, cancellazione possibile
- [ ] Indirizzo per la cancellazione dell'account (pagina della fase 9)
- [ ] Questionario sulla classificazione dei contenuti, pubblico di destinazione, dichiarazione sugli annunci
- [ ] Primo caricamento dell'AAB a mano nella Play Console, traccia di test interno
- [ ] Test chiuso: se l'account sviluppatore è personale e creato dopo il 13 novembre 2023, servono almeno 12 tester per 14 giorni prima di poter chiedere la produzione
- [ ] Account di servizio Google per caricare le versioni successive con `eas submit`
- [ ] Invio in revisione e rilascio in produzione
- [ ] Accendere sul sito l'invito a scaricare l'app (già pronto, solo su Android): `VITE_APP_URL` con l'indirizzo di Google Play in `web/.env.production`
- [ ] Procedura per gli aggiornamenti: aumento di `versionCode`, build, invio

## Fase 12: icone personalizzate (più avanti)

Oltre alle 10 icone già pronte, ognuno potrà caricare le proprie: una semplice immagine.

- [ ] API: caricamento, elenco e cancellazione delle immagini dell'utente, con limiti di formato e dimensione
- [ ] API: le voci accettano anche le icone personalizzate dell'utente
- [ ] Sito: caricamento dell'immagine e scelta nel giorno insieme alle icone pronte
- [ ] Statistiche che contano anche le icone personalizzate
- [ ] App: stesse funzioni
- [ ] Backup delle immagini sulla VPS
