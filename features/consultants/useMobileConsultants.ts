import { AppState } from "react-native";
import { getFunctions, httpsCallable } from "firebase/functions";
import app from "../../config/firebase";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  useConsultants,
  type ConsultantCall,
} from "../../shared/useConsultants";

const call: ConsultantCall = async <T>(
  action: string,
  data: Record<string, unknown> = {},
) =>
  (
    await httpsCallable<Record<string, unknown>, T>(
      getFunctions(app),
      action === "insights" ? "consultantInsights" : "consultantWorkspace",
      { timeout: 180000 },
    )({ action, ...data })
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
