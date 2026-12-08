import "./dashboard.scss";
import type { User } from "firebase/auth";
import { LIMITS } from "../config";
import { firebaseConfigured } from "../storage/firebaseConfig";
import { requireElement } from "../utils/dom";
import {
  deleteSubmissions,
  listSubmissions,
  savePoem,
  login,
  logout,
  updateMessage,
  watchAdmin,
  type Submission,
} from "./api";
import { confirmDialog } from "./confirm";
import { PROMPTS } from "./prompts";
import { setupPoemHistory } from "./poems";
import { showResult } from "./result";

const root = requireElement("#dashboard");
/** Evento di ripiego per la dropdown quando non ci sono ancora contributi. */
const FALLBACK_EVENT = "demo";
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "short", timeStyle: "medium" });

const TICK_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

// ---------------------------------------------------------------------------
// Accesso
// ---------------------------------------------------------------------------

function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found")
    return "Email o password non corretti.";
  if (code === "auth/invalid-email") return "Email non valida.";
  if (code === "auth/too-many-requests") return "Troppi tentativi. Riprova tra qualche minuto.";
  if (code === "auth/network-request-failed") return "Connessione assente. Riprova.";
  return "Accesso non riuscito. Riprova.";
}

function showLogin(error = "") {
  root.innerHTML = `
    <main class="login">
      <form class="card login-card" novalidate>
        <h1>Dashboard</h1>
        <label>Email
          <input name="email" type="email" autocomplete="username" required />
        </label>
        <label>Password
          <input name="password" type="password" autocomplete="current-password" required />
        </label>
        <p class="error" role="alert"></p>
        <button class="btn btn-primary" type="submit">Accedi</button>
      </form>
    </main>`;

  const form = requireElement<HTMLFormElement>("form", root);
  const errorBox = requireElement(".error", form);
  const submit = requireElement<HTMLButtonElement>("button[type=submit]", form);
  errorBox.textContent = error;
  requireElement<HTMLInputElement>("input[name=email]", form).focus();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    if (!email || !password) {
      errorBox.textContent = "Inserisci email e password.";
      return;
    }

    submit.disabled = true;
    errorBox.textContent = "";
    try {
      await login(email, password);
      // Il cambio di sessione (watchAdmin) mostra la tabella o l'errore
    } catch (err) {
      errorBox.textContent = authErrorMessage(err);
      submit.disabled = false;
    }
  });
}

// ---------------------------------------------------------------------------
// Tabella dei contributi
// ---------------------------------------------------------------------------

