import { connectFunctionsEmulator, getFunctions } from "firebase/functions";
import { app, appCheck, useLocalOrsonEmulators } from "./firebaseApp";
import { auth } from "./firebaseAuth";
import { db } from "./firebaseFirestore";

type FunctionsEmulatorRuntime = typeof globalThis & {
  __shrimplyOrsonFunctionsEmulatorsConnected?: boolean;
};

if (useLocalOrsonEmulators && typeof window !== "undefined") {
  const emulatorRuntime = globalThis as FunctionsEmulatorRuntime;
  if (!emulatorRuntime.__shrimplyOrsonFunctionsEmulatorsConnected) {
    connectFunctionsEmulator(getFunctions(app), "127.0.0.1", 5001);
    connectFunctionsEmulator(getFunctions(app, "asia-southeast1"), "127.0.0.1", 5001);
    emulatorRuntime.__shrimplyOrsonFunctionsEmulatorsConnected = true;
  }
}

export { app, appCheck, auth, db, useLocalOrsonEmulators };
