import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { farmSurfaceColors as colors } from "../../constants/Colors";
import AppDatePicker from "../../app/components/forms/AppDatePicker";
import { farmPageStyles as page } from "../../app/components/FarmPageHeader";
import type { useConsultantSampling } from "../../shared/useConsultantSampling";

function localDateKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function SamplingForm({
  sampling,
  busy,
  error,
}: {
  sampling: ReturnType<typeof useConsultantSampling>;
  busy: boolean;
  error: string;
}) {
  const { tr, ponds, selected, count, invalid } = sampling;
  const { width, fontScale } = useWindowDimensions();
  const stacked = Platform.OS === "ios" || width < 360 || fontScale > 1.2;
  const disabled = busy || !count || invalid;
  return (
    <>
      <ScrollView style={s.compact} contentContainerStyle={s.content}>
        <View style={[s.dates, !stacked && s.row]}>
          <View style={!stacked && s.fill}>
            <AppDatePicker
              label={tr("Start date")}
              value={sampling.from}
              disabled={busy}
              maximumDate={new Date(sampling.to + "T23:59:59")}
              onChange={(date) => sampling.setFrom(localDateKey(date))}
            />
          </View>
          <View style={!stacked && s.fill}>
            <AppDatePicker
              label={tr("End date")}
              value={sampling.to}
              disabled={busy}
              minimumDate={
                sampling.from
                  ? new Date(sampling.from + "T00:00:00")
                  : undefined
              }
              maximumDate={new Date(sampling.today + "T23:59:59")}
              onChange={(date) => sampling.setTo(localDateKey(date))}
            />
          </View>
        </View>
        <View style={s.row}>
          <Text style={[s.title, s.fill]}>
            {tr("{count} of {total} ponds", { count, total: ponds.length })}
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            style={s.toggle}
            onPress={sampling.toggleAll}
          >
            <Text style={s.link}>
              {tr(sampling.all ? "Clear all" : "Select all")}
            </Text>
          </Pressable>
        </View>
        <View style={page.card}>
          {ponds.map((pond, index) => {
            const checked = selected.has(pond.id);
            return (
              <Pressable
                key={pond.id}
                accessibilityRole="checkbox"
                disabled={busy}
                accessibilityState={{ checked, disabled: busy }}
                onPress={() => sampling.toggle(pond.id)}
                style={[s.row, s.pond, index > 0 && s.divider]}
              >
                <Ionicons
                  name={checked ? "checkbox" : "square-outline"}
                  size={22}
                  color="#0F4C75"
                />
                <Text style={[s.pondName, s.fill]}>{pond.name}</Text>
                {!!pond.blockName && (
                  <Text style={s.muted}>{pond.blockName}</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={s.footer}>
        <Text style={s.muted}>
          {tr("Only ponds with weight samples in this period are included.")}
        </Text>
        {!!(error || invalid) && (
          <Text accessibilityRole="alert" style={s.error}>
            {tr(invalid ? "Check the ponds and sampling dates." : error)}
          </Text>
        )}
        <View style={disabled && s.disabled}>
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={() => void sampling.submit()}
            style={[page.primaryButton, s.action]}
          >
            <Ionicons
              name="download-outline"
              size={17}
              color={colors.onPrimary}
            />
            <Text style={page.primaryButtonText}>{tr("Generate PDF")}</Text>
          </Pressable>
        </View>
      </View>
    </>
  );
}
const s = StyleSheet.create({
  fill: { flex: 1 },
  compact: { flexGrow: 0 },
  content: { paddingTop: 16, paddingBottom: 10 },
  dates: { gap: 10, marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 16, fontWeight: "700", color: colors.text },
  toggle: { minHeight: 44, justifyContent: "center", paddingHorizontal: 5 },
  link: { fontSize: 14, color: "#0F4C75", fontWeight: "600" },
  pond: { minHeight: 48, paddingHorizontal: 14, paddingVertical: 10 },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  pondName: { fontSize: 15, fontWeight: "600", color: colors.text },
  muted: {
    color: colors.mutedText,
    fontSize: 13,
    lineHeight: 19,
    flexShrink: 1,
  },
  error: { color: colors.danger, fontSize: 13 },
  footer: { gap: 10, paddingVertical: 10 },
  action: { flexDirection: "row", gap: 7 },
  disabled: { opacity: 0.48 },
});