function showTable(user: User) {
  root.innerHTML = `
    <header class="topbar">
      <div class="topbar-title">
        <h1>Contributi</h1>
        <select id="event-filter" aria-label="Filtra per evento"></select>
      </div>
      <div class="topbar-user">
        <span class="muted"></span>
        <button id="logout" class="btn" type="button">Esci</button>
      </div>
    </header>

    <main class="card">
      <div class="toolbar">
        <div class="toolbar-group">
          <button id="gen-prose" class="btn" type="button">Genera Prosa</button>
          <button id="gen-poetry" class="btn" type="button">Genera Poesia</button>
          <span id="gen-spinner" class="spinner" role="status" aria-label="Generazione in corso" hidden></span>
        </div>
        <div class="toolbar-group">
          <span id="selection-count" class="muted"></span>
          <select id="bulk-actions" aria-label="Azioni massive" disabled>
            <option value="">Azioni massive</option>
            <option value="delete">Cancella</option>
          </select>
        </div>
      </div>

      <p id="status" class="status" role="status" aria-live="polite"></p>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="col-check"><input id="select-all" type="checkbox" aria-label="Seleziona tutti" /></th>
              <th class="col-date">Data e ora</th>
              <th class="col-event">Evento</th>
              <th>Messaggio</th>
              <th class="col-actions">Azioni</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </main>

    <section id="poem-history" class="card poem-history"></section>`;

  requireElement(".topbar-user .muted", root).textContent = user.email ?? "";
  const tbody = requireElement("tbody", root);
  const status = requireElement("#status", root);
  const selectAll = requireElement<HTMLInputElement>("#select-all", root);
  const bulk = requireElement<HTMLSelectElement>("#bulk-actions", root);
  const selectionCount = requireElement("#selection-count", root);
  const eventFilter = requireElement<HTMLSelectElement>("#event-filter", root);

  let rows: Submission[] = [];
  const selected = new Set<string>();
  let editingPath: string | null = null;
  let busy = false;

  /** Righe dell'evento scelto nella dropdown (tutte se "Tutti gli eventi"). */
  const visibleRows = () =>
    eventFilter.value ? rows.filter((r) => r.eventId === eventFilter.value) : rows;

  /** La selezione vale solo per le righe visibili: mai cancellare ciò che non si vede. */
  function pruneSelection() {
    const paths = new Set(visibleRows().map((r) => r.path));
    for (const path of selected) if (!paths.has(path)) selected.delete(path);
  }

  /** Diventa true dopo il primo caricamento: da lì la dropdown mantiene la scelta. */
  let eventChosen = false;

  /**
   * Evento più recente = quello il cui primo contributo è arrivato per ultimo
   * (l'ultima collezione creata). Senza contributi si ripiega su FALLBACK_EVENT.
   */
  function newestEvent(): string {
    const firstAt = new Map<string, number>();
    for (const r of rows) {
      const t = r.createdAt?.getTime() ?? 0;
      firstAt.set(r.eventId, Math.min(firstAt.get(r.eventId) ?? Infinity, t));
    }
    let newest = FALLBACK_EVENT;
    let newestAt = -Infinity;
    for (const [eventId, t] of firstAt) {
      if (t > newestAt) [newest, newestAt] = [eventId, t];
    }
    return newest;
  }

  /**
   * Dropdown unica dell'evento: filtra sia la tabella sia lo storico dei testi.
   * Eventi in ordine alfabetico, "Tutti gli eventi" per ultimo.
   */
  function updateEventOptions() {
    const current = eventChosen ? eventFilter.value : newestEvent();
    eventChosen = true;
    const events = [...new Set(rows.map((r) => r.eventId))];
    if (!events.includes(current) && current !== "") events.push(current);
    events.sort((a, b) => a.localeCompare(b));

    const options = events.map((id) => {
      const count = rows.filter((r) => r.eventId === id).length;
      return new Option(`${id} (${count})`, id);
    });
    eventFilter.replaceChildren(...options, new Option(`Tutti gli eventi (${rows.length})`, ""));
    eventFilter.value = current;
  }

  // Lo storico legge l'evento dalla stessa dropdown; null finché non è pronta
  const poemHistory = setupPoemHistory(requireElement("#poem-history", root), () =>
    eventChosen ? eventFilter.value : null,
  );

  const showCount = () => {
    const n = visibleRows().length;
    setStatus(n ? `${n} contributi` : "Nessun contributo.");
  };

  const setStatus = (text: string, isError = false) => {
    status.textContent = text;
    status.classList.toggle("error", isError);
  };

  /** Esegue un'operazione su Firebase mostrando eventuali errori. */
  async function run(task: () => Promise<void>) {
    if (busy) return;
    busy = true;
    root.classList.add("busy");
    try {
      await task();
    } catch (error) {
      console.error(error);
      setStatus("Operazione non riuscita: " + (error instanceof Error ? error.message : "riprova"), true);
    } finally {
      busy = false;
      root.classList.remove("busy");
    }
  }

  async function refresh() {
    setStatus("Caricamento...");
    rows = await listSubmissions();
    updateEventOptions();
    pruneSelection();
    editingPath = null;
    showCount();
    render();
    poemHistory.render();
  }

  function updateSelectionUi() {
    const n = selected.size;
    const total = visibleRows().length;
    bulk.disabled = n <= 1;
    selectionCount.textContent = n ? `${n} selezionati` : "";
    selectAll.checked = total > 0 && n === total;
    selectAll.indeterminate = n > 0 && n < total;
  }

  function messageCell(item: Submission): HTMLTableCellElement {
    const cell = document.createElement("td");
    cell.className = "col-message";

    if (item.path === editingPath) {
      const editor = document.createElement("div");
      editor.className = "editor";
      const input = document.createElement("input");
      input.type = "text";
      input.value = item.message;
      input.maxLength = LIMITS.messageLength;
      input.setAttribute("aria-label", "Nuovo testo del messaggio");
      const save = document.createElement("button");
      save.type = "button";
      save.className = "btn btn-tick";
      save.dataset.action = "save";
      save.setAttribute("aria-label", "Salva modifica");
      save.innerHTML = TICK_ICON;
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") save.click();
        if (e.key === "Escape") {
          editingPath = null;
          render();
        }
      });
      editor.append(input, save);
      cell.append(editor);
      return cell;
    }

    if (item.message) {
      cell.textContent = item.message;
    } else {
      const empty = document.createElement("span");
      empty.className = "muted";
      empty.textContent = item.hasDrawing ? "(solo disegno)" : "(vuoto)";
      cell.append(empty);
    }
    return cell;
  }

  function render() {
    const fragment = document.createDocumentFragment();

    for (const item of visibleRows()) {
      const tr = document.createElement("tr");
      tr.dataset.path = item.path;
      tr.classList.toggle("selected", selected.has(item.path));

      const check = document.createElement("td");
      check.className = "col-check";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = selected.has(item.path);
      box.dataset.action = "select";
      box.setAttribute("aria-label", "Seleziona contributo");
      check.append(box);

      const date = document.createElement("td");
      date.className = "col-date";
      date.textContent = item.createdAt ? dateFormat.format(item.createdAt) : "—";

      const event = document.createElement("td");
      event.className = "col-event";
      event.textContent = item.eventId;

      const actions = document.createElement("td");
      actions.className = "col-actions";
      actions.innerHTML = `
        <button class="btn" type="button" data-action="edit">Modifica</button>
        <button class="btn btn-danger-outline" type="button" data-action="delete">Elimina</button>`;

      tr.append(check, date, event, messageCell(item), actions);
      fragment.append(tr);
    }

    tbody.replaceChildren(fragment);
    updateSelectionUi();
    tbody.querySelector<HTMLInputElement>(".editor input")?.focus();
  }

  // Azioni sulle singole righe (delega degli eventi)
  tbody.addEventListener("click", (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
    const path = target?.closest<HTMLElement>("tr")?.dataset.path;
    const item = rows.find((r) => r.path === path);
    if (!target || !item) return;

    switch (target.dataset.action) {
      case "select":
        if ((target as HTMLInputElement).checked) selected.add(item.path);
        else selected.delete(item.path);
        target.closest("tr")!.classList.toggle("selected", selected.has(item.path));
        updateSelectionUi();
        break;

      case "edit":
        editingPath = item.path;
        render();
        break;

      case "save": {
        const input = target.parentElement!.querySelector("input")!;
        const message = input.value.trim();
        if (!message) {
          setStatus("Il messaggio non può essere vuoto.", true);
          input.focus();
          return;
        }
        void run(async () => {
          await updateMessage(item, message);
          await refresh();
          setStatus("Messaggio modificato.");
        });
        break;
      }

      case "delete":
        void run(async () => {
          const ok = await confirmDialog(
            "Eliminare questo contributo?",
            item.message ? `"${item.message}"` : "Il contributo verrà eliminato definitivamente.",
          );
          if (!ok) return;
          await deleteSubmissions([item]);
          selected.delete(item.path);
          await refresh();
          setStatus("Contributo eliminato.");
        });
        break;
    }
  });

  selectAll.addEventListener("change", () => {
    if (selectAll.checked) for (const r of visibleRows()) selected.add(r.path);
    else selected.clear();
    render();
  });

  eventFilter.addEventListener("change", () => {
    pruneSelection();
    editingPath = null;
    showCount();
    render();
    poemHistory.render();
  });

  bulk.addEventListener("change", () => {
    const action = bulk.value;
    bulk.value = "";
    if (action !== "delete") return;

    const items = rows.filter((r) => selected.has(r.path));
    void run(async () => {
      const ok = await confirmDialog(
        `Eliminare ${items.length} contributi?`,
        "I contributi selezionati verranno eliminati definitivamente.",
      );
      if (!ok) return;
      await deleteSubmissions(items);
      selected.clear();
      await refresh();
      setStatus(`${items.length} contributi eliminati.`);
    });
  });

  // Generazione con Gemini: usa tutti i messaggi dell'evento scelto nella dropdown
  // (o di tutti gli eventi), indipendentemente dalle caselle selezionate
  const generateButtons = [
    { button: requireElement<HTMLButtonElement>("#gen-prose", root), kind: "prosa" as const },
    { button: requireElement<HTMLButtonElement>("#gen-poetry", root), kind: "poesia" as const },
  ];
  const spinner = requireElement("#gen-spinner", root);

  for (const { button, kind } of generateButtons) {
    button.addEventListener("click", async () => {
      if (busy) return;
      const messages = visibleRows()
        .map((r) => r.message.trim())
        .filter(Boolean);
      if (!messages.length) {
        setStatus("Nessun messaggio di testo da usare per la generazione.", true);
        return;
      }

      const label = button.textContent;
      busy = true;
      root.classList.add("busy");
      for (const { button: b } of generateButtons) b.disabled = true;
      button.textContent = "Generazione...";
      spinner.hidden = false;
      setStatus(`Generazione in corso da ${messages.length} messaggi...`);

      try {
        const { generateText, MODEL } = await import("./ai");
        const text = await generateText(kind, messages);
        const scope = eventFilter.value ? `dell'evento ${eventFilter.value}` : "di tutti gli eventi";
        let saveNote = "";

        // Poesie e prose vengono salvate nello storico, legate all'evento scelto
        try {
          await savePoem({ kind, eventId: eventFilter.value, text, sourceCount: messages.length, model: MODEL });
          saveNote = " Salvata nello storico.";
          void poemHistory.refresh();
        } catch (error) {
          console.error(error);
          saveNote = " Attenzione: non è stato possibile salvarla nello storico.";
        }

        showResult(PROMPTS[kind].title, `Da ${messages.length} messaggi ${scope}.${saveNote}`, text);
        showCount();
      } catch (error) {
        console.error(error);
        const { aiErrorMessage } = await import("./ai").catch(() => ({
          aiErrorMessage: (e: unknown) => "Generazione non riuscita: " + String(e),
        }));
        setStatus(aiErrorMessage(error), true);
      } finally {
        busy = false;
        root.classList.remove("busy");
        for (const { button: b } of generateButtons) b.disabled = false;
        button.textContent = label;
        spinner.hidden = true;
      }
    });
  }

  requireElement("#logout", root).addEventListener("click", () => void logout());

  void run(refresh);
}

// ---------------------------------------------------------------------------
// Avvio
// ---------------------------------------------------------------------------

if (!firebaseConfigured) {
  root.innerHTML = `<main class="login"><div class="card login-card"><h1>Dashboard</h1><p>Firebase non è configurato: completa il file <code>.env</code>.</p></div></main>`;
} else {
  watchAdmin((user, error) => (user ? showTable(user) : showLogin(error)));
}
