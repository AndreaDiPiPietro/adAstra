import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, type User } from "firebase/auth";
import { addDoc, collection, getFirestore, serverTimestamp, type Firestore } from "firebase/firestore";

import { firebaseConfigured, firebaseOptions } from "./firebaseConfig";

export { firebaseConfigured };

const app = firebaseConfigured ? initializeApp(firebaseOptions) : null;

/** Restituisce il database dopo aver garantito un utente anonimo autenticato. */
async function session(): Promise<{ db: Firestore; user: User }> {
  if (!app) throw new Error("Firebase non configurato");
  const auth = getAuth(app);
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  return { db: getFirestore(app), user };
}

export async function saveRemote(eventId: string, drawing: string, message: string) {
  const { db, user } = await session();
  await addDoc(collection(db, "events", eventId, "submissions"), {
    ownerUid: user.uid,
    drawing,
    message,
    createdAt: serverTimestamp(),
  });
}
