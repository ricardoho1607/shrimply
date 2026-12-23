import React, { memo, useCallback, useDeferredValue, useMemo, useState, useRef } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter, useIsFocused } from "expo-router";
import { useLanguage } from "../context/LanguageContext";
import {
  consultantText,
  localizeConsultantAlert,
  localizeConsultantAction,
  labReadingText,
} from "../shared/consultantCopy";
import { useSidebar } from "../context/sidebarContext";
import { useAuth } from "../context/AuthContext";
import { hasFarmPermission } from "../shared/permissions";
import { useMobileConsultants } from "../features/consultants/useMobileConsultants";
import {
  consultantAlerts,
  alertLabel,
  pondBadges,
  recordGaps,
  consultantOverdue,
  overdueReadings,
  reviewCount,
  consultantNumber,
  consultantPondKey as key,
  type ConsultantPond,
  type ConsultantDetail,
  type ConsultantNote,
  type ConsultantScope,
  type ConsultantPermissions,
  type ConsultantTargets,
} from "../shared/consultants";
import {
  labComparison,
  labDate,
  labStatus,
  type ConsultantLabPage,
} from "../shared/consultantLabs";
import { useConsultantSampling } from "../shared/useConsultantSampling";
import { SamplingForm } from "../features/consultants/SamplingForm";
import { exportSamplingReportPDF } from "./services/samplingReportExportService";
import { useConsultantFarms, type FarmTab } from "../shared/useConsultantFarms";
import { farmSurfaceColors as colors } from "../constants/Colors";
import { DetailItem } from "../features/pond-management/DetailItem";
import { styles as dashboard } from "../features/pond-management/pondManagementStyles";
import FarmTopBar from "./components/FarmTopBar";
import FarmCompactFilter from "./components/FarmCompactFilter";
import {
  farmEdgeStyles,
  FARM_HEADER_OVERLAP,
} from "./components/FarmEdgeGradient";
import { FarmTabBar, FarmTabItem } from "./components/FarmTabBar";
import DashboardIcon from "./components/icons/DashboardIcon";
import FarmPageHeader, {
  FarmHeaderButton,
  farmPageStyles,
} from "./components/FarmPageHeader";
import { AppAlert } from "../components/alerts/appAlert";

function useConsultantText() {
  const { currentLanguage: language } = useLanguage();
  return {
    language,
    tr: (key: string, values?: Record<string, string | number>) =>
      consultantText(key, language, values),
  };
}

