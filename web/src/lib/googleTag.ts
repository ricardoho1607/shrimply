export const GOOGLE_TAG_ID = "AW-18596022770";
const SIGN_UP_CONVERSION_DESTINATION = `${GOOGLE_TAG_ID}/-niqCJbMw78dEPKTo6NF` as const;

declare global {
  interface Window {
    gtag?: {
      (command: "event", event: "sign_up", parameters: {
        method: "email" | "Google";
        send_to: typeof GOOGLE_TAG_ID;
      }): void;
      (command: "event", event: "conversion", parameters: {
        send_to: typeof SIGN_UP_CONVERSION_DESTINATION;
      }): void;
    };
  }
}

export function trackSignUp(method: "email" | "Google") {
  window.gtag?.("event", "sign_up", { method, send_to: GOOGLE_TAG_ID });
  window.gtag?.("event", "conversion", { send_to: SIGN_UP_CONVERSION_DESTINATION });
}
