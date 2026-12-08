/**
 * Diagnosi del video, attiva solo con ?debug=1 nell'indirizzo.
 * Mostra in alto a sinistra lo stato del video e registra in console gli
 * eventi utili a capire un blocco (attesa dati, stallo, errori, pause).
 */
const READY = ["0 nessun dato", "1 metadati", "2 frame attuale", "3 dati futuri", "4 abbastanza dati"];
const NETWORK = ["0 vuoto", "1 inattivo", "2 scaricamento", "3 nessuna sorgente"];

const fmt = (s: number) => (Number.isFinite(s) ? s.toFixed(1) + "s" : "—");

export function setupVideoDebug(video: HTMLVideoElement) {
  if (!new URLSearchParams(location.search).has("debug")) return;

  const box = document.createElement("pre");
  box.style.cssText =
    "position:fixed;top:8px;left:8px;z-index:99999;margin:0;padding:8px 10px;max-width:90vw;" +
    "font:11px/1.4 ui-monospace,monospace;color:#0f0;background:rgba(0,0,0,.75);border-radius:6px;" +
    "pointer-events:none;white-space:pre-wrap";
  document.body.append(box);

  // Rileva un blocco: il video dovrebbe andare avanti ma currentTime resta fermo
  let lastTime = -1;
  let frozenFor = 0;

  const bufferedAhead = () => {
    for (let i = 0; i < video.buffered.length; i++) {
      if (video.buffered.start(i) <= video.currentTime && video.currentTime <= video.buffered.end(i))
        return video.buffered.end(i) - video.currentTime;
    }
    return 0;
  };

  setInterval(() => {
    const playing = !video.paused && !video.ended;
    frozenFor = playing && video.currentTime === lastTime ? frozenFor + 0.5 : 0;
    lastTime = video.currentTime;
    if (frozenFor === 2) console.warn(`[video] FERMO a ${fmt(video.currentTime)} pur essendo in play`, snapshot());

    box.textContent = [
      `tempo     ${fmt(video.currentTime)} / ${fmt(video.duration)}`,
      `stato     ${video.ended ? "finito" : video.paused ? "pausa" : "play"}${frozenFor >= 1 ? `  ⚠ FERMO da ${frozenFor}s` : ""}`,
      `ready     ${READY[video.readyState]}`,
      `rete      ${NETWORK[video.networkState]}`,
      `buffer    +${fmt(bufferedAhead())} davanti`,
      `errore    ${video.error ? `${video.error.code} ${video.error.message}` : "nessuno"}`,
      `pagina    ${document.visibilityState}${document.fullscreenElement ? ", schermo pieno" : ""}`,
    ].join("\n");
  }, 500);

  const snapshot = () => ({
    t: video.currentTime,
    readyState: video.readyState,
    networkState: video.networkState,
    bufferedAhead: bufferedAhead(),
    error: video.error?.message,
  });

  for (const event of ["waiting", "stalled", "suspend", "error", "pause", "play", "playing", "seeking", "ended", "emptied", "abort"]) {
    video.addEventListener(event, () => console.info(`[video] ${event} a ${fmt(video.currentTime)}`, snapshot()));
  }
  document.addEventListener("visibilitychange", () => console.info(`[video] pagina ${document.visibilityState}`));
  document.addEventListener("fullscreenchange", () =>
    console.info(`[video] schermo pieno: ${document.fullscreenElement ? "sì" : "no"}`),
  );
}
