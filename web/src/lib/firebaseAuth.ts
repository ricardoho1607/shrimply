import {
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from "firebase/auth";
import { app, useLocalOrsonEmulators } from "./firebaseApp";

type AuthWithNetworkConfig = Auth & {
  config: {
    apiHost: string;
    apiScheme: string;
    tokenApiHost: string;
  };
};

const configureProductionAuthProxy = (firebaseAuth: Auth) => {
  if (typeof window === "undefined") return;
  if (!["shrimplytech.com", "www.shrimplytech.com"].includes(window.location.hostname)) return;

  const { config } = firebaseAuth as AuthWithNetworkConfig;
  config.apiScheme = window.location.protocol.replace(":", "");
  config.apiHost = `${window.location.host}/firebase-auth/identitytoolkit`;
  config.tokenApiHost = `${window.location.host}/firebase-auth/securetoken`;
};

type AuthRuntime = typeof globalThis & {
  __shrimplyAuth?: Auth;
  __shrimplyOrsonLocalAuth?: Auth;
  __shrimplyOrsonAuthEmulatorConnected?: boolean;
};
const authRuntime = globalThis as AuthRuntime;

const existingAuth = useLocalOrsonEmulators
  ? authRuntime.__shrimplyOrsonLocalAuth
  : authRuntime.__shrimplyAuth;

export const auth = existingAuth ?? initializeAuth(app, {
  persistence: [
    indexedDBLocalPersistence,
    browserLocalPersistence,
    browserSessionPersistence,
  ],
});

if (useLocalOrsonEmulators) authRuntime.__shrimplyOrsonLocalAuth = auth;
else authRuntime.__shrimplyAuth = auth;

configureProductionAuthProxy(auth);

if (useLocalOrsonEmulators && typeof window !== "undefined" && !authRuntime.__shrimplyOrsonAuthEmulatorConnected) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  authRuntime.__shrimplyOrsonAuthEmulatorConnected = true;
}
