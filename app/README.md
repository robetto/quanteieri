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
npx eas-cli@latest init                                   # una volta sola: collega il progetto all'account Expo
npx eas-cli@latest build -p android --profile preview     # APK da installare sul telefono
npx eas-cli@latest build -p android --profile production  # AAB per Google Play
```

Icona, icona adattiva e splash si rigenerano con `assets/sorgenti/icona.mjs` (serve Chrome avviato con `--remote-debugging-port=9333`).
