import { initializeApp, getApps, getApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  type AppCheck,
} from "firebase/app-check";

export const useLocalOrsonEmulators = process.env.NODE_ENV !== "production"
  && process.env.NEXT_PUBLIC_ORSON_LOCAL_EMULATORS === "true";

const firebaseConfig = {
  apiKey: useLocalOrsonEmulators ? "demo-api-key" : "AIzaSyCNo5RXCHLOIXJM_meJWXNPUV7gjxXhZkc",
  authDomain: useLocalOrsonEmulators ? "demo-shrimply-agent.firebaseapp.com" : "investashrimp-5d9e5.firebaseapp.com",
  projectId: useLocalOrsonEmulators ? "demo-shrimply-agent" : "investashrimp-5d9e5",
  storageBucket: useLocalOrsonEmulators ? "demo-shrimply-agent.firebasestorage.app" : "investashrimp-5d9e5.firebasestorage.app",
  messagingSenderId: "496805431411",
  appId: "1:496805431411:web:9e497f6435a20466550206",
  measurementId: "G-TE86K5EKKB",
};

// Initialize Firebase for SSR compatibility
export const app = useLocalOrsonEmulators
  ? getApps().find((existing) => existing.name === "orson-local") ?? initializeApp(firebaseConfig, "orson-local")
  : getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let appCheck: AppCheck | null = null;
const appCheckEnabled = !useLocalOrsonEmulators && process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_ENABLED === "true";
const appCheckSiteKey = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_RECAPTCHA_V3_SITE_KEY?.trim();
const isProduction = process.env.NODE_ENV === "production";
const appCheckDebugEnabled = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_ENABLED === "true";
if (
  typeof window !== "undefined"
  && appCheckEnabled && appCheckSiteKey
  && (isProduction || appCheckDebugEnabled)
) {
  if (!isProduction) {
    (globalThis as typeof globalThis & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

export { appCheck };
