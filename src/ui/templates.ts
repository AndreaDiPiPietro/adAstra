import { BRUSH, INTRO, LIMITS } from "../config";
import type { ContributionKind } from "../types";

const CLOUD_PATH =
  "M52 49 C52 34, 62 20, 76 19 C89 17, 99 24, 103 31 C114 27, 122 35, 121 43 C134 43, 141 55, 138 68 C136 82, 123 87, 111 83 C99 95, 77 94, 64 88 C47 97, 30 89, 29 74 C27 60, 36 48, 52 49 Z";

const cloudButton = (id: string, icon: string, label: string) => `
  <button id="${id}" class="cloud-button" type="button" aria-label="${label}">
    <span class="cloud-glass"></span>
    <svg class="cloud-outline" viewBox="25 16 117 80" aria-hidden="true">
      <path d="${CLOUD_PATH}"/>
    </svg>
    <span class="cloud-label">${icon}</span>
  </button>`;

export const appTemplate = (videoPath: string) => `
<main class="stage">
  <section class="panel">
    <p>Ascolta, osserva e lascia la tua traccia.</p>

    <div id="video-container" class="video-container">
      <video id="film" src="${videoPath}" playsinline preload="metadata"></video>
      <span class="play-button">▶</span>
      <span class="pause-button">⏸</span>

      <div class="action-buttons">
        ${/* Disegno nascosto: decommenta per riattivarlo (e il listener in main.ts)
        cloudButton("draw-btn", "✏", "Lascia un disegno") */ ""}
        ${/* Messaggio: ora il pannello si apre da solo a TIMELINE.messageShowAt (main.ts).
        cloudButton("message-btn", "✉", "Lascia un messaggio") */ ""}
      </div>

      <div id="modal-root" class="interaction-root"></div>
    </div>

    <p id="video-warning" class="small">Inserisci il tuo video in <code>public/videos/intro.mp4</code></p>  </section>
</main>`;

export const introTemplate = () => `
<section class="intro" aria-labelledby="intro-title"${
  INTRO.backgroundImage ? ` style="--intro-image: url('${INTRO.backgroundImage}')"` : ""
}>
  <div class="intro-content">
    <h1 id="intro-title" class="intro-title">
      ${INTRO.titleLines.map((line) => `<span>${line}</span>`).join("")}
    </h1>
    <p class="intro-subtitle">${INTRO.subtitle}</p>
    <p class="intro-author">${INTRO.author}</p>
    <button id="intro-enter" class="intro-cta" type="button">${INTRO.cta}</button>
    <p class="intro-hint">${INTRO.hint}</p>
  </div>
  <p class="intro-rotate">
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <rect x="7" y="3" width="10" height="18" rx="2" />
      <path d="M3 9a9 9 0 0 1 3-5M21 15a9 9 0 0 1-3 5" />
    </svg>
    ${INTRO.rotateHint}
  </p>
</section>`;

/** Una delle slide di testo che seguono la schermata iniziale. */
export const introSlideTemplate = (index: number) => {
  const { title, paragraphs } = INTRO.slides[index];
  const isLast = index === INTRO.slides.length - 1;
  return `
  <div class="intro-slide" role="group" aria-labelledby="intro-slide-title">
    <h2 id="intro-slide-title" class="intro-slide-title">${title}</h2>
    ${paragraphs.map((paragraph) => `<p class="intro-slide-text">${paragraph}</p>`).join("")}
    <button class="intro-cta intro-continue" type="button">${isLast ? INTRO.startLabel : INTRO.continueLabel}</button>
  </div>`;
};

const drawingBody = () => `
  <div class="canvas-wrap">
    <canvas id="drawing" aria-label="Area di disegno"></canvas>
  </div>
  <div class="toolbar">
    ${BRUSH.colors
      .map(
        ({ id, value }, i) =>
          `<button type="button" id="${id}" class="chip${i === 0 ? " selected" : ""}" data-color="${value}">●</button>`,
      )
      .join("")}
    <button type="button" id="erase" class="chip">Cancella</button>
  </div>`;

const MESSAGE_PROMPT = "Lascia un pensiero";

const messageBody = () => `
  <input
    id="message"
    type="text"
    maxlength="${LIMITS.messageLength}"
    placeholder="${MESSAGE_PROMPT}"
    aria-label="${MESSAGE_PROMPT}"
    autocomplete="off"
  />`;

export const modalTemplate = (kind: ContributionKind) => {
  const drawing = kind === "drawing";
  // Il pannello del messaggio non ha titolo: "Lascia un pensiero" è il placeholder del campo
  return `
  <section
    class="interaction-panel ${drawing ? "drawing-panel" : "message-panel"}"
    role="dialog"
    ${drawing ? `aria-labelledby="interaction-title"` : `aria-label="${MESSAGE_PROMPT}"`}
  >
    <div class="interaction-heading">
      ${drawing ? `<span id="interaction-title">Lascia un segno</span>` : ""}
      <button id="modal-close" class="interaction-close" type="button" aria-label="Chiudi">×</button>
    </div>

    ${drawing ? drawingBody() : messageBody()}

    <p id="modal-status" class="interaction-status" role="status" aria-live="polite"></p>

    <div class="interaction-actions">
      <button id="modal-cancel" class="chip" type="button">Annulla</button>
      <button id="modal-save" class="primary" type="button">Invia</button>
    </div>
  </section>`;
};
