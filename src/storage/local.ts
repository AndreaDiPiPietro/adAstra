/**
 * Modalità demo senza Firebase: viene conservato solo l'ultimo contributo,
 * nel localStorage del browser corrente. Nessun dato lascia il dispositivo.
 */
const STORAGE_KEY = "experience-last-demo";

export function saveLocal(eventId: string, drawing: string, message: string) {
  const record = { eventId, drawing, message, createdAt: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}
