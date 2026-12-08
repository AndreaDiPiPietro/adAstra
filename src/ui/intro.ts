import { INTRO } from "../config";
import { requireElement } from "../utils/dom";
import { introSlideTemplate, introTemplate } from "./templates";

type IntroHandlers = {
  /** Click su "entra nel sogno": qui si va a schermo pieno. */
  onEnter: () => void;
  /** "Continua" dell'ultima slide: qui parte il video (dentro il gesto dell'utente, per l'audio). */
  onStart: () => void;
};

/** Aggiunge la classe di uscita e attende la fine della sua animazione. */
function fadeOut(element: HTMLElement) {
  return new Promise<void>((resolve) => {
    element.classList.add("fading-out");
    element.addEventListener("animationend", function done(e) {
      // Ignora le animazioni dei figli che risalgono fin qui
      if (e.target !== element) return;
      element.removeEventListener("animationend", done);
      resolve();
    });
  });
}

/**
 * Schermata iniziale sopra l'esperienza, seguita dalle slide di INTRO.slides.
 * "entra nel sogno" chiama `onEnter`; il "Continua" dell'ultima slide chiama
 * `onStart` e dissolve la schermata.
 */
export function showIntro(root: HTMLElement, { onEnter, onStart }: IntroHandlers) {
  root.insertAdjacentHTML("beforeend", introTemplate());
  const intro = requireElement(".intro", root);
  const cta = requireElement<HTMLButtonElement>("#intro-enter", intro);

  // Il resto della pagina non è raggiungibile finché la schermata è aperta
  const stage = root.querySelector<HTMLElement>(".stage");
  if (stage) stage.inert = true;
  cta.focus({ preventScroll: true });

  function finish() {
    if (stage) stage.inert = false;
    onStart();
    intro.classList.add("leaving");
    intro.addEventListener("animationend", function remove(e) {
      if (e.target !== intro) return;
      intro.removeEventListener("animationend", remove);
      intro.remove();
    });
  }

  async function showSlide(index: number, previous: HTMLElement) {
    await fadeOut(previous);
    previous.remove();
    intro.insertAdjacentHTML("afterbegin", introSlideTemplate(index));
    intro.scrollTop = 0;

    const slide = requireElement(".intro-slide", intro);
    const next = requireElement<HTMLButtonElement>(".intro-continue", slide);
    next.focus({ preventScroll: true });
    next.addEventListener(
      "click",
      () => {
        if (index + 1 < INTRO.slides.length) void showSlide(index + 1, slide);
        else finish();
      },
      { once: true },
    );
  }

  cta.addEventListener(
    "click",
    () => {
      onEnter();
      if (INTRO.slides.length) void showSlide(0, requireElement(".intro-content", intro));
      else finish();
    },
    { once: true },
  );
}
