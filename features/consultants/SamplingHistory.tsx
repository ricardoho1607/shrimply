import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ToastAndroid,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { farmSurfaceColors as colors } from "../../constants/Colors";
import FarmCompactFilter from "../../app/components/FarmCompactFilter";
import { farmPageStyles as page } from "../../app/components/FarmPageHeader";
import type { useConsultantSampling } from "../../shared/useConsultantSampling";
import type { ConsultantCall } from "../../shared/useConsultants";
import { consultantSamplingCsv } from "../../shared/consultantExport";
import { saveAndroidSamplingDay } from "./saveSamplingDay";
import type { PdfLanguage } from "../../shared/pdfReportI18n";
import { shareConsultantCsv } from "./shareConsultantCsv";
import {
  listSamplingDates,
  type SamplingMonth,
  type SamplingDay,
} from "./samplingDates";

const formats = [
  { label: "PDF", value: "PDF" },
  { label: "CSV", value: "CSV" },
] as const;

export function SamplingHistory({
  sampling,
  companyId,
  call,
  language,
  busy,
  error,
}: {
  sampling: ReturnType<typeof useConsultantSampling>;
  companyId: string;
  call: ConsultantCall;
  language: PdfLanguage;
  busy: boolean;
  error: string;
}) {
  const { tr, ponds } = sampling;
  const [format, setFormat] = useState<"PDF" | "CSV">("PDF");
  const [downloading, setDownloading] = useState("");
  const [months, setMonths] = useState<SamplingMonth[] | null>();
  const ids = JSON.stringify(ponds.map((p) => p.id));
  useEffect(() => {
    const controller = new AbortController();
    listSamplingDates(call, companyId, JSON.parse(ids), controller.signal).then(
      (sections) => {
        if (!controller.signal.aborted) setMonths(sections);
      },
      () => {
        if (!controller.signal.aborted) setMonths(null);
      },
    );
    return () => controller.abort();
  }, [call, companyId, ids]);

  const download = async (item: SamplingDay) => {
    if (busy || downloading) return;
    setDownloading(item.date);
    try {
      await sampling.downloadDay(
        item.date,
        item.pondIds,
        Platform.OS === "android"
          ? async (report) => {
              if (await saveAndroidSamplingDay(report, format, language))
                ToastAndroid.show(
                  tr("Saved {format} for {date}", { format, date: item.date }),
                  ToastAndroid.SHORT,
                );
            }
          : format === "CSV"
            ? (report) =>
                shareConsultantCsv(consultantSamplingCsv(report, tr), item.date)
            : undefined,
      );
    } finally {
      setDownloading("");
    }
  };

  if (months === undefined)
    return (
      <ActivityIndicator
        style={s.message}
        color={colors.text}
        accessibilityLabel={tr("Loading…")}
      />
    );
  if (!months?.length)
    return (
      <Text accessibilityRole="alert" style={s.message}>
        {tr(
          months
            ? "No weight samples recorded in active ponds."
            : "Could not load sampling dates. Tap refresh to retry.",
        )}
      </Text>
    );
  const names = new Map(ponds.map((p) => [p.id, p.name]));
  const locale = language === "en" ? "en-GB" : language;
  const monthText = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const dayText = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return (
    <>
      <View style={s.formatRow}>
        <Text style={s.label}>{tr("Download as")}</Text>
        <View style={s.formats}>
          <FarmCompactFilter
            options={formats}
            value={format}
            onChange={setFormat}
          />
        </View>
      </View>
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {tr(error)}
        </Text>
      )}
      <SectionList
        sections={months}
        keyExtractor={(item) => item.date}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={s.content}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={s.month}>
            {monthText.format(new Date(section.month + "-01T00:00:00Z"))}
          </Text>
        )}
        renderItem={({ item }) => {
          const count = item.pondIds.length;
          const label = dayText.format(new Date(item.date + "T00:00:00Z"));
          const summary =
            count +
            " " +
            tr(count === 1 ? "pond" : "ponds") +
            " · " +
            item.pondIds.map((id) => names.get(id)).join(", ");
          return (
            <View style={[page.card, s.entry]}>
              <View style={s.description}>
                <Text style={s.date}>{label}</Text>
                <Text style={s.ponds} numberOfLines={2}>
                  {summary}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr("Download {format} for {date}", {
                  format,
                  date: item.date,
                })}
                accessibilityHint={summary}
                accessibilityState={{
                  disabled: busy,
                  busy: downloading === item.date,
                }}
                disabled={busy}
                onPress={() => void download(item)}
                style={({ pressed }) => [
                  s.download,
                  (pressed || busy) && s.dimmed,
                ]}
              >
                {downloading === item.date ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Ionicons
                    name="download-outline"
                    size={22}
                    color={colors.primary}
                  />
                )}
              </Pressable>
            </View>
          );
        }}
      />
    </>
  );
}
const s = StyleSheet.create({
  content: { paddingBottom: 20 },
  formatRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
  },
  formats: { width: "46%", maxWidth: 192 },
  label: {
    fontSize: 14,
    color: colors.secondaryText,
    fontWeight: "600",
    flexShrink: 1,
  },
  month: {
    color: colors.mutedText,
    fontWeight: "700",
    fontSize: 14,
    marginTop: 12,
    marginBottom: 10,
  },
  entry: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  description: { flex: 1, gap: 4 },
  date: { color: colors.text, fontSize: 16, fontWeight: "700" },
  ponds: { color: colors.secondaryText, fontSize: 13, lineHeight: 19 },
  download: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.selected,
    borderRadius: 14,
  },
  dimmed: { opacity: 0.55 },
  message: {
    paddingVertical: 32,
    textAlign: "center",
    color: colors.mutedText,
    fontSize: 15,
  },
  error: { color: colors.danger },
});
