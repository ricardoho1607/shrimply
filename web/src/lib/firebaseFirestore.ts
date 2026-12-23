import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";
import { app, useLocalOrsonEmulators } from "./firebaseApp";

type FirestoreRuntime = typeof globalThis & {
  __shrimplyFirestore?: Firestore;
  __shrimplyOrsonLocalFirestore?: Firestore;
  __shrimplyOrsonFirestoreEmulatorConnected?: boolean;
};
const firestoreRuntime = globalThis as FirestoreRuntime;

const existingFirestore = useLocalOrsonEmulators
  ? firestoreRuntime.__shrimplyOrsonLocalFirestore
  : firestoreRuntime.__shrimplyFirestore;

export const db = existingFirestore ?? (
  typeof window === "undefined"
    ? getFirestore(app)
    : initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      })
);

if (useLocalOrsonEmulators) firestoreRuntime.__shrimplyOrsonLocalFirestore = db;
else firestoreRuntime.__shrimplyFirestore = db;

if (useLocalOrsonEmulators && typeof window !== "undefined" && !firestoreRuntime.__shrimplyOrsonFirestoreEmulatorConnected) {
  connectFirestoreEmulator(db, "127.0.0.1", 8187);
  firestoreRuntime.__shrimplyOrsonFirestoreEmulatorConnected = true;
}
