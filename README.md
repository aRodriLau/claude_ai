# Notifiche aste giudiziarie - Torino (case e auto)

Bot che controlla periodicamente le nuove aste giudiziarie (immobili e veicoli) nella
zona di Torino sul **Portale delle Vendite Pubbliche** del Ministero della Giustizia
(fonte ufficiale e gratuita), assegna un punteggio di "convenienza" in base a prezzo,
sconto sulla stima, posizione e stato del bene, e ti avvisa su **Telegram** (e/o email)
solo quando trova qualcosa che vale la pena guardare.

Gira gratis su **GitHub Actions**, ogni 3 ore, senza bisogno di un server tuo.

## 1. Come funziona la "convenienza"

Ogni annuncio riceve un punteggio 0-100 (`aste_notifier/scoring.py`) basato su:

- **sconto** tra prezzo base d'asta e valore di stima/perizia (piu' sconto = piu' punti)
- **ribasso rispetto a un'asta andata deserta**: se lo stesso annuncio ricompare con un
  prezzo piu' basso rispetto alla volta precedente, e' uno dei momenti migliori per
  offrire, e viene segnalato con priorita'
- **posizione**: bonus se l'indirizzo contiene una delle tue `zone_preferite`
- **stato del bene**: bonus/penalita' in base a parole chiave (`parole_chiave_positive`
  / `parole_chiave_negative`) che trovi e personalizzi in `config.yaml`
- **esclusioni**: prezzo oltre il tuo tetto massimo, o parole come "quota indivisa"
  vengono scartate a priori

Ricevi una notifica solo se il punteggio supera `punteggio_minimo_notifica` (default 60)
e solo per annunci nuovi o con prezzo ribassato (niente spam per gli stessi annunci gia'
visti).

## 2. Setup in 10 minuti

### 2.1 Crea il bot Telegram (il modo piu' semplice per le notifiche)

1. Su Telegram cerca **@BotFather**, manda `/newbot` e segui le istruzioni: ottieni un
   `TELEGRAM_BOT_TOKEN`.
2. Scrivi un messaggio qualsiasi al tuo nuovo bot (deve iniziare lui la chat con te).
3. Apri `https://api.telegram.org/bot<IL_TUO_TOKEN>/getUpdates` nel browser e leggi il
   campo `chat.id`: e' il tuo `TELEGRAM_CHAT_ID`.

### 2.2 Configura le ricerche per Torino

`config.yaml` e' gia' pronto con due ricerche di esempio (immobili e veicoli entro
30km da Torino). Per essere sicuro che i filtri siano quelli giusti:

1. Vai su https://venditepubbliche.giustizia.it/pvp/it/risultati_ricerca.page
2. Imposta localita "Torino", il raggio che preferisci, tipo bene "Immobili" (poi
   ripeti la ricerca con "Beni Mobili Registrati" per auto/moto), e ordina per data di
   inserimento decrescente.
3. Copia l'URL risultante dalla barra degli indirizzi e incollalo in `config.yaml`
   sotto `ricerche: - url:`.

Personalizza anche `filtri`, `zone_preferite`, `parole_chiave_positive/negative` e
`punteggio_minimo_notifica` secondo i tuoi gusti.

### 2.3 (Opzionale) Configura WhatsApp - WhatsApp Cloud API (Meta)

A differenza di Telegram, WhatsApp non ha un "BotFather": per mandare messaggi in
automatico (il bot scrive per primo, senza che tu gli abbia scritto prima) serve
l'API ufficiale di Meta e un **message template approvato**. Passaggi:

1. Vai su https://developers.facebook.com/ e crea un'app di tipo "Business".
2. Nell'app, aggiungi il prodotto **WhatsApp**. Nella pagina "API Setup" trovi gia'
   un numero di test gratuito: annota il **Phone number ID**.
3. Sempre in "API Setup", aggiungi il tuo numero di cellulare come "recipient" di
   test (riceverai un codice via WhatsApp da confermare) - necessario finche' non
   verifichi il tuo Business.
4. Genera un **access token permanente** (quello temporaneo scade in 24h e il bot
   smetterebbe di funzionare): Business Settings -> Users -> System Users -> crea un
   system user -> "Generate token" con permesso `whatsapp_business_messaging`, senza
   scadenza, associato alla tua app.