const consultantTabs = [
  ["Farms", "company-details"],
  ["Attention", "attention"],
  ["Watchlist", "watchlist"],
  ["Follow-ups", "completed-task"],
] as const;
const readings = ["Water", "Growth", "Feeding"] as const;
function SwitchChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      aria-pressed={selected}
      onPress={onPress}
      style={[
        dashboard.cycleSwitcherChip,
        s.chip,
        selected && dashboard.cycleSwitcherChipActive,
      ]}
    >
      <Text
        style={[
          dashboard.cycleSwitcherText,
          selected && dashboard.cycleSwitcherTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}
type Model = ReturnType<typeof useMobileConsultants>;
function Button({
  title,
  onPress,
  disabled,
  primary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[s.button, primary && s.primary, disabled && { opacity: 0.45 }]}
    >
      <Text style={[s.buttonText, primary && { color: "white" }]}>{title}</Text>
    </Pressable>
  );
}
function LabSample({
  samples,
  index,
}: {
  samples: ConsultantLabPage["samples"];
  index: number;
}) {
  const { tr, language } = useConsultantText();
  const [open, setOpen] = useState(index === 0);
  const sample = samples[index];
  const { rows, previous } = labComparison(samples, index, language);
  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={s.between}
      >
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>{tr(sample.type)}</Text>
          <Text style={s.date}>{labDate(sample.sampleDate, language)}</Text>
        </View>
        <Text style={[s.badge, s[sample.status]]}>
          {tr(labStatus[sample.status])}
        </Text>
        <Ionicons
          name={open ? "chevron-down" : "chevron-forward"}
          color={colors.text}
          size={16}
        />
      </Pressable>
      {open && (
        <View style={{ marginTop: 12 }}>
          {sample.alerts.map((alert, i) => (
            <View key={i} style={s.alertItem}>
              <Text style={[s.badge, s[alert.severity]]}>
                {tr(alert.title)}
              </Text>
              {!!alert.action && (
                <Text style={s.body}>
                  {localizeConsultantAction(alert.action, language)}
                </Text>
              )}
            </View>
          ))}
          {rows.length ? (
            <>
              <View style={s.labRow}>
                <Text style={[s.label, s.labName]}>{tr("Test")}</Text>
                <Text style={[s.label, s.labValue]}>{tr("Result")}</Text>
                {!!previous && (
                  <View style={s.labValue}>
                    <Text style={[s.label, s.right]}>{tr("Previous")}</Text>
                    <Text style={[s.date, s.right]}>
                      {labDate(previous, language)}
                    </Text>
                  </View>
                )}
              </View>
              {rows.map((row) => (
                <View key={row.key} style={s.labRow}>
                  <View style={s.labName}>
                    <Text style={s.body}>
                      {labReadingText(row.label, language)}
                    </Text>
                    {!!row.unitLabel && (
                      <Text style={s.date}>
                        {labReadingText(row.unitLabel, language)}
                      </Text>
                    )}
                  </View>
                  <View style={s.labValue}>
                    <Text
                      accessibilityLabel={
                        row.severity
                          ? row.display + " · " + tr(labStatus[row.severity])
                          : undefined
                      }
                      style={[
                        s.label,
                        s.right,
                        row.severity && s[row.severity],
                        row.severity && s.labMark,
                      ]}
                    >
                      {row.display}
                    </Text>
                  </View>
                  {!!previous && (
                    <Text style={[s.body, s.labValue]}>
                      {row.prior ?? tr("N/A")}
                    </Text>
                  )}
                </View>
              ))}
              {!!previous && rows.some((r) => r.prior === null) && (
                <Text style={s.muted}>
                  {tr(
                    "N/A means there is no matching previous reading in the same units and basis.",
                  )}
                </Text>
              )}
            </>
          ) : (
            <Text style={s.muted}>
              {tr("No measurements recorded for this sample.")}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

function LabResults({
  page,
  busy,
  loadMore,
}: {
  page: ConsultantLabPage;
  busy: boolean;
  loadMore: () => void;
}) {
  const { tr } = useConsultantText();
  if (!page.samples.length && !page.nextCursor)
    return (
      <Text style={s.muted}>
        {tr("No confirmed lab results for this cycle.")}
      </Text>
    );
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={s.muted}>{tr("Confirmed samples · Current cycle")}</Text>
      {page.samples.map((_, index) => (
        <LabSample key={index} samples={page.samples} index={index} />
      ))}
      {!!page.nextCursor && (
        <Button
          title={busy ? tr("Loading…") : tr("Load older samples")}
          disabled={busy}
          onPress={loadMore}
        />
      )}
    </View>
  );
}

function Check({
  compact = false,
  label,
  checked,
  onPress,
  disabled,
}: {
  compact?: boolean;
  label: string;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={compact ? s.compareCheck : s.check}
    >
      <Ionicons
        name={checked ? "checkbox" : "square-outline"}
        size={compact ? 18 : 23}
        color="#0F4C75"
      />
      <Text style={compact ? dashboard.pondStatus : s.body}>{label}</Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  onChange,
  multiline,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  disabled?: boolean;
}) {
  return (
    <View style={{ marginVertical: 7 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        editable={!disabled}
        multiline={multiline}
        style={[
          s.input,
          multiline && { minHeight: 85, textAlignVertical: "top" },
        ]}
        autoCapitalize="none"
      />
    </View>
  );
}
function Notes({
  notes,
  uid,
  owner,
  edit,
  standalone = false,
}: {
  standalone?: boolean;
  notes: ConsultantNote[];
  uid?: string;
  owner?: boolean;
  edit: (note: ConsultantNote) => void;
}) {
  const { tr } = useConsultantText();
  return (
    <View>
      {!standalone && <Text style={s.h2}>{tr("Advice & follow-ups")}</Text>}
      {!notes.length && (
        <View style={standalone && dashboard.emptyState}>
          <Text style={standalone ? dashboard.emptySubtitle : s.muted}>
            {tr("No advice in this view yet.")}
          </Text>
        </View>
      )}
      {notes.map((n) => (
        <View style={s.card} key={`${n.companyId}:${n.id}`}>
          <Text style={s.h3}>
            {n.companyName} · {n.pondName || tr("Company advice")}
          </Text>
          <Text style={s.badge}>
            {n.visibility === "draft" ? tr("Private draft") : tr(n.status)}
          </Text>
          <Text style={s.body}>{n.observation}</Text>
          <Text style={s.body}>{n.recommendation}</Text>
          <Text style={s.muted}>
            {n.authorName} ·{" "}
            {n.followUpDate
              ? tr("Follow up {date}", { date: n.followUpDate })
              : tr("No follow-up date")}
          </Text>
          {!!n.outcome && (
            <Text style={s.body}>
              {tr("Outcome:")}
              {n.outcome}
            </Text>
          )}
          {(owner || n.authorId === uid) && (
            <Button title={tr("Edit / follow up")} onPress={() => edit(n)} />
          )}
        </View>
      ))}
    </View>
  );
}
function NoteForm({
  note,
  model,
  close,
  ownerReply,
}: {
  note: Partial<ConsultantNote>;
  model: Model;
  close: () => void;
  ownerReply: boolean;
}) {
  const { tr } = useConsultantText();
  const [observation, setObservation] = useState(note.observation || "");
  const [recommendation, setRecommendation] = useState(
    note.recommendation || "",
  );
  const [date, setDate] = useState(note.followUpDate || "");
  const [status, setStatus] = useState(note.status || "open");
  const [outcome, setOutcome] = useState(note.outcome || "");
  const save = async (visibility: "draft" | "shared") => {
    if (
      await model.saveNote({
        ...note,
        companyId: note.companyId!,
        observation,
        recommendation,
        followUpDate: date || null,
        status,
        outcome,
        visibility,
      })
    )
      close();
  };
  return (
    <View>
      <Text style={s.h2}>
        {note.id ? tr("Follow up on advice") : tr("New advice")}
      </Text>
      <Text style={s.muted}>
        {note.companyName} · {note.pondName || tr("Company advice")}
      </Text>
      <Field
        label={tr("Observation")}
        value={observation}
        onChange={setObservation}
        multiline
        disabled={ownerReply}
      />
      <Field
        label={tr("Recommendation")}
        value={recommendation}
        onChange={setRecommendation}
        multiline
        disabled={ownerReply}
      />
      <Field
        label={tr("Follow-up date (YYYY-MM-DD)")}
        value={date}
        onChange={setDate}
        disabled={ownerReply}
      />
      <Text style={s.label}>{tr("Status")}</Text>
      <View style={s.row}>
        {(["open", "acknowledged", "completed"] as const).map((v) => (
          <Button
            key={v}
            title={tr(v)}
            primary={status === v}
            onPress={() => setStatus(v)}
          />
        ))}
      </View>
      <Field
        label={tr("Outcome / reply")}
        value={outcome}
        onChange={setOutcome}
        multiline
      />
      <Text style={s.muted}>
        {tr(
          "Drafts are private. Shared advice is visible to approved people in this farm.",
        )}
      </Text>
      {note.visibility !== "shared" && (
        <Button
          title={tr("Save draft")}
          disabled={model.busy || !observation || !recommendation}
          onPress={() => void save("draft")}
        />
      )}
      <Button
        title={
          note.visibility === "shared"
            ? tr("Save changes")
            : tr("Share with farm")
        }
        primary
        disabled={model.busy || !observation || !recommendation}
        onPress={() => void save("shared")}
      />
      <Button title={tr("Cancel")} onPress={close} />
    </View>
  );
}
function Access({
  model,
  editNote,
}: {
  model: Model;
  editNote: (note: ConsultantNote) => void;
}) {
  const { tr } = useConsultantText();
  const data = model.management;
  const [email, setEmail] = useState("");
  const [scope, setScope] = useState<ConsultantScope>({
    allPonds: true,
    pondIds: [],
  });
  const [permissions, setPermissions] = useState<ConsultantPermissions>({
    viewFinance: false,
    exportReports: false,
    useOrson: false,
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [targets, setTargets] = useState<Record<string, string> | null>(null);
  const reset = () => {
    setEmail("");
    setEditing(null);
    setRequestId(null);
    setScope({ allPonds: true, pondIds: [] });
    setPermissions({
      viewFinance: false,
      exportReports: false,
      useOrson: false,
    });
  };
  if (!data) return <ActivityIndicator color="#0F4C75" />;
  const targetValues =
    targets ||
    Object.fromEntries(
      Object.entries(data.targets).map(([k, v]) => [
        k,
        v === null ? "" : String(v),
      ]),
    );
  return (
    <View>
      <Text style={s.h2}>
        {tr("Access")} · {data.companyName}
      </Text>
      <Text style={s.muted}>
        {tr(
          "Invitations appear when the consultant signs in with the invited email. They expire after 7 days.",
        )}
      </Text>
      {!editing && !requestId && (
        <Field
          label={tr("Consultant email")}
          value={email}
          onChange={setEmail}
        />
      )}
      <Text style={s.h3}>
        {requestId
          ? tr("Approve request")
          : editing
            ? tr("Edit access")
            : tr("Invite consultant")}
      </Text>
      <Check
        label={tr("All current and future ponds")}
        checked={scope.allPonds}
        onPress={() => setScope({ allPonds: !scope.allPonds, pondIds: [] })}
      />
      {!scope.allPonds && (
        <View>
          <Text style={s.muted}>
            {tr("Future pond records and cycles require a new selection.")}
          </Text>
          {data.ponds.map((p) => (
            <Check
              key={p.id}
              label={p.name}
              checked={scope.pondIds.includes(p.id)}
              onPress={() =>
                setScope((prev) => ({
                  ...prev,
                  pondIds: prev.pondIds.includes(p.id)
                    ? prev.pondIds.filter((id) => id !== p.id)
                    : [...prev.pondIds, p.id],
                }))
              }
            />
          ))}
        </View>
      )}
      {(
        [
          ["viewFinance", tr("View finance assigned to approved ponds")],
          ["exportReports", tr("Export approved operational records")],
          ["useOrson", tr("Use this company’s Orson allowance")],
        ] as const
      ).map(([k, label]) => (
        <Check
          key={k}
          label={label}
          checked={permissions[k]}
          onPress={() => setPermissions((prev) => ({ ...prev, [k]: !prev[k] }))}
        />
      ))}
      <Button
        primary
        title={
          requestId
            ? tr("Approve access")
            : editing
              ? tr("Save access")
              : tr("Create invitation")
        }
        disabled={model.busy || (!scope.allPonds && !scope.pondIds.length)}
        onPress={() =>
          void model
            .mutate(
              requestId ? "approve" : editing ? "updateAccess" : "invite",
              {
                companyId: data.companyId,
                scope,
                permissions,
                ...(requestId
                  ? { invitationId: requestId }
                  : editing
                    ? { consultantId: editing }
                    : { email }),
              },
            )
            .then((ok) => {
              if (ok) reset();
            })
        }
      />
      {(editing || requestId) && (
        <Button title={tr("Cancel edit")} onPress={reset} />
      )}
      <Text style={s.h2}>{tr("Current consultants")}</Text>
      {data.grants
        .filter((g) => g.status === "active")
        .map((g) => (
          <View style={s.card} key={g.id}>
            <Text style={s.h3}>{g.consultantName}</Text>
            <Text style={s.muted}>
              {g.allPonds
                ? tr("All current and future ponds")
                : tr("{count} pond records", { count: g.pondIds.length })}
            </Text>
            <View style={s.row}>
              <Button
                title={tr("Edit access")}
                onPress={() => {
                  setEditing(g.consultantId);
                  setRequestId(null);
                  setScope({ allPonds: g.allPonds, pondIds: g.pondIds });
                  setPermissions(g.permissions);
                }}
              />
              <Button
                title={tr("Revoke")}
                disabled={model.busy}
                onPress={() =>
                  AppAlert.alert(
                    tr("Revoke consultant access?"),
                    tr(
                      "This consultant will no longer be able to load this company’s data.",
                    ),
                    [
                      { text: tr("Cancel"), style: "cancel" },
                      {
                        text: tr("Revoke"),
                        style: "destructive",
                        onPress: () =>
                          void model.mutate("revoke", {
                            companyId: data.companyId,
                            consultantId: g.consultantId,
                          }),
                      },
                    ],
                  )
                }
              />
            </View>
          </View>
        ))}
      <Text style={s.h2}>{tr("Invitations and requests")}</Text>
      {data.invitations.map((i) => (
        <View key={i.id} style={s.card}>
          <Text style={s.body}>
            {i.email} · {tr(i.status)}
          </Text>
          {i.status === "requested" && (
            <Button
              title={tr("Choose access")}
              onPress={() => {
                reset();
                setRequestId(i.id);
              }}
            />
          )}
          <Button
            title={
              i.status === "requested" ? tr("Decline") : tr("Cancel invitation")
            }
            disabled={model.busy}
            onPress={() => void model.mutate("decline", { invitationId: i.id })}
          />
        </View>
      ))}
      <Text style={s.h2}>{tr("Farm review targets")}</Text>
      <Text style={s.muted}>
        {tr(
          "These optional targets add checks to the standard pond warnings. Leave them blank to use the standard checks alone.",
        )}
      </Text>
      {(
        [
          ["oxygenMin", tr("Minimum oxygen (mg/L)")],
          ["phMin", tr("Minimum pH")],
          ["phMax", tr("Maximum pH")],
          ["overdueDays", tr("Days before records are overdue")],
        ] as const
      ).map(([k, label]) => (
        <Field
          key={k}
          label={label}
          value={targetValues[k]}
          onChange={(v) => setTargets({ ...targetValues, [k]: v })}
        />
      ))}
      <Button
        title={tr("Save targets")}
        disabled={model.busy}
        onPress={() =>
          void model
            .mutate("targets", {
              companyId: data.companyId,
              targets: Object.fromEntries(
                Object.entries(targetValues).map(([k, v]) => [
                  k,
                  v.trim() === "" ? null : Number(v),
                ]),
              ) as ConsultantTargets,
            })
            .then((ok) => {
              if (ok) setTargets(null);
            })
        }
      />
      <Notes notes={data.notes} owner edit={editNote} />
    </View>
  );
}

type FarmCardData = ReturnType<typeof useConsultantFarms>["farms"][number];
type ConsultantPondWithCompany = ReturnType<typeof useConsultantFarms>["ponds"][number];

const formatConsultantNumber = (
  language: Parameters<typeof consultantText>[1],
  value: number | null,
  unit = "",
) =>
  value == null || !Number.isFinite(value)
    ? consultantText("Missing", language)
    : consultantNumber(
        value,
        unit === " g/day" ? " " + consultantText("g/day", language) : unit,
      );

const buildPondReadouts = (
  p: ConsultantPond,
  lens: "Water" | "Growth" | "Feeding",
  language: Parameters<typeof consultantText>[1],
): [string, string, string | null][] => {
  const tr = (k: string, values?: Record<string, string | number>) =>
    consultantText(k, language, values);
  const num = (v: number | null, unit = "") =>
    formatConsultantNumber(language, v, unit);
  return lens === "Water"
    ? [
        [tr("Oxygen"), num(p.oxygen.value, " mg/L"), p.oxygen.date],
        ["pH", num(p.ph.value), p.ph.date],
        [
          tr("Temperature"),
          num(p.temperature.value, " °C"),
          p.temperature.date,
        ],
        [tr("Salinity"), num(p.salinity.value, " ppt"), p.salinity.date],
      ]
    : lens === "Growth"
      ? [
          [tr("Weight"), num(p.weight.value, " g"), p.weight.date],
          [tr("Growth"), num(p.growth, " g/day"), p.weight.date],
          [tr("Est. survival"), num(p.survival, "%"), p.weight.date],
          [tr("Est. biomass"), num(p.biomass, " kg"), p.weight.date],
        ]
      : [
          [tr("Daily feed"), num(p.feed.value, " kg"), p.feed.date],
          [
            tr("Response"),
            tr(p.feedingResponse || "Missing"),
            p.feedingResponseDate,
          ],
          [tr("Est. FCR"), num(p.fcr), p.weight.date],
          [tr("Culture day"), num(p.cultureDay), p.farmDate],
        ];
};

const CompactFlags = memo(function CompactFlags({
  pond,
  language,
}: {
  pond: ConsultantPond;
  language: Parameters<typeof consultantText>[1];
}) {
  const tr = (k: string, values?: Record<string, string | number>) =>
    consultantText(k, language, values);
  const overdue = overdueReadings(pond);
  const gaps = recordGaps(pond);
  const { visible, more } = pondBadges(pond);
  return (
    <View style={s.cardFlags}>
      {visible.map((alert, i) => (
        <Text key={alert.code + i} style={[s.cardFlag, s[alert.severity]]}>
          {tr(alert.title)}
        </Text>
      ))}
      {more > 0 && (
        <Text style={dashboard.pondStatus}>
          {tr("+{count} more", { count: more })}
        </Text>
      )}
      {!!overdue.length && <Text style={s.alertCount}>{tr("Overdue")}</Text>}
      {!!gaps.length && (
        <Text style={[s.cardFlag, s.records]}>{tr("Check data")}</Text>
      )}
      {!visible.length && !overdue.length && !gaps.length && (
        <Text style={dashboard.pondMeta}>{tr("No flags")}</Text>
      )}
    </View>
  );
});

const FarmCard = memo(function FarmCard({
  client,
  language,
  onSelectFarm,
}: {
  client: FarmCardData;
  language: Parameters<typeof consultantText>[1];
  onSelectFarm: (companyId: string) => void;
}) {
  const tr = (k: string, values?: Record<string, string | number>) =>
    consultantText(k, language, values);
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={!!client.error}
      onPress={() => onSelectFarm(client.companyId)}
      style={dashboard.pondCard}
    >
      <View style={s.farmHeader}>
        <View style={s.farmIcon}>
          <DashboardIcon name="company-details" size={22} />
        </View>
        <View style={dashboard.pondTitleGroup}>
          <Text style={s.farmName}>{client.companyName}</Text>
          <Text style={dashboard.pondMeta}>
            {client.active} {client.active === 1 ? tr("pond") : tr("ponds")}
            {client.blocks
              ? " · " +
                client.blocks +
                (" " + tr(client.blocks === 1 ? "block" : "blocks"))
              : ""}
          </Text>
          {client.error ? (
            <Text style={s.alertCount}>{tr("Unavailable")}</Text>
          ) : (
            <View style={s.farmAlerts}>
              {!!client.review && (
                <Text style={s.alertCount}>
                  {tr("{count} to review", { count: client.review })}
                </Text>
              )}
              {!!client.overdue && (
                <Text style={s.overdueCount}>
                  {tr("{count} overdue", { count: client.overdue })}
                </Text>
              )}
              {!client.review && !client.overdue && (
                <Text style={dashboard.pondStatus}>
                  {client.active ? tr("No flags") : tr("No active ponds")}
                </Text>
              )}
            </View>
          )}
        </View>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.secondaryText}
        />
      </View>
    </TouchableOpacity>
  );
});

const PondCard = memo(function PondCard({
  pond,
  lens,
  language,
  showCompanyName,
  pinned,
  selected,
  compareDisabled,
  busy,
  fourAcross,
  onOpen,
  onTogglePin,
  onToggleCompare,
}: {
  pond: ConsultantPondWithCompany;
  lens: "Water" | "Growth" | "Feeding";
  language: Parameters<typeof consultantText>[1];
  showCompanyName: boolean;
  pinned: boolean;
  selected: boolean;
  compareDisabled: boolean;
  busy: boolean;
  fourAcross: boolean;
  onOpen: (companyId: string, pondId: string) => void;
  onTogglePin: (companyId: string, pondId: string, nextPinned: boolean) => void;
  onToggleCompare: (pondKey: string) => void;
}) {
  const tr = (k: string, values?: Record<string, string | number>) =>
    consultantText(k, language, values);
  const pondKey = key(pond.companyId, pond.id);
  const items = buildPondReadouts(pond, lens, language);
  const date = items[0][2];
  const sharedDate =
    date && items.every((item) => item[2] === date) ? date : null;
  const location = [showCompanyName && pond.companyName, pond.blockName]
    .filter(Boolean)
    .join(" · ");
  const rows = fourAcross ? [items] : [items.slice(0, 2), items.slice(2)];
  const handleOpen = () => onOpen(pond.companyId, pond.id);

  return (
    <View style={dashboard.pondCard}>
      <TouchableOpacity
        accessibilityRole="button"
        disabled={busy}
        onPress={handleOpen}
      >
        <View style={[dashboard.pondHeader, dashboard.pondHeaderOneAction]}>
          <Text style={dashboard.pondName} numberOfLines={1}>
            {pond.name}
          </Text>
          <View style={dashboard.pondTitleGroup}>
            <Text style={[dashboard.pondStatus, dashboard.pondStatusActive]}>
              {tr("Day")} {formatConsultantNumber(language, pond.cultureDay)}
              {!!location && " · " + location}
            </Text>
            {!!sharedDate && (
              <Text style={dashboard.pondMeta}>
                {labDate(sharedDate, language)}
              </Text>
            )}
          </View>
        </View>
        <View style={dashboard.pondDetails}>
          {rows.map((row) => (
            <View
              key={row[0][0]}
              style={[dashboard.detailRow, s.cardReadings]}
            >
              {row.map(([label, value, rowDate]) => (
                <DetailItem
                  key={label}
                  label={label}
                  value={value}
                  meta={sharedDate ? undefined : rowDate || tr("No record")}
                />
              ))}
            </View>
          ))}
        </View>
      </TouchableOpacity>
      <View style={dashboard.pondActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr(pinned ? "Unpin {name}" : "Pin {name}", {
            name: pond.name,
          })}
          accessibilityState={{ selected: pinned }}
          disabled={busy}
          onPress={() => onTogglePin(pond.companyId, pond.id, !pinned)}
          style={dashboard.pondAction}
        >
          <Ionicons
            name={pinned ? "star" : "star-outline"}
            size={21}
            color={colors.text}
          />
        </Pressable>
      </View>
      <View style={[dashboard.pondFooter, s.pondActions]}>
        <Check
          compact
          label={tr("Compare")}
          checked={selected}
          disabled={compareDisabled}
          onPress={() => onToggleCompare(pondKey)}
        />
        <TouchableOpacity
          accessibilityRole="button"
          disabled={busy}
          onPress={handleOpen}
          accessibilityHint={tr("View pond")}
          style={s.viewPond}
        >
          <CompactFlags pond={pond} language={language} />
          <Ionicons
            name="chevron-forward"
            size={16}
            color={colors.secondaryText}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function ConsultantsScreen() {
  const { user } = useAuth();
  return <ConsultantSession key={user?.uid || "signed-out"} />;
}
function ConsultantSession() {
  const { tr, language } = useConsultantText();
  const { user, company } = useAuth();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const [tabHeight, setTabHeight] = useState(0);
  const router = useRouter();
  const number = (value: number | null, unit = "") =>
    value == null || !Number.isFinite(value)
      ? tr("Missing")
      : consultantNumber(value, unit === " g/day" ? " " + tr("g/day") : unit);
  const model = useMobileConsultants();
  const { call } = model;
  const browse = useConsultantFarms(model, language);
  const {
    tab,
    farm,
    farms,
    clients,
    ponds,
    blocks,
    block,
    lens,
    setLens,
    visible: filtered,
  } = browse;
  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);
  const deferredSearchTerm = deferredSearch.trim().toLowerCase();
  const visibleFarms = useMemo(
    () =>
      deferredSearchTerm
        ? farms.filter((c) =>
            c.companyName.toLowerCase().includes(deferredSearchTerm),
          )
        : farms,
    [farms, deferredSearchTerm],
  );
  const visiblePonds = useMemo(
    () =>
      deferredSearchTerm
        ? filtered.filter((p) =>
            `${p.companyName} ${p.blockName || ""} ${p.name}`
              .toLowerCase()
              .includes(deferredSearchTerm),
          )
        : filtered,
    [filtered, deferredSearchTerm],
  );
  const visibleFollowUpNotes = useMemo(
    () =>
      clients
        .flatMap((c) => c.notes)
        .filter((n) =>
          `${n.companyName} ${n.pondName || ""}`
            .toLowerCase()
            .includes(deferredSearchTerm),
        )
        .sort((a, b) =>
          (a.followUpDate || "9999").localeCompare(b.followUpDate || "9999"),
        ),
    [clients, deferredSearchTerm],
  );
  const sampling = useConsultantSampling(
    model,
    farm,
    language,
    user?.name,
    (report) => exportSamplingReportPDF(report, language),
  );
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const navigate = useCallback((next: FarmTab, id = "") => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    setSearchInput("");
    browse.navigate(next, id);
    setConnect(false);
    model.closeManagement();
  }, [browse.navigate, model.closeManagement]);
  const farmList = tab === "Farms" && !farm;
  const showBack = !!farm || tab === "Access" || user?.role !== "consultant";
  const addBottom = Math.max(tabHeight + 12, 30);
  const pondView = !!farm || tab === "Attention" || tab === "Watchlist";
  const [selected, setSelected] = useState<string[]>([]);
  const [compare, setCompare] = useState<{
    uid: string;
    details: ConsultantDetail[];
  } | null>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const [alignment, setAlignment] = useState<"date" | "cultureDay">(
    "cultureDay",
  );
  const [metric, setMetric] = useState<"weight" | "oxygen" | "feed">("weight");
  const [note, setNote] = useState<Partial<ConsultantNote> | null>(null);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [connect, setConnect] = useState(false);
  const focused = useIsFocused();
  const { sidebarVisible } = useSidebar();
  const backToFarms = React.useEffectEvent(() => {
    if (connect) setConnect(false);
    else navigate("Farms");
    return true;
  });
  React.useEffect(() => {
    if (
      Platform.OS !== "android" ||
      !focused ||
      sidebarVisible ||
      (farmList && !connect)
    )
      return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      backToFarms(),
    );
    return () => subscription.remove();
  }, [focused, sidebarVisible, farmList, connect]);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ id: string; name: string }[]>([]);
  const [extraError, setExtraError] = useState("");
  const selections = ponds.filter((p) =>
    selected.includes(key(p.companyId, p.id)),
  );
  const details =
    compare && compare.uid === user?.uid
      ? compare.details.filter((d) =>
          selections.some(
            (p) => p.companyId === d.pond.companyId && p.id === d.pond.id,
          ),
        )
      : [];
  const currentClient = clients.find(
    (c) => c.companyId === model.detail?.pond.companyId,
  );
  const noteAllowed =
    !!note &&
    (clients.some(
      (c) =>
        c.companyId === note.companyId &&
        !c.error &&
        (note.pondId
          ? c.ponds.some((p) => p.id === note.pondId)
          : c.scope.allPonds),
    ) ||
      model.management?.companyId === note.companyId);
  const canManage =
    !!company?.id && hasFarmPermission(user, "manageTeam", company?.ownerId);
  const readouts = useCallback(
    (p: ConsultantPond): [string, string, string | null][] =>
      buildPondReadouts(p, lens, language),
    [lens, language],
  );
  const lenses = (detail = false) => (
    <FarmCompactFilter<typeof lens | "Lab results">
      value={detail && model.labs ? "Lab results" : lens}
      options={[
        ...readings.map((value) => ({
          value,
          label: tr(value),
          disabled: detail && model.labLoading,
        })),
        ...(detail
          ? [
              {
                value: "Lab results" as const,
                label:
                  model.labLoading && !model.labs
                    ? tr("Loading…")
                    : tr("Lab results"),
                disabled: model.busy,
              },
            ]
          : []),
      ]}
      onChange={(value) => {
        if (value === "Lab results") {
          if (!model.labs) void model.loadLabs();
        } else {
          if (detail) model.closeLabs();
          setLens(value);
        }
      }}
    />
  );
  const recapAlerts = new Map(
    (browse.recap && block ? block.ponds : []).flatMap((pond) =>
      consultantAlerts(pond).map((alert) => [alert.action, alert] as const),
    ),
  );
  const flags = (p: ConsultantPond, expanded = false) => {
    const overdue = overdueReadings(p);
    const gaps = recordGaps(p);
    if (!expanded) {
      const { visible, more } = pondBadges(p);
      return (
        <View style={s.cardFlags}>
          {visible.map((alert, i) => (
            <Text key={alert.code + i} style={[s.cardFlag, s[alert.severity]]}>
              {tr(alert.title)}
            </Text>
          ))}
          {more > 0 && (
            <Text style={dashboard.pondStatus}>
              {tr("+{count} more", { count: more })}
            </Text>
          )}
          {!!overdue.length && (
            <Text style={s.alertCount}>{tr("Overdue")}</Text>
          )}
          {!!gaps.length && (
            <Text style={[s.cardFlag, s.records]}>{tr("Check data")}</Text>
          )}
          {!visible.length && !overdue.length && !gaps.length && (
            <Text style={dashboard.pondMeta}>{tr("No flags")}</Text>
          )}
        </View>
      );
    }
    return (
      <>
        {pondBadges(p).all.map((alert, i) => (
          <View key={alert.code + i} style={s.alertItem}>
            <Text style={[s.badge, s[alert.severity]]}>
              {tr(alertLabel(alert.severity))} · {tr(alert.title)}
            </Text>
            {!!alert.date && <Text style={s.muted}>{alert.date}</Text>}
            {alert.findings.some((a) => a.detail) && (
              <Text style={s.body}>
                {alert.findings
                  .filter((a) => a.detail)
                  .map((a) => localizeConsultantAlert(a, language))
                  .join(" ")}
              </Text>
            )}
            <Text style={s.body}>
              {[
                ...new Set(
                  alert.findings.map((a) =>
                    localizeConsultantAction(a.action, language, a),
                  ),
                ),
              ].join(" ")}
            </Text>
          </View>
        ))}
        {!!overdue.length && (
          <Text style={s.muted}>
            {tr("Overdue")} · {overdue.map((v) => tr(v)).join(", ")}
          </Text>
        )}
        {!!gaps.length && (
          <Text style={s.muted}>
            {tr("Check data")} · {gaps.map((v) => tr(v)).join(", ")}
          </Text>
        )}
      </>
    );
  };
  const metrics = (p: ConsultantPond) => (
    <View style={s.readings}>
      {readouts(p).map(([label, value, date]) => (
        <View key={label} style={s.metric}>
          <Text style={dashboard.detailLabel}>{label}</Text>
          <Text style={dashboard.detailValue}>{value}</Text>
          <Text style={dashboard.pondMeta}>{date || tr("No record")}</Text>
        </View>
      ))}
    </View>
  );
  const fourAcross = (width - 64) / fontScale >= 320;
  const pinnedSet = useMemo(
    () => new Set(model.workspace?.pins || []),
    [model.workspace?.pins],
  );
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const handleSelectFarm = useCallback(
    (companyId: string) => navigate("Farms", companyId),
    [navigate],
  );
  const handleOpenPond = useCallback(
    (companyId: string, pondId: string) => {
      setQuestion("");
      setAsking(false);
      void model.openPond(companyId, pondId);
    },
    [model.openPond],
  );
  const handleTogglePin = useCallback(
    (companyId: string, pondId: string, pinned: boolean) => {
      void model.mutate("pin", { companyId, pondId, pinned });
    },
    [model.mutate],
  );
  const handleToggleCompare = useCallback((pondKey: string) => {
    setSelected((prev) =>
      prev.includes(pondKey)
        ? prev.filter((x) => x !== pondKey)
        : [...prev, pondKey],
    );
    setCompare(null);
  }, []);
  const closeSheet = () => {
    setNote(null);
    setCompare(null);
    model.closeDetail();
  };
  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <FarmTopBar
        title={farm ? undefined : farmList ? tr("My farms") : tr(tab)}
        left={
          showBack ? (
            <FarmHeaderButton
              icon="arrow-back"
              label={farm || tab !== "Farms" ? tr("All farms") : tr("Back")}
              onPress={() => {
                if (farm || tab !== "Farms") navigate("Farms");
                else if (router.canGoBack()) router.back();
                else router.replace("/");
              }}
            />
          ) : undefined
        }
        right={
          <FarmHeaderButton
            icon="refresh-outline"
            label={tr("Refresh farms")}
            disabled={model.loading || model.busy}
            onPress={() => {
              setCompare(null);
              void model.refresh();
            }}
          />
        }
      >
        {farm && (
          <View style={dashboard.cycleControl}>
            <Text
              accessibilityRole="header"
              style={dashboard.cycleControlTitle}
              numberOfLines={1}
            >
              {farm.companyName}
            </Text>
            <Text style={dashboard.cycleControlMeta} numberOfLines={1}>
              {(block && !block.key ? tr("Unassigned") : block?.name) ||
                (farm.scope.allPonds ? tr("All ponds") : tr("Selected ponds"))}
            </Text>
          </View>
        )}
      </FarmTopBar>
      <ScrollView
        ref={scroll}
        style={farmEdgeStyles.underHeaderScroll}
        contentContainerStyle={[
          dashboard.scrollContent,
          {
            paddingTop: FARM_HEADER_OVERLAP + 12,
            paddingBottom:
              farmList && !connect ? addBottom + 70 : tabHeight + 16,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {!!(model.error || extraError) && (
          <Text accessibilityRole="alert" style={s.error}>
            {tr(model.error || extraError)}
          </Text>
        )}
        {farmList && canManage && (
          <Button
            title={tr("Manage access")}
            onPress={() => {
              navigate("Access");
              void model.openManagement(company!.id);
            }}
          />
        )}
        {connect && (
          <View style={s.card}>
            <View style={s.between}>
              <Text style={s.h3}>{tr("Connect a client")}</Text>
              <FarmHeaderButton
                icon="close"
                label={tr("Close")}
                onPress={() => setConnect(false)}
              />
            </View>
            <Text style={s.muted}>
              {tr(
                "Ask the owner to invite your email, or search using the start of the company name with its original capital letters.",
              )}
            </Text>
            <Field
              label={tr("Company name")}
              value={query}
              onChange={setQuery}
            />
            <Button
              title={tr("Find company")}
              disabled={compareBusy}
              onPress={async () => {
                setCompareBusy(true);
                setExtraError("");
                try {
                  const result = await call<{ companies: typeof found }>(
                    "search",
                    { search: query },
                  );
                  setFound(result.companies);
                  if (!result.companies.length)
                    setExtraError("No matching companies found.");
                } catch (e) {
                  setExtraError(
                    e instanceof Error ? e.message : "Search failed.",
                  );
                } finally {
                  setCompareBusy(false);
                }
              }}
            />
            {found.map((c) => (
              <View key={c.id}>
                <Text style={s.h3}>{c.name}</Text>
                <Button
                  title={tr("Request access")}
                  disabled={model.busy}
                  onPress={() =>
                    void model
                      .mutate("request", { companyId: c.id })
                      .then((ok) => {
                        if (ok)
                          setFound((prev) => prev.filter((v) => v.id !== c.id));
                      })
                  }
                />
              </View>
            ))}
          </View>
        )}
        {model.workspace?.invitations.map((i) => (
          <View key={i.id} style={s.card}>
            <Text style={s.h3}>{i.companyName}</Text>
            <Text style={s.body}>
              {i.status === "requested"
                ? tr("Waiting for approval")
                : i.allPonds
                  ? tr("Invitation: all current and future ponds")
                  : tr("Invitation for {count} pond records", {
                      count: i.pondIds.length,
                    })}
            </Text>
            <Text style={s.muted}>
              {tr("Finance")} {i.permissions.viewFinance ? tr("on") : tr("off")}{" "}
              · {tr("Exports")}{" "}
              {i.permissions.exportReports ? tr("on") : tr("off")} · {"Orson"}{" "}
              {i.permissions.useOrson ? tr("on") : tr("off")}
            </Text>
            {i.status === "invited" && (
              <Button
                title={tr("Accept invitation")}
                primary
                disabled={model.busy}
                onPress={() =>
                  void model.mutate("accept", { invitationId: i.id })
                }
              />
            )}
            <Button
              title={
                i.status === "requested"
                  ? tr("Withdraw request")
                  : tr("Decline")
              }
              disabled={model.busy}
              onPress={() =>
                void model.mutate("decline", { invitationId: i.id })
              }
            />
          </View>
        ))}
        {tab === "Access" ? (
          <Access model={model} editNote={setNote} />
        ) : (
          <>
            {clients.some((c) => c.error) && (
              <Text style={s.error}>
                {tr(
                  "Some farm data could not be loaded. Refresh to try again.",
                )}
              </Text>
            )}
            <View style={s.controls}>
              {user?.role !== "consultant" &&
                farm?.permissions.exportReports &&
                !!sampling.ponds.length && (
                  <Pressable
                    style={[s.button, { flexDirection: "row", gap: 8 }]}
                    accessibilityRole="button"
                    disabled={model.busy}
                    onPress={sampling.open}
                  >
                    <Ionicons
                      name="download-outline"
                      size={18}
                      color="#0F4C75"
                    />
                    <Text style={s.buttonText}>{tr("Sampling PDF")}</Text>
                  </Pressable>
                )}
              {farm && (blocks.length > 1 || block?.key) && (
                <View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.chips}
                  >
                    {blocks.length > 1 && (
                      <SwitchChip
                        label={tr("All ponds")}
                        selected={!block}
                        onPress={() => {
                          setSearchInput("");
                          browse.selectBlock();
                        }}
                      />
                    )}
                    {blocks.map((b) => (
                      <SwitchChip
                        key={b.key || "unassigned"}
                        label={
                          (b.key ? b.name : tr("Unassigned")) +
                          " · " +
                          b.ponds.length +
                          (reviewCount(b.ponds)
                            ? " • " + tr("Review")
                            : b.ponds.some(consultantOverdue)
                              ? " • " + tr("Overdue")
                              : "")
                        }
                        selected={block === b}
                        onPress={() => {
                          setSearchInput("");
                          browse.selectBlock(b.key);
                        }}
                      />
                    ))}
                  </ScrollView>
                  <View style={s.row}>
                    {block?.key && farm.permissions.useOrson && (
                      <Button
                        title={tr(browse.recapLabel)}
                        primary
                        disabled={browse.recapDisabled}
                        onPress={() => void browse.openRecap()}
                      />
                    )}
                    {!!browse.recapHint && (
                      <Text style={s.muted}>{tr(browse.recapHint)}</Text>
                    )}
                  </View>
                </View>
              )}
              {!!clients.length && (
                <View style={s.search}>
                  <Ionicons
                    name="search-outline"
                    size={18}
                    color={colors.mutedText}
                  />
                  <TextInput
                    style={s.searchField}
                    accessibilityLabel={tr("Search workspace")}
                    placeholder={
                      farmList
                        ? tr("Find a farm…")
                        : tab === "Follow-ups"
                          ? tr("Find a farm or pond…")
                          : tr("Find a pond…")
                    }
                    placeholderTextColor={colors.mutedText}
                    value={searchInput}
                    onChangeText={setSearchInput}
                  />
                  {!!searchInput && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={tr("Clear search")}
                      hitSlop={10}
                      onPress={() => setSearchInput("")}
                    >
                      <Ionicons
                        name="close-circle"
                        size={20}
                        color={colors.mutedText}
                      />
                    </Pressable>
                  )}
                </View>
              )}
              {pondView && lenses()}
            </View>
            {selections.length > 0 && (
              <View style={s.card}>
                <Text style={s.body}>
                  {tr("{count} of 2 comparison ponds selected", {
                    count: selections.length,
                  })}
                </Text>
                <View style={s.row}>
                  <Button
                    title={compareBusy ? tr("Loading…") : tr("Compare ponds")}
                    disabled={selections.length !== 2 || compareBusy}
                    onPress={async () => {
                      setCompareBusy(true);
                      setExtraError("");
                      try {
                        const values = await Promise.all(
                          selections.map((p) =>
                            call<ConsultantDetail>("detail", {
                              companyId: p.companyId,
                              pondId: p.id,
                            }),
                          ),
                        );
                        setCompare({ uid: user!.uid, details: values });
                      } catch (e) {
                        setExtraError(
                          e instanceof Error ? e.message : "Comparison failed.",
                        );
                        setCompare(null);
                      } finally {
                        setCompareBusy(false);
                      }
                    }}
                  />
                  <Button
                    title={tr("Clear")}
                    onPress={() => {
                      setSelected([]);
                      setCompare(null);
                    }}
                  />
                </View>
              </View>
            )}
            {farmList && !!clients.length && (
              <>
                {visibleFarms.map((c) => (
                  <FarmCard
                    key={c.companyId}
                    client={c}
                    language={language}
                    onSelectFarm={handleSelectFarm}
                  />
                ))}
                {!visibleFarms.length && (
                  <Text style={s.muted}>
                    {tr("No farms match your search.")}
                  </Text>
                )}
              </>
            )}
            {pondView && !!model.workspace && (
              <>
                {visiblePonds.map((p) => {
                  const pondKey = key(p.companyId, p.id);
                  const isSelected = selectedSet.has(pondKey);
                  return (
                    <PondCard
                      key={pondKey}
                      pond={p}
                      lens={lens}
                      language={language}
                      showCompanyName={!farm}
                      pinned={pinnedSet.has(pondKey)}
                      selected={isSelected}
                      compareDisabled={!isSelected && selections.length >= 2}
                      busy={model.busy}
                      fourAcross={fourAcross}
                      onOpen={handleOpenPond}
                      onTogglePin={handleTogglePin}
                      onToggleCompare={handleToggleCompare}
                    />
                  );
                })}
                {!visiblePonds.length && !!clients.length && (
                  <View style={dashboard.emptyState}>
                    <Text style={dashboard.emptySubtitle}>
                      {deferredSearchTerm
                        ? tr("No ponds match your search.")
                        : tab === "Watchlist"
                          ? tr("Star a pond to keep it here.")
                          : tab === "Attention"
                            ? tr(
                                "No review flags or overdue records on this page.",
                              )
                            : tr("No approved active ponds.")}
                    </Text>
                  </View>
                )}
                {!!visiblePonds.length && (
                  <Text style={s.muted}>
                    {tr(
                      "Flags include pond warnings, lab results, performance and farm targets. Overdue means oxygen, pH or feed records are missing or late.",
                    )}
                  </Text>
                )}
                {farm?.scope.allPonds && (
                  <Button
                    title={tr("Add farm advice")}
                    onPress={() =>
                      setNote({
                        companyId: farm.companyId,
                        companyName: farm.companyName,
                        pondId: null,
                      })
                    }
                  />
                )}
              </>
            )}
            {tab === "Follow-ups" && !!clients.length && (
              <Notes
                standalone
                notes={visibleFollowUpNotes}
                uid={user?.uid}
                edit={setNote}
              />
            )}
            {model.loading && <ActivityIndicator color="#0F4C75" />}
            {model.workspace && !clients.length && (
              <View style={s.card}>
                <Text style={s.h2}>
                  {tr("Your client workspace starts here")}
                </Text>
                <Text style={s.body}>
                  {tr(
                    "Accept an invitation or tap + on Farms to request access.",
                  )}
                </Text>
              </View>
            )}
            <View style={s.row}>
              {!farm && model.paged && (
                <Button
                  title={tr("First page")}
                  disabled={model.loading}
                  onPress={() => void model.refresh(undefined, true)}
                />
              )}
              {!farm && model.workspace?.nextCursor && (
                <Button
                  title={tr("Next clients")}
                  disabled={model.loading}
                  onPress={() =>
                    void model.refresh(model.workspace!.nextCursor!, true)
                  }
                />
              )}
            </View>
          </>
        )}
      </ScrollView>
      {farmList && !connect && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={tr("Connect farm")}
          style={[dashboard.floatingButton, { bottom: addBottom }]}
          onPress={() => {
            setConnect(true);
            scroll.current?.scrollTo({ y: 0, animated: true });
          }}
        >
          <Ionicons name="add" size={28} color={colors.onPrimary} />
        </TouchableOpacity>
      )}
      <FarmTabBar
        insets={{ ...insets, left: 0, right: 0 }}
        onHeightChange={setTabHeight}
      >
        {consultantTabs.map(([name, icon]) => (
          <FarmTabItem
            key={name}
            focused={tab === name}
            label={tr(name)}
            icon={({ color, size }) => (
              <DashboardIcon name={icon} size={size} color={color} />
            )}
            onPress={() => {
              if (name !== tab || farm || connect) navigate(name);
              else scroll.current?.scrollTo({ y: 0, animated: true });
            }}
          />
        ))}
      </FarmTabBar>
      {sampling.visible && farm && (
        <Modal
          transparent
          animationType="fade"
          onRequestClose={() => {
            if (!model.busy) sampling.close();
          }}
        >
          <View style={s.recapOverlay}>
            <View
              style={[s.recap, { maxHeight: "88%" }]}
              accessibilityViewIsModal
            >
              <View style={s.between}>
                <View style={{ flex: 1 }}>
                  <Text accessibilityRole="header" style={s.h3}>
                    {tr("Sampling report")}
                  </Text>
                  <Text style={s.muted}>{farm.companyName}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr("Close")}
                  disabled={model.busy}
                  onPress={sampling.close}
                  hitSlop={12}
                >
                  <Ionicons name="close" size={24} color="#0d2137" />
                </Pressable>
              </View>
              <SamplingForm
                sampling={sampling}
                busy={model.busy}
                error={model.error}
              />
            </View>
          </View>
        </Modal>
      )}
      {browse.recap !== null && farm && block && (
        <Modal
          transparent
          animationType="fade"
          onRequestClose={browse.closeRecap}
        >
          <View style={s.recapOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              accessible={false}
              onPress={browse.closeRecap}
            />
            <View style={s.recap} accessibilityViewIsModal>
              <View style={s.between}>
                <View style={{ flex: 1 }}>
                  <Text accessibilityRole="header" style={s.h3}>
                    {tr("Orson recap")}
                  </Text>
                  <Text style={s.muted}>
                    {farm.companyName} · {block.name}
                  </Text>
                </View>
                <FarmHeaderButton
                  label={tr("Close recap")}
                  icon="close"
                  onPress={browse.closeRecap}
                />
              </View>
              <ScrollView style={s.recapBody}>
                <Text
                  selectable
                  accessibilityLiveRegion="polite"
                  style={s.body}
                >
                  {browse.recap || tr("Reviewing this block’s ponds…")}
                </Text>
                {browse.recapActions.length > 0 && (
                  <View style={s.alertItem}>
                    <Text style={s.h3} accessibilityRole="header">
                      {tr("Next actions")}
                    </Text>
                    {browse.recapActions.map(
                      ({ ponds, action, severity }, index) => (
                        <View key={index} style={s.alertItem}>
                          <Text style={[s.badge, s[severity]]}>
                            {ponds.join(", ")} · {tr(alertLabel(severity))}
                          </Text>
                          <Text selectable style={s.body}>
                            {localizeConsultantAction(
                              action,
                              language,
                              recapAlerts.get(action),
                            )}
                          </Text>
                        </View>
                      ),
                    )}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
      <Modal
        visible={
          (!!note && noteAllowed) ||
          !!model.detail ||
          model.detailLoading ||
          details.length >= 2
        }
        animationType="slide"
        onRequestClose={closeSheet}
      >
        <SafeAreaView style={s.screen}>
          <FarmPageHeader
            title={
              note && noteAllowed
                ? tr("Advice")
                : details.length >= 2
                  ? tr("Compare ponds")
                  : model.detail?.pond.name || tr("Pond details")
            }
            subtitle={
              note || details.length >= 2
                ? undefined
                : [currentClient?.companyName, model.detail?.pond.blockName]
                    .filter(Boolean)
                    .join(" · ")
            }
            onBack={closeSheet}
            backLabel={tr("Back to dashboard")}
          />
          <ScrollView
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
          >
            {!!(model.error || extraError) && (
              <Text accessibilityRole="alert" style={s.error}>
                {tr(model.error || extraError)}
              </Text>
            )}
            {note && noteAllowed ? (
              <NoteForm
                key={note.id || `${note.companyId}:${note.pondId}`}
                note={note}
                model={model}
                close={() => setNote(null)}
                ownerReply={!!note.authorId && note.authorId !== user?.uid}
              />
            ) : details.length >= 2 ? (
              <View>
                <Text style={s.h2}>{tr("Compare ponds")}</Text>
                <View style={s.metrics}>
                  {details.map((d) => (
                    <View
                      style={s.metric}
                      key={key(d.pond.companyId, d.pond.id)}
                    >
                      <Text style={s.h3}>
                        {
                          clients.find((c) => c.companyId === d.pond.companyId)
                            ?.companyName
                        }
                      </Text>
                      <Text style={s.h3}>{d.pond.name}</Text>
                      <Text style={s.body}>
                        {tr("Day")} {number(d.pond.cultureDay)} ·{" "}
                        {tr("Density")} {number(d.pond.density)}
                      </Text>
                      <Text style={s.body}>
                        {tr("Growth")} {number(d.pond.growth, " g/day")}
                      </Text>
                      <Text style={s.body}>
                        {tr("Est. survival")} {number(d.pond.survival, "%")}
                      </Text>
                      <Text style={s.body}>
                        {tr("Est. FCR")} {number(d.pond.fcr)}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={s.muted}>
                  {tr(
                    "Compare sampling dates and culture stage. FCR is feed conversion ratio.",
                  )}
                </Text>
                <View style={s.row}>
                  <Button
                    title={tr("Culture day")}
                    primary={alignment === "cultureDay"}
                    onPress={() => setAlignment("cultureDay")}
                  />
                  <Button
                    title={tr("Calendar date")}
                    primary={alignment === "date"}
                    onPress={() => setAlignment("date")}
                  />
                </View>
                <View style={s.row}>
                  {(["weight", "oxygen", "feed"] as const).map((v) => (
                    <Button
                      key={v}
                      title={tr(v)}
                      primary={metric === v}
                      onPress={() => setMetric(v)}
                    />
                  ))}
                </View>
                {[
                  ...new Set(
                    details.flatMap((d) =>
                      d.history
                        .map((h) => h[alignment])
                        .filter((v) => v !== null)
                        .map(String),
                    ),
                  ),
                ]
                  .sort((a, b) =>
                    alignment === "date"
                      ? b.localeCompare(a)
                      : Number(b) - Number(a),
                  )
                  .slice(0, 30)
                  .map((k) => (
                    <View key={k} style={s.card}>
                      <Text style={s.label}>
                        {alignment === "date" ? k : tr("Day") + " " + k}
                      </Text>
                      <View style={s.metrics}>
                        {details.map((d) => {
                          const h = d.history.find(
                            (v) => String(v[alignment]) === k,
                          );
                          return (
                            <View
                              key={key(d.pond.companyId, d.pond.id)}
                              style={s.metric}
                            >
                              <Text style={s.body}>
                                {number(
                                  h?.[metric] ?? null,
                                  metric === "weight"
                                    ? " g"
                                    : metric === "feed"
                                      ? " kg"
                                      : " mg/L",
                                )}
                              </Text>
                              <Text style={s.date}>
                                {h?.date || tr("Missing")}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                <Text style={s.muted}>
                  {tr(
                    "Up to 30 aligned rows from each pond’s latest 90 records.",
                  )}
                </Text>
              </View>
            ) : model.detailLoading ? (
              <ActivityIndicator />
            ) : (
              model.detail && (
                <View>
                  <Text style={s.muted}>
                    {tr("Day")} {number(model.detail.pond.cultureDay)} ·{" "}
                    {tr("Density")} {number(model.detail.pond.density, "/m²")}
                  </Text>
                  {lenses(true)}
                  {model.labs ? (
                    <LabResults
                      page={model.labs}
                      busy={model.labLoading}
                      loadMore={() => void model.loadLabs()}
                    />
                  ) : (
                    <>
                      {flags(model.detail.pond, true)}
                      {metrics(model.detail.pond)}
                      <Text style={s.muted}>
                        {tr(
                          "Oxygen shows the lower morning/evening reading. pH shows evening when recorded, otherwise morning.",
                        )}
                      </Text>
                      {currentClient?.permissions.useOrson &&
                        (asking ? (
                          <View style={s.card}>
                            <View style={s.between}>
                              <Text style={s.h3}>{tr("Ask Orson")}</Text>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={tr("Close")}
                                hitSlop={12}
                                onPress={() => setAsking(false)}
                              >
                                <Ionicons
                                  name="chevron-up"
                                  size={22}
                                  color={colors.text}
                                />
                              </Pressable>
                            </View>
                            <Text style={s.muted}>
                              {tr(
                                "Uses this company’s allowance. Only this pond’s operational records are included.",
                              )}
                            </Text>
                            <Field
                              label={tr("Question")}
                              value={question}
                              onChange={setQuestion}
                              multiline
                            />
                            <Button
                              title={tr("Send question")}
                              primary
                              disabled={model.busy || !question.trim()}
                              onPress={() => void model.ask(question.trim())}
                            />
                            {!!model.answer && (
                              <Text selectable style={s.body}>
                                {model.answer}
                              </Text>
                            )}
                          </View>
                        ) : (
                          <Button
                            title={tr("Ask Orson")}
                            primary
                            onPress={() => setAsking(true)}
                          />
                        ))}
                      <Text style={s.h2}>{tr("Recent records")}</Text>
                      {model.visibleHistory.map((h, i) => (
                        <View key={`${h.date}:${i}`} style={s.card}>
                          <Text style={s.label}>{h.date}</Text>
                          <Text style={s.body}>
                            {tr("Weight")} {number(h.weight, " g")} ·{" "}
                            {tr("Feed")} {number(h.feed, " kg")}
                          </Text>
                          <Text style={s.body}>
                            {tr("Oxygen")} {number(h.oxygen, " mg/L")} · {"pH"}{" "}
                            {number(h.ph)}
                          </Text>
                          <Text style={s.body}>
                            {tr("Temperature")} {number(h.temperature, " °C")} ·{" "}
                            {tr("Salinity")} {number(h.salinity, " ppt")}
                          </Text>
                        </View>
                      ))}
                      {!model.detail.history.length && (
                        <Text style={s.muted}>{tr("No records yet.")}</Text>
                      )}
                      {model.hasMoreHistory && (
                        <Button
                          title={tr("Show more")}
                          disabled={model.busy}
                          onPress={() => void model.moreHistory()}
                        />
                      )}
                      {model.detail.finance && (
                        <View>
                          <Text style={s.h2}>
                            {tr("Recorded pond finance")}
                          </Text>
                          <Text style={s.muted}>
                            {tr(
                              "Directly assigned entries only. Shared costs excluded. Currency:",
                            )}{" "}
                            {model.detail.finance.currency ||
                              tr("Not configured")}
                            .
                          </Text>
                          {model.detail.finance.entries.map((e, i) => (
                            <Text key={i} style={s.body}>
                              {e.date} · {tr(e.kind)} · {e.description} ·{" "}
                              {e.amount}
                            </Text>
                          ))}
                          {!model.detail.finance.entries.length && (
                            <Text style={s.muted}>
                              {tr("No directly assigned entries.")}
                            </Text>
                          )}
                          {model.detail.finance.truncated && (
                            <Text style={s.muted}>
                              {tr(
                                "Showing the first 100 entries of each type.",
                              )}
                            </Text>
                          )}
                        </View>
                      )}
                    </>
                  )}
                </View>
              )
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 35 },
  controls: { marginBottom: 10, gap: 8 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchField: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    minHeight: 44,
    paddingVertical: 8,
  },
  chips: { gap: 8, alignItems: "center" },
  chip: { justifyContent: "center", minHeight: 40 },
  farmHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
  },
  farmIcon: { backgroundColor: colors.selected, padding: 9, borderRadius: 10 },
  farmName: { ...dashboard.detailValue, fontWeight: "800" },
  farmAlerts: {
    marginTop: 4,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
  },
  overdueCount: {
    ...dashboard.pondStatus,
    backgroundColor: colors.selected,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  alertCount: {
    ...dashboard.pondStatus,
    color: colors.warningText,
    backgroundColor: colors.warningInset,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  readings: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingVertical: 4,
  },
  pondActions: { paddingVertical: 0 },
  cardReadings: { gap: 8, alignItems: "flex-end" },
  cardFlags: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
  },
  cardFlag: {
    ...dashboard.pondStatus,
    flexShrink: 1,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  compareCheck: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 44,
  },
  viewPond: {
    flex: 1,
    paddingVertical: 5,
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    minHeight: 44,
  },
  recapOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.modalBackdrop,
    padding: 16,
  },
  recap: {
    ...farmPageStyles.card,
    width: "100%",
    maxWidth: 420,
    maxHeight: "75%",
    padding: 16,
  },
  recapBody: {
    flexGrow: 0,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    marginTop: 10,
  },
  h2: {
    fontSize: 17,
    color: "#0d2137",
    fontWeight: "600",
    marginTop: 24,
    marginBottom: 12,
  },
  h3: { fontSize: 16, color: "#0d2137", fontWeight: "600", marginVertical: 5 },
  body: {
    color: "#324c60",
    fontSize: 14,
    lineHeight: 21,
    flexShrink: 1,
    marginVertical: 3,
  },
  muted: { color: "#607789", fontSize: 12, lineHeight: 19, marginVertical: 4 },
  date: { color: "#607789", fontSize: 11, marginTop: 4 },
  card: { ...farmPageStyles.card, padding: 14, marginVertical: 6 },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
    marginVertical: 5,
  },
  between: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  button: { ...farmPageStyles.secondaryButton, marginVertical: 2 },
  primary: farmPageStyles.primaryButton,
  buttonText: farmPageStyles.secondaryButtonText,
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#bacdd9",
    borderRadius: 8,
    padding: 12,
    color: "#0d2137",
    fontSize: 15,
    minHeight: 45,
  },
  label: { color: "#324c60", fontWeight: "600", fontSize: 13, marginBottom: 6 },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginVertical: 10,
  },
  metric: { width: "46%", flexGrow: 1 },
  check: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingVertical: 10,
  },
  labRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  labName: { flex: 1.5 },
  labValue: { flex: 1, textAlign: "right", alignItems: "flex-end" },
  right: { textAlign: "right" },
  labMark: { padding: 4, borderRadius: 5 },
  good: { color: "#196444", backgroundColor: "#e5f5ef" },
  unknown: { color: "#526b7d", backgroundColor: "#edf2f6" },
  watch: { color: "#375978", backgroundColor: "#edf5fa" },
  alertItem: { marginVertical: 8, gap: 3 },
  critical: { color: "#991b1b", backgroundColor: "#fee2e2" },
  warning: { color: colors.warningText, backgroundColor: colors.warningInset },
  performance: { color: "#425e78", backgroundColor: "#edf2f6" },
  records: { color: "#425e78", backgroundColor: "#edf2f6" },
  badge: {
    color: colors.warningText,
    backgroundColor: colors.warningInset,
    padding: 6,
    fontSize: 12,
    marginVertical: 4,
    borderRadius: 5,
    alignSelf: "flex-start",
  },
  error: {
    backgroundColor: "#fff0ec",
    color: "#913c2c",
    borderRadius: 8,
    padding: 12,
    marginVertical: 8,
  },
});
