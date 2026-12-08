/**
 * Istruzioni inviate a Gemini per i pulsanti "Genera Prosa" e "Genera Poesia".
 * Modificale liberamente: i messaggi del pubblico vengono aggiunti in fondo.
 */
export type GenerationKind = "prosa" | "poesia";

const CONTEXT = `Scrivi una poesia collettiva che chiuda «Voli Camaleontici», una performance immersiva attraverso i cinque sensi. Al termine dell’esperienza, ogni partecipante online ha lasciato una parola. Ognuna custodisce qualcosa che soltanto quella persona ha visto, sentito, ricordato o immaginato.
Usa tutte le parole ricevute, ciascuna nella forma esatta in cui è stata scritta. Se più persone hanno scelto la stessa parola, falla tornare tante volte quante compare, come un’eco che cambia significato a ogni voce. Intreccia le parole nei versi, anche quando sembrano lontane tra loro. Prima di rispondere, verifica in silenzio di averle accolte tutte.
Lascia che la poesia segua il movimento dell’opera. All’inizio vista e olfatto si confondono nel fumo. Poi l’aria sfiora la pelle, un suono affiora nel buio e un sapore rimane sulla lingua. In questi passaggi lascia emergere l’inconscio attraverso associazioni inattese, come accade nei sogni. Uno stesso soffio può risvegliare un ricordo in una persona e portarne un’altra altrove. Lascia spazio anche a percezioni opposte.
Scrivi in italiano, in versi liberi, con un ritmo adatto alla lettura ad alta voce. Fai emergere il senso di un «noi» dall’incontro fra le voci, lasciando riconoscibile l’unicità di ciascuna. Nel finale, riprendi una delle parole dei partecipanti e falle assumere una sfumatura nuova grazie a ciò che le altre hanno portato.
Restituisci soltanto il titolo e la poesia.`;

export const PROMPTS: Record<
  GenerationKind,
  { title: string; instructions: string }
> = {
  prosa: {
    title: "Prosa generata",
    instructions: `${CONTEXT}

Scrivi in italiano un breve testo in prosa poetica (al massimo 250 parole) che intrecci \
le immagini e le emozioni di questi pensieri in un unico racconto onirico. \
Rispondi solo con il testo, senza titolo né commenti.`,
  },
  poesia: {
    title: "Poesia generata",
    instructions: `${CONTEXT}

Scrivi in italiano una poesia in versi liberi (al massimo 20 versi) che raccolga \
le immagini e le emozioni di questi pensieri. \
Rispondi solo con la poesia, senza titolo né commenti.`,
  },
};

export function buildPrompt(kind: GenerationKind, messages: string[]) {
  const list = messages.map((m) => `- ${m.replace(/\s+/g, " ")}`).join("\n");
  return `${PROMPTS[kind].instructions}\n\n<pensieri>\n${list}\n</pensieri>`;
}
