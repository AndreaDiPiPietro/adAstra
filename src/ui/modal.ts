import { DEFAULT_STROKE_COLOR } from "../config";
import { createDrawingPad, type DrawingPad } from "../drawing/pad";
import { saveContribution } from "../storage";
import type { ContributionKind } from "../types";
import { requireElement } from "../utils/dom";
import { modalTemplate } from "./templates";

type ModalOptions = {
  root: HTMLElement;
  eventId: string;
  /** Chiamata dopo un invio riuscito, con il testo scritto (vuoto per i disegni). */
  onSubmitted: (message: string) => void;
};

/** Collega canvas, selettori colore e "Cancella" del pannello di disegno. */
function setupDrawing(root: HTMLElement): DrawingPad {
  const pad = createDrawingPad(
    requireElement<HTMLCanvasElement>("#drawing", root),
    DEFAULT_STROKE_COLOR,
  );

  const colorChips = [...root.querySelectorAll<HTMLButtonElement>("[data-color]")];
  for (const chip of colorChips) {
    chip.addEventListener("click", () => {
      pad.setColor(chip.dataset.color!);
      for (const other of colorChips) other.classList.toggle("selected", other === chip);
    });
  }

  requireElement("#erase", root).addEventListener("click", () => pad.clear());
  return pad;
}

/** Gestisce un solo pannello di interazione (disegno o messaggio) alla volta. */
export function createModal({ root, eventId, onSubmitted }: ModalOptions) {
  let submitting = false;
  let closeCurrent: (() => void) | undefined;

  function open(kind: ContributionKind) {
    if (root.childElementCount || submitting) return;

    root.innerHTML = modalTemplate(kind);
    const panel = requireElement(".interaction-panel", root);
    const save = requireElement<HTMLButtonElement>("#modal-save", root);
    const status = requireElement("#modal-status", root);
    const pad = kind === "drawing" ? setupDrawing(root) : null;

    const close = () => {
      if (submitting || panel.classList.contains("closing")) return;
      panel.classList.add("closing");
      panel.addEventListener(
        "animationend",
        () => {
          pad?.destroy();
          closeCurrent = undefined;
          root.replaceChildren();
        },
        { once: true },
      );
    };
    closeCurrent = close;

    requireElement("#modal-close", root).addEventListener("click", close);
    requireElement("#modal-cancel", root).addEventListener("click", close);

    // Invio da tastiera: basta premere Invio dopo aver scritto
    root.querySelector<HTMLInputElement>("#message")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        save.click();
      }
    });

    save.addEventListener("click", async () => {
      const message = pad ? "" : requireElement<HTMLInputElement>("#message", root).value.trim();

      if (pad?.isEmpty()) {
        status.textContent = "Disegna qualcosa prima di inviare.";
        return;
      }
      if (!pad && !message) {
        status.textContent = "Scrivi un messaggio prima di inviare.";
        return;
      }

      submitting = true;
      save.disabled = true;
      status.textContent = "Salvataggio...";

      try {
        await saveContribution(eventId, pad?.getStrokes() ?? [], message);
        submitting = false;
        close();
        onSubmitted(message);
      } catch (error) {
        submitting = false;
        save.disabled = false;
        status.textContent =
          "Invio non riuscito: " + (error instanceof Error ? error.message : "riprova");
      }
    });
  }

  return {
    open,
    close: () => closeCurrent?.(),
  };
}
