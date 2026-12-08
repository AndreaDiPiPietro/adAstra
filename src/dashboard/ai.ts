import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";
import { app } from "./api";
import { buildPrompt, type GenerationKind } from "./prompts";

/*
 * Gemini tramite Firebase AI Logic (Gemini Developer API): funziona con il piano
 * gratuito Spark e la chiave di Gemini resta su Firebase, mai nel codice del sito.
 * Va attivato dalla console Firebase → AI Logic.
 */
export const MODEL = import.meta.env.VITE_GEMINI_MODEL?.trim() || "gemini-3.6-flash";

const model = getGenerativeModel(getAI(app, { backend: new GoogleAIBackend() }), { model: MODEL });

export async function generateText(kind: GenerationKind, messages: string[]): Promise<string> {
  const prompt = buildPrompt(kind, messages);
  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();
  if (!text) throw new Error("Gemini non ha restituito alcun testo.");
  return text;
}

/** Traduce gli errori più comuni di AI Logic in un messaggio comprensibile. */
export function aiErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (/429|quota|RESOURCE_EXHAUSTED/i.test(raw))
    return "Limite gratuito di Gemini raggiunto. Riprova tra qualche minuto.";
  if (/403|PERMISSION_DENIED|API has not been used|disabled/i.test(raw))
    return "Firebase AI Logic non è attivo: abilitalo dalla console Firebase (AI Logic → Gemini Developer API).";
  if (/404|not found/i.test(raw))
    return `Modello "${MODEL}" non disponibile: impostane un altro in VITE_GEMINI_MODEL.`;
  return "Generazione non riuscita: " + raw;
}
