/**
 * Modale di conferma. Restituisce `true` solo se l'utente preme il pulsante
 * di conferma; "Annulla", Esc o click fuori equivalgono a `false`.
 */
export function confirmDialog(title: string, detail: string, confirmLabel = "Elimina") {
  const dialog = document.createElement("dialog");
  dialog.className = "confirm";
  dialog.innerHTML = `
    <form method="dialog">
      <h2 class="confirm-title"></h2>
      <p class="confirm-detail"></p>
      <div class="confirm-actions">
        <button value="cancel" class="btn" autofocus>Annulla</button>
        <button value="ok" class="btn btn-danger"></button>
      </div>
    </form>`;
  dialog.querySelector(".confirm-title")!.textContent = title;
  dialog.querySelector(".confirm-detail")!.textContent = detail;
  dialog.querySelector(".btn-danger")!.textContent = confirmLabel;

  // Click sullo sfondo = annulla
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close("cancel");
  });

  document.body.append(dialog);
  dialog.showModal();

  return new Promise<boolean>((resolve) => {
    dialog.addEventListener(
      "close",
      () => {
        resolve(dialog.returnValue === "ok");
        dialog.remove();
      },
      { once: true },
    );
  });
}
