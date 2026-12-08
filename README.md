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

## 4. Attiva Firebase (passo successivo)

1. Crea progetto da https://console.firebase.google.com/ e registra una Web App.
2. Attiva Authentication -> Sign-in method -> Anonymous.
3. Crea un database Cloud Firestore.
4. Copia `.env.example` come `.env.local` e completa i quattro valori della config Web App.
5. In Firestore -> Rules inserisci il contenuto di `firestore.rules` e pubblica le regole.
6. Riavvia `npm run dev`. Il tasto Invia salverà in `events/demo/submissions`.

Le regole impediscono letture pubbliche; una dashboard sicura richiederà regole amministrative aggiuntive. Per un evento reale servono anche protezione antiabuso e controllo degli eventi attivi. Non lasciare Firestore in test mode.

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
