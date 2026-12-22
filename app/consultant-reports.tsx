import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Redirect, useIsFocused, useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { farmSurfaceColors as colors } from "../constants/Colors";
import { useConsultantSampling } from "../shared/useConsultantSampling";
import { useMobileConsultants } from "../features/consultants/useMobileConsultants";
import { SamplingHistory } from "../features/consultants/SamplingHistory";
import { exportSamplingReportPDF } from "./services/samplingReportExportService";
import FarmPageHeader, {
  FarmHeaderButton,
  farmPageStyles as page,
} from "./components/FarmPageHeader";
import DashboardIcon from "./components/icons/DashboardIcon";

export default function ConsultantReports() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user?.role !== "consultant") return <Redirect href="/" />;
  return <Reports key={user.uid} />;
}

function Reports() {
  const { user } = useAuth();
  const { currentLanguage, t } = useLanguage();
  const router = useRouter();
  const focused = useIsFocused();
  const [browsing, setBrowsing] = useState(false);
  const [revision, setRevision] = useState(0);
  const model = useMobileConsultants();
  const sampling = useConsultantSampling(
    model,
    undefined,
    currentLanguage,
    user?.name,
    (report) => exportSamplingReportPDF(report, currentLanguage),
  );
  const { tr, visible, close } = sampling;
  const clients = (model.workspace?.clients || [])
    .map((client) => {
      const count = client.ponds.filter((pond) => pond.active).length;
      const locked =
        !!client.error || !client.permissions.exportReports || !count;
      return { client, count, locked };
    })
    .sort(
      (a, b) =>
        Number(a.locked) - Number(b.locked) ||
        a.client.companyName.localeCompare(b.client.companyName),
    );
  const next = model.workspace?.nextCursor;
  const pending = model.busy || model.loading;
  const back = () => {
    if (model.busy) return;
    if (visible) {
      close();
      model.clearError();
    } else if (browsing) setBrowsing(false);
    else if (router.canGoBack()) router.back();
    else router.replace("/consultants");
  };
  useEffect(() => {
    if (!browsing || !focused) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
  const refresh = async () => {
    model.clearError();
    await model.refresh();
    setRevision((n) => n + 1);
  };
  return (
    <SafeAreaView style={s.screen}>
      <FarmPageHeader
        title={browsing ? tr("Sampling") : t.sidebar.reports}
        subtitle={visible ? sampling.farm?.companyName : undefined}
        onBack={back}
        backLabel={tr("Back")}
        backDisabled={model.busy}
        right={
          !browsing ? null : pending ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <FarmHeaderButton
              icon="refresh-outline"
              label={tr("Refresh farms")}
              onPress={() => void refresh()}
            />
          )
        }
      />
      <View style={s.content}>
        {!browsing ? (
          <ScrollView contentContainerStyle={s.list}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setBrowsing(true)}
              style={({ pressed }) => [
                page.card,
                s.client,
                pressed && s.pressed,
              ]}
            >
              <View style={s.icon}>
                <DashboardIcon
                  name="sampling-reports"
                  size={23}
                  color="#0F4C75"
                />
              </View>
              <View style={s.details}>
                <Text style={s.name}>{tr("Sampling")}</Text>
                <Text style={s.hint}>
                  {tr("Weight and growth by sampling date")}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={19}
                color={colors.secondaryText}
              />
            </Pressable>
          </ScrollView>
        ) : visible && sampling.farm ? (
          <SamplingHistory
            key={JSON.stringify([
              revision,
              sampling.farm.companyId,
              sampling.ponds.map((p) => [
                p.id,
                p.cycleId,
                p.docStart,
                p.updatedAt,
                p.farmDate,
              ]),
            ])}
            companyId={sampling.farm.companyId}
            sampling={sampling}
            call={model.call}
            language={currentLanguage}
            busy={model.busy}
            error={model.error}
          />
        ) : (
          <ScrollView contentContainerStyle={s.list}>
            <Text style={s.title} accessibilityRole="header">
              {tr("Choose a farm")}
            </Text>
            {!!model.error && (
              <Text accessibilityRole="alert" style={s.error}>
                {tr(model.error)}
              </Text>
            )}
            {model.workspace && !clients.length && (
              <Text style={s.description}>
                {tr(
                  "Accept an invitation or tap + on Farms to request access.",
                )}
              </Text>
            )}
            {clients.map(({ client, count, locked }) => {
              const hint = client.error
                ? tr("Client data could not be loaded. Refresh to try again.")
                : !client.permissions.exportReports
                  ? tr("Ask the owner to allow exports.")
                  : !count
                    ? tr("No active ponds")
                    : count + " " + tr(count === 1 ? "pond" : "ponds");
              return (
                <Pressable
                  key={client.companyId}
                  accessibilityRole="button"
                  disabled={locked || pending}
                  accessibilityState={{ disabled: locked || pending }}
                  style={({ pressed }) => [
                    page.card,
                    s.client,
                    pressed && s.pressed,
                  ]}
                  onPress={() => sampling.openFor(client)}
                >
                  <View style={s.icon}>
                    <DashboardIcon
                      name="company-details"
                      size={21}
                      color={colors.text}
                    />
                  </View>
                  <View style={s.details}>
                    <Text style={s.name}>{client.companyName}</Text>
                    <Text style={s.hint}>{hint}</Text>
                  </View>
                  <Ionicons
                    name={locked ? "lock-closed-outline" : "chevron-forward"}
                    size={19}
                    color={colors.secondaryText}
                  />
                </Pressable>
              );
            })}
            {model.paged && (
              <Pressable
                accessibilityRole="button"
                style={page.secondaryButton}
                disabled={pending}
                onPress={() => void model.refresh(undefined, true)}
              >
                <Text style={page.secondaryButtonText}>{tr("First page")}</Text>
              </Pressable>
            )}
            {!!next && (
              <Pressable
                accessibilityRole="button"
                style={page.secondaryButton}
                disabled={pending}
                onPress={() => void model.refresh(next, true)}
              >
                <Text style={page.secondaryButtonText}>
                  {tr("Next clients")}
                </Text>
              </Pressable>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  list: { paddingVertical: 14, gap: 12 },
  title: { fontSize: 21, fontWeight: "700", color: colors.text, flexShrink: 1 },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.secondaryText,
    marginBottom: 6,
  },
  client: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  pressed: { backgroundColor: colors.ice },
  icon: {
    backgroundColor: colors.selected,
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  details: { flex: 1, gap: 4 },
  name: { fontSize: 15, fontWeight: "700", color: colors.text },
  hint: { fontSize: 13, lineHeight: 18, color: colors.secondaryText },
  error: { color: colors.danger },
});
