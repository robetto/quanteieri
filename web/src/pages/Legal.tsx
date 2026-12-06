import { Link } from 'react-router'

// Chi gestisce il sito e come contattarlo: si scrivono nel file web/.env.production.local
// sul server (vedi deploy/README.md), così non finiscono nel codice pubblico.
const OWNER = (import.meta.env.VITE_OWNER_NAME as string | undefined)?.trim()
const EMAIL = (import.meta.env.VITE_CONTACT_EMAIL as string | undefined)?.trim()

function Contact() {
  return EMAIL ? <a href={`mailto:${EMAIL}`}>{EMAIL}</a> : <em>indirizzo di contatto non ancora configurato</em>
}

/** Informativa sulla privacy: pagina pubblica, la chiede anche Google Play. */
export function Privacy() {
  return (
    <section className="legal">
      <h1>Privacy</h1>
      <p className="muted small">Ultimo aggiornamento: 6 dicembre 2026</p>

      <h2>Chi tiene i tuoi dati</h2>
      <p>
        Quanteieri è gestito da {OWNER || <em>titolare non ancora indicato</em>}. Per qualsiasi domanda sui tuoi
        dati scrivi a <Contact />.
      </p>

      <h2>Quali dati vengono salvati</h2>
      <ul>
        <li><strong>Account</strong>: l'indirizzo email e la password. La password è salvata solo in forma cifrata non reversibile: nessuno può leggerla.</li>
        <li><strong>Calendario</strong>: i giorni che segni, con le icone e le note che scrivi.</li>
        <li><strong>Impostazioni</strong>: il tema e i colori scelti.</li>
        <li><strong>Premi</strong>: i giorni in cui hai aperto Quanteieri e i premi ottenuti.</li>
        <li><strong>Accessi</strong>: per ogni dispositivo collegato, un codice che ti tiene dentro senza rifare il login. Scade dopo 90 giorni senza uso.</li>
        <li><strong>Registri tecnici</strong>: come ogni sito, il server annota indirizzo IP, ora e richiesta. Servono solo per la sicurezza e per riparare i guasti.</li>
      </ul>
      <p>Se usi Quanteieri come ospite non viene chiesta nessuna email: il calendario resta legato al tuo browser.</p>

      <h2>A cosa servono</h2>
      <p>
        Solo a far funzionare Quanteieri: mostrarti il tuo calendario, le statistiche e i premi su ogni dispositivo
        da cui accedi. Niente pubblicità, niente profilazione, niente strumenti di analisi. I dati non vengono
        venduti né passati ad altri.
      </p>

      <h2>Cookie</h2>
      <p>
        Quanteieri non usa cookie. Nel tuo browser vengono salvati soltanto il codice di accesso e il tema scelto,
        che servono a tenerti dentro e a mostrare subito i tuoi colori.
      </p>

      <h2>Dove stanno e per quanto tempo</h2>
      <p>
        I dati stanno su un server in affitto presso un fornitore di hosting, che li ospita senza usarli. Restano
        finché tieni l'account. I calendari degli ospiti vengono cancellati da soli quando l'accesso scade, cioè
        dopo 90 giorni senza uso. Ogni notte viene fatta una copia di sicurezza, tenuta 14 giorni: un dato
        cancellato sparisce quindi anche dalle copie entro 14 giorni.
      </p>

      <h2>I tuoi diritti</h2>
      <ul>
        <li><strong>Avere una copia</strong>: in Impostazioni, "Scarica i miei dati".</li>
        <li><strong>Correggere</strong>: puoi cambiare email, password e ogni giorno del calendario.</li>
        <li><strong>Cancellare tutto</strong>: vedi <Link to="/elimina-account">come eliminare l'account</Link>.</li>
      </ul>
      <p>
        Per ogni altra richiesta prevista dal regolamento europeo sulla protezione dei dati (GDPR) scrivi
        a <Contact />. Se ritieni che i tuoi dati siano trattati male puoi rivolgerti al Garante per la protezione
        dei dati personali.
      </p>

      <p><Link to="/">Torna a Quanteieri</Link></p>
    </section>
  )
}

/** Come cancellare account e dati: pagina pubblica, la chiede Google Play. */
export function DeleteAccount() {
  return (
    <section className="legal">
      <h1>Eliminare l'account</h1>
      <p>Puoi cancellare il tuo account Quanteieri e tutti i dati collegati in qualsiasi momento.</p>

      <h2>Da solo, in un minuto</h2>
      <ol>
        <li>Accedi a Quanteieri, dal sito o dall'app.</li>
        <li>Apri <strong>Impostazioni</strong>.</li>
        <li>In fondo alla pagina scegli <strong>Elimina l'account</strong> e conferma.</li>
      </ol>

      <h2>Se non riesci ad accedere</h2>
      <p>
        Scrivi a <Contact /> dall'indirizzo email dell'account e chiedi la cancellazione. Viene fatta entro
        30 giorni.
      </p>

      <h2>Cosa viene cancellato</h2>
      <p>
        Tutto: email, password, giorni segnati, note, impostazioni, premi e accessi. La cancellazione è immediata
        e non si può annullare. Le copie di sicurezza del server durano 14 giorni: dopo quel tempo non resta
        niente nemmeno lì.
      </p>
      <p>Se vuoi tenere una copia, prima di cancellare usa "Scarica i miei dati" nelle Impostazioni.</p>

      <p><Link to="/privacy">Privacy</Link> · <Link to="/">Torna a Quanteieri</Link></p>
    </section>
  )
}
