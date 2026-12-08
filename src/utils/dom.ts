/** querySelector che fallisce in modo esplicito se l'elemento non esiste. */
export function requireElement<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Elemento non trovato: ${selector}`);
  return element;
}