5. Crea un **message template**: WhatsApp Manager -> Message Templates -> New
   template. Categoria **Marketing** (Meta classifica cosi' un avviso su
   un'opportunita' trovata, "Utility"/Servicio viene rifiutato), nome `aste_notifica`,
   lingua Italiano, corpo con 5 variabili nominate (le variabili non possono essere la
   prima ne' l'ultima parola del testo):
   ```
   Nuovo annuncio conveniente a Torino: {{titolo}}. Punteggio di convenienza: {{punteggio}}/100. Prezzo base: {{prezzo}} euro. Motivo principale: {{motivo}}. Link annuncio: {{link}} - buona visione.
   ```
   Compila un esempio per ciascuna variabile (titolo, punteggio, prezzo, motivo, link)
   e invialo per l'approvazione (di solito richiede pochi minuti/ore).
6. Aggiungi i secrets `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
   `WHATSAPP_TO` (il tuo numero in formato internazionale senza `+`, es. `393331234567`)
   e in `config.yaml` metti `notifiche.whatsapp.enabled: true`.

### 2.4 Aggiungi i secrets su GitHub

Nel repository: **Settings -> Secrets and variables -> Actions -> New repository
secret**, aggiungi almeno:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`

(opzionali: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`,
`SMTP_TO` per l'email; `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
`WHATSAPP_TO` per WhatsApp come descritto sopra - ricordati di abilitare il canale
corrispondente in `config.yaml`)

### 2.5 Attiva il workflow

Il workflow `.github/workflows/aste-notifiche.yml` gira automaticamente ogni 3 ore.
Puoi anche lanciarlo subito a mano da **Actions -> Controllo aste giudiziarie Torino
-> Run workflow**.

## 3. Nota importante sul parser (leggi prima di fidarti al 100%)

Questo progetto e' stato scritto in un ambiente senza accesso alla rete pubblica,
quindi il codice che legge le pagine del Portale Vendite Pubbliche
(`aste_notifier/sources/pvp.py`) **non ha potuto essere testato contro l'HTML reale
del sito** - solo contro una pagina di esempio scritta a mano. Usa una strategia
generica (cerca i link "di dettaglio annuncio" e i prezzi vicini) pensata per essere
resistente ai piccoli cambiamenti di grafica, ma potrebbe non funzionare al primo colpo.

**La prima volta che lo esegui** (via `workflow_dispatch` o in locale), controlla i log:
se dice "0 annunci analizzati" ma sul sito vedi risultati, esegui:

```bash
pip install -r requirements.txt
python -m scripts.dump_html "URL_DELLA_TUA_RICERCA" pagina.html
```

e guarda `pagina.html` per capire come sono strutturati gli annunci, poi aggiusta
`_CARD_LINK_PATTERN` e `_card_da_link` in `aste_notifier/sources/pvp.py` di
conseguenza (o incollami quell'HTML in una nuova richiesta e sistemo il parser).

## 4. Consiglio extra: iscriviti anche alla newsletter ufficiale del Portale

Il Portale Vendite Pubbliche offre gia' un servizio di newsletter che manda via email
i nuovi annunci corrispondenti a dei filtri (tribunale, comune, categoria). E' un buon
complemento "a costo zero" a questo bot: iscriviti da
https://venditepubbliche.giustizia.it/ (sezione newsletter) per non perdere nulla
anche se il bot dovesse avere un giorno storto.

## 5. Sviluppo locale

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # e compila i valori
export $(grep -v '^#' .env | xargs)   # oppure usa direnv/dotenv
python -m aste_notifier.main
python -m pytest tests/ -q
```

## 6. Struttura del progetto

```
aste_notifier/
  models.py       # Listing, ScoreResult
  config.py       # caricamento config.yaml + segreti da env
  scoring.py       # logica di "convenienza"
  storage.py       # stato annunci gia' visti (data/state.json)
  sources/pvp.py    # scraping Portale Vendite Pubbliche
  notifiers/        # Telegram, email
  main.py           # orchestratore
scripts/dump_html.py # utility per calibrare il parser
.github/workflows/    # esecuzione schedulata gratuita
```
