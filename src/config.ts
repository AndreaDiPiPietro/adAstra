/**
 * Configurazione centralizzata: variabili d'ambiente, parametri dell'evento
 * e limiti applicativi. Tutti i tempi sono millisecondi della TIMELINE DEL VIDEO.
 */

const parseTime = (raw: string | undefined, fallback: number): number => {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
};

function readEventId(): string {
  const id = new URLSearchParams(location.search).get("event") ?? "demo";
  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(id)) throw new Error("ID evento non valido");
  return id;
}

export const EVENT_ID = readEventId();

/**
 * Punto di partenza del video da indirizzo, utile per le prove: ?t=221 (secondi)
 * oppure ?t=3:41 (minuti:secondi). Senza parametro, o se non valido, parte da 0.
 */
function readStartSeconds(): number {
  const raw = new URLSearchParams(location.search).get("t")?.trim().replace(/s$/i, "");
  if (!raw) return 0;
  const parts = raw.split(":").map(Number);
  if (parts.length > 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  return parts.reduce((total, n) => total * 60 + n, 0);
}

export const START_AT_SECONDS = readStartSeconds();
export const VIDEO_PATH = "/videos/intro.mp4";

export const TIMELINE = {
  /** Momento in cui si apre da solo il pannello del messaggio (e appaiono i pulsanti rimasti). */
  messageShowAt: parseTime(import.meta.env.VITE_buttonsShowAt, 221000),
} as const;

export const LIMITS = {
  messageLength: 300,
  drawingPoints: 2000,
  /** Lunghezza massima del JSON del disegno. */
  drawingChars: 200_000,
} as const;

export const BRUSH = {
  width: 4,
  colors: [
    { id: "white", value: "#f6edff" },
    { id: "pink", value: "#ffc1e0" },
  ],
} as const;

export const DEFAULT_STROKE_COLOR = BRUSH.colors[0].value;

/** Testi e immagine della schermata iniziale (t0). */
export const INTRO = {
  titleLines: ["Voli", "Camaleontici"],
  /** Sottotitolo sotto il titolo. */
  subtitle: "Un sogno da attraversare ad occhi aperti",
  author: "di Giulia Jasmine Sauro",
  cta: "Prosegui",
  hint: "con l'audio acceso, meglio in cuffia",
  /** Avviso in basso a destra, visibile solo sui telefoni in verticale. */
  rotateHint: "ruota il telefono",
  /** Immagine opzionale sfumata sulla destra (es. "/images/intro.jpg" in public/). */
  backgroundImage: "",
  /** Pulsante tra una slide e l'altra. */
  continueLabel: "Prosegui",
  /** Pulsante dell'ultima slide, che fa partire il video. */
  startLabel: "Avvia il video",
  /** Slide mostrate dopo la schermata iniziale, prima del video: titolo e paragrafi. */
  slides: [
    {
      title: "L’esperienza",
      paragraphs: [
        "Un’esperienza digitale immersiva che, attraverso i cinque sensi, invita a risvegliare la creatività e l’immaginazione. Tra nuvole di fumo, piume, luci cangianti e suoni onirici, ogni sensazione può far affiorare dal tuo inconscio emozioni, immagini, tuoi ricordi.",
      ],
    },
    {
      title: "Il tuo palcoscenico da sogno",
      paragraphs: [
        "Giulia Jasmine Sauro ti accompagna in un viaggio tra reale e virtuale, tra etica ed estetica. Non ci sono corpi in scena, solo anime. Lo spazio intorno a te diventa il tuo sogno ad occhi aperti, il tuo palcoscenico.",
        "Il protagonista sei tu. Lasciati attraversare dal sogno… ad occhi aperti.",
      ],
    },
    {
      title: "Prima di iniziare",
      paragraphs: [
        "Spegni le luci e tieni accanto a te qualcosa da mangiare. Attendi che sia la voce narrante a indicarti quando assaporarlo.",
      ],
    },
  ],
} as const;
