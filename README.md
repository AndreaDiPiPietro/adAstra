# Prototipo web interattivo (iPhone + desktop)

## 1. Avvio su Windows

Richiede Node.js 20.19+ o 22.12+. Estrai lo ZIP, apri PowerShell nella cartella e lancia:

```powershell
npm install
npm run dev
```

Apri l'indirizzo mostrato nel terminale (normalmente http://localhost:5173).

## 2. Aggiungi il video

Copia il tuo video MP4 in `public/videos/intro.mp4` (nome identico). Consigliato H.264 e AAC per Safari iPhone. È disponibile un pulsante 'Vai al disegno (test)' per provare l'esperienza anche senza video.

Il video termina -> disegno touch -> messaggio -> invio -> grazie.

## 3. Modalità demo senza Firebase

Senza configurazione Firebase il contributo viene salvato **solo** nel localStorage del browser corrente (`experience-last-demo`). Non viene spedito ad alcun server e non è una raccolta centralizzata.

## 4. Configura Firebase sul tuo progetto

Il repository è collegato di default al progetto `voli-camaleontici` (vedi `.firebaserc`). Per usare l'app con un tuo account Firebase segui questi passaggi.

### 4.1 Console Firebase

1. Da https://console.firebase.google.com/ crea un nuovo progetto e registra una **Web App** (Impostazioni progetto -> Le tue app -> icona `</>`).
2. **Authentication -> Sign-in method**: attiva **Anonimo** (usato dal sito per inviare i contributi) ed **Email/Password** (usato dalla dashboard).
3. **Firestore Database**: crea il database in modalità produzione (non lasciarlo in test mode).
4. **AI Logic**: abilita **Gemini Developer API** (serve ai pulsanti "Genera Prosa" / "Genera Poesia" della dashboard; funziona anche sul piano gratuito Spark).
5. **Utente admin della dashboard**:
   - in Authentication -> Users -> Aggiungi utente crea un utente email/password e copiane l'**UID**;
   - in Firestore crea la collezione `admins` e al suo interno un documento con **ID = quell'UID** (i campi non contano, va bene anche un documento vuoto o con un campo qualsiasi).

   Solo gli utenti con un documento in `admins/{uid}` possono leggere, modificare e cancellare i contributi (vedi `firestore.rules`).

### 4.2 Codice

1. Copia `.env.example` come `.env.local` e completa i valori `VITE_FIREBASE_*` con la config della Web App (Impostazioni progetto -> Le tue app -> Config).
2. Installa la CLI di Firebase, accedi e collega la cartella al tuo progetto (sostituisce `voli-camaleontici` in `.firebaserc`):

   ```powershell
   npm install -g firebase-tools
   firebase login
   firebase use --add
   ```

3. Prova in locale con `npm run dev`: il tasto Invia salverà in `events/demo/submissions`.
4. Pubblica sito (Firebase Hosting) e regole Firestore:

   ```powershell
   npm run build
   firebase deploy
   ```

   Per pubblicare solo le regole: `firebase deploy --only firestore:rules`.

La dashboard è disponibile su `/dashboard` (accesso con l'utente admin creato al punto 4.1.5).

I contributi raccolti su un altro progetto Firebase non vengono copiati: l'export nativo di Firestore richiede il piano Blaze, in alternativa serve uno script che li legga dal vecchio progetto e li scriva nel nuovo.

Per un evento reale servono anche protezione antiabuso e controllo degli eventi attivi.

## 5. Build

```powershell
npm run build
```

La cartella `dist/` contiene il sito da distribuire. Non copiare `.env.local` in repository pubblici, anche se le chiavi della config web Firebase non sono di per sé segreti: la sicurezza dipende dalle regole Firestore.

## Note

- Per test su un iPhone reale utilizza HTTPS tramite hosting pubblico; la versione locale serve soprattutto al test desktop.
- Il disegno è salvato come tratti normalizzati, non PNG.
- Il prototipo limita il numero di punti e la lunghezza dei messaggi.


## 6. Privacy dei contributi

I contributi vengono solo **scritti** su Firestore: `firestore.rules` non consente alcuna lettura dal sito, quindi nessun partecipante può vedere i messaggi degli altri. Puoi consultarli dalla console Firebase. Le regole vanno pubblicate manualmente (console Firebase oppure `firebase deploy --only firestore:rules`).

## 7. Struttura del codice

```
src/
├── main.ts                 # punto d'ingresso: monta la pagina e collega i moduli
├── config.ts               # variabili .env, ID evento, limiti, colori del pennello
├── types.ts                # tipi condivisi (Point, Stroke, Contribution)
├── vite-env.d.ts           # tipizzazione delle variabili VITE_*
├── storage/                # salvataggio dei contributi
│   ├── index.ts            #   API pubblica: sceglie Firebase o modalità locale
│   ├── firebase.ts         #   Firestore + autenticazione anonima
│   └── local.ts            #   modalità demo su localStorage
├── drawing/
│   ├── pad.ts              # canvas di disegno touch/mouse
│   └── render.ts           # rendering dei tratti
├── ui/
│   ├── templates.ts        # markup HTML della pagina e dei pannelli
│   ├── videoPlayer.ts      # play/pausa e comparsa dei pulsanti
│   └── modal.ts            # pannelli "disegno" e "messaggio" e invio
├── utils/                  # helper DOM
└── styles/                 # SCSS (compilato da Vite tramite il pacchetto `sass`)
    ├── main.scss           # importa tutti i parziali, in ordine
    ├── abstracts/          # variabili e mixin (non producono CSS)
    ├── base/               # :root, reset
    ├── layout/             # pagina e colonna centrale
    └── components/         # un file per ogni componente
```

Per cambiare colori, raggi o z-index modifica `src/styles/abstracts/_variables.scss`; per tempi e limiti `src/config.ts` o il file `.env`.

`VITE_buttonsShowAt` (millisecondi del video) indica quando compaiono i pulsanti disegno/messaggio; il valore predefinito è 221000.
