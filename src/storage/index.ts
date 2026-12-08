import { LIMITS } from "../config";
import type { Stroke } from "../types";
import { firebaseConfigured, saveRemote } from "./firebase";
import { saveLocal } from "./local";

export const configured = firebaseConfigured;

export type StorageDestination = "firebase" | "local";

export async function saveContribution(
  eventId: string,
  strokes: Stroke[],
  message: string,
): Promise<StorageDestination> {
  const drawing = JSON.stringify(strokes);
  if (drawing.length > LIMITS.drawingChars) {
    throw new Error("Disegno troppo grande. Cancella e riprova con meno tratti.");
  }
  const text = message.slice(0, LIMITS.messageLength);

  if (!configured) {
    saveLocal(eventId, drawing, text);
    return "local";
  }
  await saveRemote(eventId, drawing, text);
  return "firebase";
}
