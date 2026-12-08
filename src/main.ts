import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/space-mono/400.css";
import "./styles/main.scss";
import { EVENT_ID, START_AT_SECONDS, TIMELINE, VIDEO_PATH } from "./config";
import { configured } from "./storage";
import { createGhostLayer } from "./ui/ghost";
import { enterImmersive } from "./ui/immersive";
import { showIntro } from "./ui/intro";
import { createModal } from "./ui/modal";
import { appTemplate } from "./ui/templates";
import { setupVideoDebug } from "./ui/videoDebug";
import { onceAt, revealAt, seekTo, setupPlayback, showOnVideoError } from "./ui/videoPlayer";
import { requireElement } from "./utils/dom";

const app = requireElement<HTMLDivElement>("#app");
app.innerHTML = appTemplate(VIDEO_PATH);

const video = requireElement<HTMLVideoElement>("#film");
const videoContainer = requireElement("#video-container");

// Video
const player = setupPlayback(video, videoContainer);
const ghosts = createGhostLayer(video, videoContainer);
revealAt(video, requireElement(".action-buttons"), TIMELINE.messageShowAt);
showOnVideoError(video, document.querySelector<HTMLElement>("#video-warning"));
setupVideoDebug(video); // solo con ?debug=1
seekTo(video, START_AT_SECONDS); // solo con ?t=221 o ?t=3:41, per le prove

// Schermata iniziale: "entra nel sogno" porta a schermo pieno,
// poi le slide di presentazione; il "Continua" dell'ultima fa partire il video
showIntro(app, {
  onEnter: enterImmersive,
  onStart: () => void player.play(),
});

// Pannelli disegno / messaggio
const modal = createModal({
  root: requireElement("#modal-root"),
  eventId: EVENT_ID,
  // Il pannello si chiude e il messaggio appena scritto sale sul video come "ghost"
  onSubmitted: (message) => {
    if (message) ghosts.spawn(message);
  },
});

// Disegno nascosto: decommenta insieme al pulsante in ui/templates.ts
// requireElement("#draw-btn").addEventListener("click", () => modal.open("drawing"));
// Il pannello del messaggio si apre da solo, senza pulsante
onceAt(video, TIMELINE.messageShowAt, () => modal.open("message"));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") modal.close();
});

console.info(configured ? "Firebase attivo" : "Firebase non configurato: modalità demo locale");
