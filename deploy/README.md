# Pubblicazione sulla VPS

Tutto quello che serve per mettere Quanteieri su un server Debian o Ubuntu.

## Come è fatto

| Cosa | Dove sta sul server |
| --- | --- |
| Codice (copia del repo, ramo `main`) | `/opt/quanteieri` |
| Database | `/var/lib/quanteieri/quanteieri.db` |
| Copie di sicurezza (ogni notte alle 3:30, tenute 14 giorni) | `/var/lib/quanteieri/backup` |
| Segreto e impostazioni dell'API | `/etc/quanteieri/api.env` |
| Contatti mostrati nella pagina Privacy | `/opt/quanteieri/web/.env.production.local` |
| Configurazione di Caddy per questo sito | `/etc/caddy/sites/quanteieri.caddy` |

- **Caddy** risponde su internet: procura da solo il certificato HTTPS, serve il sito (`web/dist`) e passa `/api` all'API.
- **L'API** gira come servizio `quanteieri-api`, con un utente suo senza permessi, e ascolta solo in locale sulla porta 3000.
- Sessioni scadute e ospiti abbandonati li toglie l'API da sola, all'avvio e poi una volta al giorno.

## Prima installazione

1. Il dominio deve già puntare all'indirizzo IP della VPS (record A), altrimenti il certificato non arriva.
2. Sul server, come root:

```bash
curl -fsSL https://raw.githubusercontent.com/robetto/quanteieri/main/deploy/installa.sh -o installa.sh
bash installa.sh esempio.it contatto@esempio.it "Nome Cognome"
```

L'email e il nome compaiono nelle pagine `/privacy` e `/elimina-account`.
Lo script si può rilanciare: non rigenera il segreto e non tocca il database.

## Aggiornare

Dopo aver unito le modifiche in `main`:

```bash
bash /opt/quanteieri/deploy/aggiorna.sh
```

Fa una copia del database, scarica il codice, ricostruisce API e sito, riavvia l'API e controlla che risponda.

## Comandi utili

```bash
systemctl status quanteieri-api          # l'API è accesa?
journalctl -u quanteieri-api -n 50       # ultime righe del registro
systemctl list-timers quanteieri-backup  # prossima copia di sicurezza
systemctl start quanteieri-backup        # una copia subito
```

## Ripristinare una copia

```bash
systemctl stop quanteieri-api
cd /var/lib/quanteieri
mv quanteieri.db quanteieri.db.prima   # il database attuale, da cancellare a ripristino riuscito
rm -f quanteieri.db-wal quanteieri.db-shm
cp backup/quanteieri-AAAA-MM-GG-HH-MM.db quanteieri.db
chown quanteieri:quanteieri quanteieri.db
systemctl start quanteieri-api
```

Le copie stanno sullo stesso server: se si perde il server si perdono anche loro.
Conviene scaricarne una ogni tanto sul proprio computer:

```bash
scp root@esempio.it:/var/lib/quanteieri/backup/quanteieri-*.db .
```

## Altri siti sullo stesso server

Il file principale `/etc/caddy/Caddyfile` contiene solo `import sites/*.caddy`: ogni sito ha il suo file
in `/etc/caddy/sites`. Per aggiungerne uno si crea lì un file nuovo (per esempio `altro.caddy`) con il suo
dominio, poi `systemctl reload caddy`. Se ha una sua API, deve usare una porta diversa dalla 3000.

## Se c'è già un altro programma sulle porte 80 e 443

`installa.sh` si ferma se le porte 80 o 443 sono già occupate (nginx, Apache…): due programmi non possono
rispondere sulla stessa porta. In quel caso non si installa Caddy; si aggiunge a quello che c'è già un sito che:

- serve i file di `/opt/quanteieri/web/dist`, e per ogni indirizzo che non è un file risponde con `index.html`;
- passa `/api/` a `http://127.0.0.1:3000`, inoltrando l'indirizzo del visitatore (`X-Forwarded-For`).
