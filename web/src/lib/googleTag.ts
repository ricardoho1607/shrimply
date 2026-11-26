export const GOOGLE_TAG_ID = "AW-18596022770";

declare global {
  interface Window {
    gtag?: (command: "event", event: "sign_up", parameters: {
      method: "email" | "Google";
      send_to: typeof GOOGLE_TAG_ID;
    }) => void;
  }
}

export function trackSignUp(method: "email" | "Google") {
  window.gtag?.("event", "sign_up", { method, send_to: GOOGLE_TAG_ID });
}
