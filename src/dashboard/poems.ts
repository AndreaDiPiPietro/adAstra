import { requireElement } from "../utils/dom";
import { deletePoem, listPoems, type Poem } from "./api";
import { confirmDialog } from "./confirm";
import { showResult } from "./result";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "short", timeStyle: "medium" });

const KIND_LABEL = { poesia: "Poesia", prosa: "Prosa" } as const;

export const eventLabel = (eventId: string) => eventId || "Tutti gli eventi";

/** Prima riga del testo, accorciata per l'anteprima nella lista. */
function preview(text: string) {
  const firstLine = text.split("\n").find((l) => l.trim()) ?? "";
  return firstLine.length > 90 ? firstLine.slice(0, 90).trimEnd() + "…" : firstLine;
}

/**
 * Sezione "Storico poesie e prose": lista dei testi salvati, ognuno apribile
 * per intero con "Vedi". Il filtro per evento è la dropdown unica in alto:
 * `getEvent()` ne restituisce il valore ("" = tutti gli eventi).
 */
export function setupPoemHistory(section: HTMLElement, getEvent: () => string | null) {
  section.innerHTML = `
    <div class="section-header">
      <h2>Storico poesie e prose</h2>
    </div>
    <p id="poem-status" class="status" role="status" aria-live="polite"></p>
    <ul class="poem-list"></ul>`;

  const status = requireElement("#poem-status", section);
  const list = requireElement(".poem-list", section);
  let poems: Poem[] = [];
  let loaded = false;

  function render() {
    const eventId = getEvent();
    // Aspetta sia i testi sia la dropdown, per non mostrare per un attimo tutto lo storico
    if (!loaded || eventId === null) return;
    const items = eventId ? poems.filter((p) => p.eventId === eventId) : poems;
    status.classList.remove("error");
    status.textContent = items.length
      ? ""
      : eventId
        ? `Nessun testo salvato per l'evento ${eventId}.`
        : "Nessun testo salvato.";

    list.replaceChildren(
      ...items.map((poem) => {
        const li = document.createElement("li");
        li.className = "poem-item";

        const info = document.createElement("div");
        info.className = "poem-info";
        const meta = document.createElement("span");
        meta.className = "muted poem-meta";
        const tag = document.createElement("span");
        tag.className = `kind-tag kind-${poem.kind}`;
        tag.textContent = KIND_LABEL[poem.kind];
        meta.append(tag, ` ${poem.createdAt ? dateFormat.format(poem.createdAt) : "—"} · ${eventLabel(poem.eventId)} · ${poem.sourceCount} messaggi`);
        const text = document.createElement("span");
        text.className = "poem-preview";
        text.textContent = preview(poem.text);
        info.append(meta, text);

        const view = document.createElement("button");
        view.type = "button";
        view.className = "btn";
        view.textContent = "Vedi";
        view.addEventListener("click", () =>
          showResult(
            KIND_LABEL[poem.kind],
            `${poem.createdAt ? dateFormat.format(poem.createdAt) : "—"} · ${eventLabel(poem.eventId)} · da ${poem.sourceCount} messaggi`,
            poem.text,
          ),
        );

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "btn btn-danger-outline";
        remove.textContent = "Elimina";
        remove.addEventListener("click", () => void removePoem(poem, remove));

        const actions = document.createElement("div");
        actions.className = "poem-actions";
        actions.append(view, remove);

        li.append(info, actions);
        return li;
      }),
    );
  }

  async function removePoem(poem: Poem, button: HTMLButtonElement) {
    const ok = await confirmDialog(
      `Eliminare questa ${KIND_LABEL[poem.kind].toLowerCase()}?`,
      `"${preview(poem.text)}" verrà eliminata definitivamente dallo storico.`,
    );
    if (!ok) return;

    button.disabled = true;
    try {
      await deletePoem(poem);
      await refresh();
      status.textContent = `${KIND_LABEL[poem.kind]} eliminata.`;
    } catch (error) {
      console.error(error);
      button.disabled = false;
      status.classList.add("error");
      status.textContent = "Eliminazione non riuscita. Riprova.";
    }
  }

  async function refresh() {
    status.classList.remove("error");
    status.textContent = "Caricamento...";
    try {
      poems = await listPoems();
      loaded = true;
      render();
    } catch (error) {
      console.error(error);
      status.classList.add("error");
      status.textContent = "Impossibile caricare lo storico.";
    }
  }

  void refresh();

  /** `render` va richiamato quando cambia la dropdown dell'evento. */
  return { refresh, render };
}
