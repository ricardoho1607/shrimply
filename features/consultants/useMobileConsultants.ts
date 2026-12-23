import { AppState } from "react-native";
import { getFunctions, httpsCallable } from "firebase/functions";
import app from "../../config/firebase";
import { callRegionalCallable } from "../../app/services/regionalCallable";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  useConsultants,
  type ConsultantCall,
} from "../../shared/useConsultants";

const READ_ONLY_CONSULTANT_ACTIONS = new Set([
  "list",
  "search",
  "manage",
  "detail",
  "samplingReport",
  "samplingDates",
  "labResults",
  "export",
]);

const call: ConsultantCall = async <T>(
  action: string,
  data: Record<string, unknown> = {},
) =>
  (
    action === "insights"
      ? await httpsCallable<Record<string, unknown>, T>(
          getFunctions(app),
          "consultantInsights",
          { timeout: 180000 },
        )({ action, ...data })
      : await callRegionalCallable<Record<string, unknown>, T>(
          app,
          "consultantWorkspace",
          { action, ...data },
          {
            timeout: 180000,
            failoverMode: READ_ONLY_CONSULTANT_ACTIONS.has(action)
              ? "read"
              : "not-found-only",
          },
        )
  ).data;
const isActive = () => AppState.currentState === "active";

export function useMobileConsultants() {
  const { user, loading, emailVerified } = useAuth();
  const { currentLanguage } = useLanguage();
  return useConsultants(
    !loading && emailVerified ? user?.uid : undefined,
    call,
    isActive,
    currentLanguage,
  );
}
