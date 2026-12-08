type FullscreenCapable = HTMLElement & { webkitRequestFullscreen?: () => void };

// `lock` non è più nei tipi DOM di TypeScript (supporto parziale tra browser).
type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: "landscape" | "portrait") => Promise<void>;
};

/**
 * Porta l'esperienza a schermo pieno senza usare il player nativo:
 * - la classe `is-immersive` fa occupare al video tutto il viewport (CSS);
 * - dove supportato, la Fullscreen API nasconde anche le barre del browser;
 * - una volta a schermo pieno, blocca l'orientamento in orizzontale.
 *   Su iPhone né Fullscreen (per elementi generici) né il blocco orientamento
 *   esistono: resta solo la parte CSS.
 * Va chiamata dentro un gesto dell'utente (click), altrimenti il browser rifiuta.
 */
export function enterImmersive() {
  const root = document.documentElement as FullscreenCapable;
  root.classList.add("is-immersive");

  try {
    if (root.requestFullscreen) {
      root
        .requestFullscreen({ navigationUI: "hide" })
        .then(lockLandscape)
        .catch(() => {});
    } else {
      root.webkitRequestFullscreen?.();
      void lockLandscape();
    }
  } catch {
    // Schermo intero non disponibile: il layout CSS basta comunque.
  }
}

/** Il blocco funziona solo a schermo pieno (Android); altrove fallisce in silenzio. */
async function lockLandscape() {
  const orientation = screen.orientation as LockableOrientation | undefined;
  try {
    await orientation?.lock?.("landscape");
  } catch {
    // Orientamento non bloccabile su questo dispositivo/browser.
  }
}
