/** Finestra con il testo generato, con i pulsanti "Copia" e "Chiudi". */
export function showResult(title: string, subtitle: string, text: string) {
  const dialog = document.createElement("dialog");
  dialog.className = "confirm result";
  dialog.innerHTML = `
    <form method="dialog">
      <h2 class="confirm-title"></h2>
      <p class="confirm-detail result-subtitle"></p>
      <div class="result-text"></div>
      <div class="confirm-actions">
        <button type="button" class="btn" data-copy>Copia</button>
        <button value="close" class="btn btn-primary" autofocus>Chiudi</button>
      </div>
    </form>`;
  dialog.querySelector(".confirm-title")!.textContent = title;
  dialog.querySelector(".result-subtitle")!.textContent = subtitle;
  dialog.querySelector(".result-text")!.textContent = text;

  const copy = dialog.querySelector<HTMLButtonElement>("[data-copy]")!;
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = "Copiato";
    } catch {
      copy.textContent = "Copia non riuscita";
    }
    setTimeout(() => (copy.textContent = "Copia"), 2000);
  });

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => dialog.remove(), { once: true });

  document.body.append(dialog);
  dialog.showModal();
}
