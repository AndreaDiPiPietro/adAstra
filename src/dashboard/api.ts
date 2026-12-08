import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  serverTimestamp,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  updateDoc,
  writeBatch,
  type DocumentReference,
  type Timestamp,
} from "firebase/firestore";
import { LIMITS } from "../config";
import { firebaseOptions } from "../storage/firebaseConfig";
import type { GenerationKind } from "./prompts";

/*
 * App Firebase con un nome proprio: la sessione della dashboard (email/password)
 * resta separata da quella anonima del sito, anche se stanno sullo stesso dominio.
 */
export const app = initializeApp(firebaseOptions, "dashboard");
const auth = getAuth(app);
const db = getFirestore(app);

export type Submission = {
  ref: DocumentReference;
  /** Percorso completo del documento: identifica il contributo in modo univoco. */
  path: string;
  eventId: string;
  message: string;
  hasDrawing: boolean;
  createdAt: Date | null;
};

/** Admin = login email/password con un documento in /admins/{uid} (vedi firestore.rules). */
async function isAdmin(user: User): Promise<boolean> {
  if (user.isAnonymous) return false;
  try {
    return (await getDoc(doc(db, "admins", user.uid))).exists();
  } catch {
    return false;
  }
}

/**
 * Segue lo stato della sessione. `onChange` riceve l'utente se è un admin,
 * altrimenti `null` (con un messaggio se l'account esiste ma non è autorizzato).
 */
export function watchAdmin(onChange: (user: User | null, error?: string) => void) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) return onChange(null);
    if (await isAdmin(user)) return onChange(user);
    await signOut(auth);
    onChange(null, "Questo account non è autorizzato ad accedere alla dashboard.");
  });
}

export async function login(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email, password);
}

export const logout = () => signOut(auth);

/** Tutti i contributi di tutti gli eventi, dal più recente. */
export async function listSubmissions(): Promise<Submission[]> {
  // Ordinamento lato client: un orderBy su collectionGroup richiederebbe un indice
  const snapshot = await getDocs(collectionGroup(db, "submissions"));
  return snapshot.docs
    .map((d) => {
      const data = d.data();
      const createdAt = data.createdAt as Timestamp | null | undefined;
      return {
        ref: d.ref,
        path: d.ref.path,
        eventId: d.ref.parent.parent?.id ?? "—",
        message: typeof data.message === "string" ? data.message : "",
        hasDrawing: typeof data.drawing === "string" && data.drawing !== "" && data.drawing !== "[]",
        createdAt: createdAt?.toDate?.() ?? null,
      };
    })
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

export async function updateMessage(item: Submission, message: string) {
  await updateDoc(item.ref, { message: message.slice(0, LIMITS.messageLength) });
}

/** Cancella i contributi in blocchi da 500 (limite di Firestore per batch). */
export async function deleteSubmissions(items: Submission[]) {
  for (let i = 0; i < items.length; i += 500) {
    const batch = writeBatch(db);
    for (const item of items.slice(i, i + 500)) batch.delete(item.ref);
    await batch.commit();
  }
}

// ---------------------------------------------------------------------------
// Storico dei testi generati (poesie e prose), nella collezione /poems
// ---------------------------------------------------------------------------

export type Poem = {
  id: string;
  /** Tipo di testo; i documenti salvati prima del campo sono poesie. */
  kind: GenerationKind;
  /** Evento da cui è stata generata; "" = da tutti gli eventi. */
  eventId: string;
  text: string;
  sourceCount: number;
  model: string;
  createdAt: Date | null;
};

/** Salva una poesia o una prosa generata in /poems (vedi firestore.rules). */
export async function savePoem(poem: Pick<Poem, "kind" | "eventId" | "text" | "sourceCount" | "model">) {
  const user = auth.currentUser;
  if (!user) throw new Error("Sessione scaduta: accedi di nuovo.");
  await addDoc(collection(db, "poems"), {
    ...poem,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  });
}

/** Tutti i testi salvati, dal più recente. */
export async function listPoems(): Promise<Poem[]> {
  const snapshot = await getDocs(collection(db, "poems"));
  return snapshot.docs
    .map((d): Poem => {
      const data = d.data();
      const createdAt = data.createdAt as Timestamp | null | undefined;
      return {
        id: d.id,
        kind: data.kind === "prosa" ? "prosa" : "poesia",
        eventId: typeof data.eventId === "string" ? data.eventId : "",
        text: typeof data.text === "string" ? data.text : "",
        sourceCount: typeof data.sourceCount === "number" ? data.sourceCount : 0,
        model: typeof data.model === "string" ? data.model : "",
        createdAt: createdAt?.toDate?.() ?? null,
      };
    })
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

export async function deletePoem(poem: Poem) {
  await deleteDoc(doc(db, "poems", poem.id));
}
