/** Click sul video = play/pausa, con le classi che mostrano l'icona corretta. */
export function setupPlayback(video: HTMLVideoElement, container: HTMLElement) {
  const setPlaying = (playing: boolean) => {
    container.classList.toggle("playing", playing);
    container.classList.toggle("paused", !playing);
  };

  const play = async () => {
    setPlaying(true);
    try {
      await video.play();
    } catch (error) {
      console.error("Riproduzione non riuscita:", error);
    }
  };

  const pause = () => {
    video.pause();
    setPlaying(false);
  };

  // A fine video niente icona play/pausa al passaggio del mouse
  video.addEventListener("ended", () => container.classList.remove("playing", "paused"));

  video.addEventListener("click", () => {
    // A fine video resta l'ultimo fotogramma: un clic non deve farlo ripartire da capo
    if (video.ended) return;
    if (video.paused) void play();
    else pause();
  });

  return { play, pause };
}

/** Rende visibile `element` quando il video raggiunge `showAtMs` (e lo lascia visibile). */
export function revealAt(video: HTMLVideoElement, element: HTMLElement, showAtMs: number) {
  const update = () => {
    if (video.currentTime * 1000 >= showAtMs) element.classList.add("visible");
  };
  for (const event of ["timeupdate", "seeked", "loadedmetadata"] as const) {
    video.addEventListener(event, update);
  }
}

/** Porta il video a `seconds` (anche se i metadati non sono ancora arrivati). */
export function seekTo(video: HTMLVideoElement, seconds: number) {
  if (seconds <= 0) return;
  const apply = () => {
    const max = Number.isFinite(video.duration) ? Math.max(0, video.duration - 0.5) : seconds;
    video.currentTime = Math.min(seconds, max);
  };
  if (video.readyState >= HTMLMediaElement.HAVE_METADATA) apply();
  else video.addEventListener("loadedmetadata", apply, { once: true });
}

/** Chiama `callback` una sola volta, quando il video raggiunge `atMs`. */
export function onceAt(video: HTMLVideoElement, atMs: number, callback: () => void) {
  const events = ["timeupdate", "seeked", "loadedmetadata"] as const;
  const check = () => {
    if (video.currentTime * 1000 < atMs) return;
    for (const event of events) video.removeEventListener(event, check);
    callback();
  };
  for (const event of events) video.addEventListener(event, check);
}

/**
 * Mostra l'avviso "inserisci il video" solo se il file non si carica davvero.
 * (Su iPhone i metadati arrivano solo dopo il play: aspettarli lascerebbe
 * l'avviso visibile anche quando il video funziona.)
 */
export function showOnVideoError(video: HTMLVideoElement, element: HTMLElement | null) {
  if (!element) return;
  element.hidden = !video.error;
  video.addEventListener("error", () => (element.hidden = false));
  video.addEventListener("loadedmetadata", () => element.remove(), { once: true });
}
