import { LIMITS } from "../config";

/**
 * Tempi dell'animazione (ms). La scritta compare al centro, scivola un poco
 * in alto a destra e poi si dissolve lettera per lettera in una nuvola di fumo.
 */
const TOTAL_MS = 7000;
/** Quando le prime lettere iniziano a diventare fumo. */
const SMOKE_START_MS = 3600;
/** In quanto tempo, dalla prima all'ultima, tutte le lettere iniziano a dissolversi. */
const SMOKE_SPREAD_MS = 1200;
/** Durata della dissolvenza di ogni lettera. */
const SMOKE_DURATION_MS = 2000;

const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Livello trasparente sopra il video in cui compaiono i messaggi "ghost".
 * Le animazioni si fermano quando l'utente mette in pausa, non quando il video finisce.
 */
export function createGhostLayer(video: HTMLVideoElement, container: HTMLElement) {
  const layer = document.createElement("div");
  layer.className = "ghost-layer";
  layer.setAttribute("aria-hidden", "true");
  container.appendChild(layer);

  const syncPaused = () => layer.classList.toggle("paused", video.paused && !video.ended);
  video.addEventListener("play", syncPaused);
  video.addEventListener("pause", syncPaused);
  video.addEventListener("ended", syncPaused);
  syncPaused();

  /** Una lettera che a un certo punto si disperde come fumo, in una direzione a caso. */
  function smokeChar(char: string, delayMs: number) {
    const span = document.createElement("span");
    span.className = "ghost-char";
    span.textContent = char;
    // Il fumo sale e si allarga, con una leggera spinta verso destra
    span.style.setProperty("--dx", `${random(-10, 40).toFixed(1)}px`);
    span.style.setProperty("--dy", `${random(-70, -25).toFixed(1)}px`);
    span.style.setProperty("--rot", `${random(-25, 25).toFixed(1)}deg`);
    span.style.animationDelay = `${delayMs}ms`;
    span.style.animationDuration = `${SMOKE_DURATION_MS}ms`;
    return span;
  }

  /** Fa comparire `text` al centro dello schermo. */
  function spawn(text: string) {
    const node = document.createElement("div");
    node.className = "ghost-message";
    node.style.animationDuration = `${TOTAL_MS}ms`;

    // Parole indivisibili (vanno a capo intere), lettere animate una per una
    const chars = [...text.slice(0, LIMITS.messageLength)];
    const total = Math.max(1, chars.filter((c) => c.trim()).length);
    let index = 0;
    let word: HTMLSpanElement | null = null;

    for (const char of chars) {
      if (!char.trim()) {
        word = null;
        node.append(" ");
        continue;
      }
      if (!word) {
        word = document.createElement("span");
        word.className = "ghost-word";
        node.append(word);
      }
      // Ordine sparso ma tendente da sinistra a destra, come fumo che si sfilaccia
      const progress = index++ / total;
      const delay = SMOKE_START_MS + (progress * 0.6 + Math.random() * 0.4) * SMOKE_SPREAD_MS;
      word.append(smokeChar(char, delay));
    }

    node.addEventListener("animationend", (e) => {
      if (e.target === node) node.remove();
    });
    layer.appendChild(node);
  }

  return { spawn };
}
