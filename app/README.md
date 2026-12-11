# Quanteieri: app Android

Expo (React Native) con Expo Router. Legge e scrive i dati tramite l'API in `../api`.

```bash
npm install
cp .env.example .env      # indirizzo dell'API
npx expo start            # apri con Expo Go o con l'emulatore Android
```

Le dipendenze native si aggiungono con `npx expo install <pacchetto>`, che sceglie la versione compatibile con l'SDK.

## Build

Le build si fanno nel cloud con EAS; i profili sono in `eas.json` e puntano all'API di produzione.

```bash
npx eas-cli@latest login                                  # una volta sola
npx eas-cli@latest init                                   # una volta sola: collega il progetto @bertadev/quanteieri
npx eas-cli@latest build -p android --profile preview     # APK da installare sul telefono
npx eas-cli@latest build -p android --profile production  # AAB per Google Play
```

## Aggiornamenti al volo (EAS Update)

Le modifiche al codice JavaScript dell'app (schermate, grafica, logica) arrivano ai telefoni senza nuova build e senza passare da Google Play:

```bash
npm run update:preview      # per chi ha l'APK di prova (profilo preview)
npm run update:production   # per chi ha l'app da Google Play (profilo production)
```

- L'app controlla gli aggiornamenti a ogni apertura e li scarica in sottofondo: la novità si vede all'apertura successiva.
- Ogni build è legata a un canale (`preview` o `production`, in `eas.json`): un aggiornamento raggiunge solo le app del suo canale.
- `runtimeVersion` usa la politica `fingerprint`: se cambia qualcosa di nativo (nuova libreria nativa, permessi, versione di Expo, icona o splash) gli aggiornamenti al volo non arrivano più alle app vecchie e serve una nuova build.
- Gli aggiornamenti usano l'API di produzione, scritta in `.env.production`.

Una volta sola, dopo `eas init`, serve `npx eas-cli@latest update:configure`: aggiunge in `app.json` l'indirizzo degli aggiornamenti (`updates.url`). Le build fatte prima di questo passo non ricevono aggiornamenti al volo.

Icona, icona adattiva e splash si rigenerano con `assets/sorgenti/icona.mjs` (serve Chrome avviato con `--remote-debugging-port=9333`).
