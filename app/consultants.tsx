import React, { useState, useRef } from "react";
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Platform,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getFunctions, httpsCallable } from "firebase/functions";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useRouter, useIsFocused } from "expo-router";
import app from "../config/firebase";
import { useSidebar } from "../context/sidebarContext";
import { useAuth } from "../context/AuthContext";
import { hasFarmPermission } from "../shared/permissions";
import { useConsultants, type ConsultantCall } from "../shared/useConsultants";
import {
  consultantAlerts,
  alertLabel,
  pondBadges,
  recordGaps,
  consultantOverdue,
  overdueReadings,
  reviewCount,
  consultantNumber as number,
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
import { consultantCsv } from "../shared/consultantExport";
import { useConsultantFarms, type FarmTab } from "../shared/useConsultantFarms";
import { farmSurfaceColors as colors } from "../constants/Colors";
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
const call: ConsultantCall = async <T,>(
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
type Model = ReturnType<typeof useConsultants>;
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
  const [open, setOpen] = useState(index === 0);
  const sample = samples[index];
  const { rows, previous } = labComparison(samples, index);
  return (
    <View style={s.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={s.between}
      >
        <View style={{ flex: 1 }}>
          <Text style={s.h3}>{sample.type}</Text>
          <Text style={s.date}>{labDate(sample.sampleDate)}</Text>
        </View>
        <Text style={[s.badge, s[sample.status]]}>
          {labStatus[sample.status]}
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
              <Text style={[s.badge, s[alert.severity]]}>{alert.title}</Text>
              {!!alert.action && <Text style={s.body}>{alert.action}</Text>}
            </View>
          ))}
          {rows.length ? (
            <>
              <View style={s.labRow}>
                <Text style={[s.label, s.labName]}>Test</Text>
                <Text style={[s.label, s.labValue]}>Result</Text>
                {!!previous && (
                  <View style={s.labValue}>
                    <Text style={[s.label, s.right]}>Previous</Text>
                    <Text style={[s.date, s.right]}>{labDate(previous)}</Text>
                  </View>
                )}
              </View>
              {rows.map((row) => (
                <View key={row.key} style={s.labRow}>
                  <View style={s.labName}>
                    <Text style={s.body}>{row.label}</Text>
                    {!!row.unitLabel && (
                      <Text style={s.date}>{row.unitLabel}</Text>
                    )}
                  </View>
                  <View style={s.labValue}>
                    <Text
                      accessibilityLabel={
                        row.severity
                          ? row.display + " · " + labStatus[row.severity]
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
                      {row.prior ?? "N/A"}
                    </Text>
                  )}
                </View>
              ))}
              {!!previous && rows.some((r) => r.prior === null) && (
                <Text style={s.muted}>
                  N/A means there is no matching previous reading in the same
                  units and basis.
                </Text>
              )}
            </>
          ) : (
            <Text style={s.muted}>
              No measurements recorded for this sample.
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
  if (!page.samples.length && !page.nextCursor)
    return (
      <Text style={s.muted}>No confirmed lab results for this cycle.</Text>
    );
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={s.muted}>Confirmed samples · Current cycle</Text>
      {page.samples.map((_, index) => (
        <LabSample key={index} samples={page.samples} index={index} />
      ))}
      {!!page.nextCursor && (
        <Button
          title={busy ? "Loading…" : "Load older samples"}
          disabled={busy}
          onPress={loadMore}
        />
      )}
    </View>
  );
}

function Check({
  label,
  checked,
  onPress,
  disabled,
}: {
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
      style={s.check}
    >
      <Ionicons
        name={checked ? "checkbox" : "square-outline"}
        size={23}
        color="#0F4C75"
      />
      <Text style={s.body}>{label}</Text>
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
  return (
    <View>
      {!standalone && <Text style={s.h2}>Advice & follow-ups</Text>}
      {!notes.length && (
        <View style={standalone && dashboard.emptyState}>
          <Text style={standalone ? dashboard.emptySubtitle : s.muted}>
            No advice in this view yet.
          </Text>
        </View>
      )}
      {notes.map((n) => (
        <View style={s.card} key={`${n.companyId}:${n.id}`}>
          <Text style={s.h3}>
            {n.companyName} · {n.pondName || "Company advice"}
          </Text>
          <Text style={s.badge}>
            {n.visibility === "draft" ? "Private draft" : n.status}
          </Text>
          <Text style={s.body}>{n.observation}</Text>
          <Text style={s.body}>{n.recommendation}</Text>
          <Text style={s.muted}>
            {n.authorName} ·{" "}
            {n.followUpDate
              ? `Follow up ${n.followUpDate}`
              : "No follow-up date"}
          </Text>
          {!!n.outcome && <Text style={s.body}>Outcome: {n.outcome}</Text>}
          {(owner || n.authorId === uid) && (
            <Button title="Edit / follow up" onPress={() => edit(n)} />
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
      <Text style={s.h2}>{note.id ? "Follow up on advice" : "New advice"}</Text>
      <Text style={s.muted}>
        {note.companyName} · {note.pondName || "Company advice"}
      </Text>
      <Field
        label="Observation"
        value={observation}
        onChange={setObservation}
        multiline
        disabled={ownerReply}
      />
      <Field
        label="Recommendation"
        value={recommendation}
        onChange={setRecommendation}
        multiline
        disabled={ownerReply}
      />
      <Field
        label="Follow-up date (YYYY-MM-DD)"
        value={date}
        onChange={setDate}
        disabled={ownerReply}
      />
      <Text style={s.label}>Status</Text>
      <View style={s.row}>
        {(["open", "acknowledged", "completed"] as const).map((v) => (
          <Button
            key={v}
            title={v}
            primary={status === v}
            onPress={() => setStatus(v)}
          />
        ))}
      </View>
      <Field
        label="Outcome / reply"
        value={outcome}
        onChange={setOutcome}
        multiline
      />
      <Text style={s.muted}>
        Drafts are private. Shared advice is visible to approved people in this
        farm.
      </Text>
      {note.visibility !== "shared" && (
        <Button
          title="Save draft"
          disabled={model.busy || !observation || !recommendation}
          onPress={() => void save("draft")}
        />
      )}
      <Button
        title={
          note.visibility === "shared" ? "Save changes" : "Share with farm"
        }
        primary
        disabled={model.busy || !observation || !recommendation}
        onPress={() => void save("shared")}
      />
      <Button title="Cancel" onPress={close} />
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
      <Text style={s.h2}>Access · {data.companyName}</Text>
      <Text style={s.muted}>
        Invitations appear when the consultant signs in with the invited email.
        They expire after 7 days.
      </Text>
      {!editing && !requestId && (
        <Field label="Consultant email" value={email} onChange={setEmail} />
      )}
      <Text style={s.h3}>
        {requestId
          ? "Approve request"
          : editing
            ? "Edit access"
            : "Invite consultant"}
      </Text>
      <Check
        label="All current and future ponds"
        checked={scope.allPonds}
        onPress={() => setScope({ allPonds: !scope.allPonds, pondIds: [] })}
      />
      {!scope.allPonds && (
        <View>
          <Text style={s.muted}>
            Future pond records and cycles require a new selection.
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
          ["viewFinance", "View finance assigned to approved ponds"],
          ["exportReports", "Export approved operational records"],
          ["useOrson", "Use this company’s Orson allowance"],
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
            ? "Approve access"
            : editing
              ? "Save access"
              : "Create invitation"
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
      {(editing || requestId) && <Button title="Cancel edit" onPress={reset} />}
      <Text style={s.h2}>Current consultants</Text>
      {data.grants
        .filter((g) => g.status === "active")
        .map((g) => (
          <View style={s.card} key={g.id}>
            <Text style={s.h3}>{g.consultantName}</Text>
            <Text style={s.muted}>
              {g.allPonds
                ? "All current and future ponds"
                : `${g.pondIds.length} pond records`}
            </Text>
            <View style={s.row}>
              <Button
                title="Edit access"
                onPress={() => {
                  setEditing(g.consultantId);
                  setRequestId(null);
                  setScope({ allPonds: g.allPonds, pondIds: g.pondIds });
                  setPermissions(g.permissions);
                }}
              />
              <Button
                title="Revoke"
                disabled={model.busy}
                onPress={() =>
                  AppAlert.alert(
                    "Revoke consultant access?",
                    "This consultant will no longer be able to load this company’s data.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Revoke",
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
      <Text style={s.h2}>Invitations and requests</Text>
      {data.invitations.map((i) => (
        <View key={i.id} style={s.card}>
          <Text style={s.body}>
            {i.email} · {i.status}
          </Text>
          {i.status === "requested" && (
            <Button
              title="Choose access"
              onPress={() => {
                reset();
                setRequestId(i.id);
              }}
            />
          )}
          <Button
            title={i.status === "requested" ? "Decline" : "Cancel invitation"}
            disabled={model.busy}
            onPress={() => void model.mutate("decline", { invitationId: i.id })}
          />
        </View>
      ))}
      <Text style={s.h2}>Farm review targets</Text>
      <Text style={s.muted}>
        These optional targets add checks to the standard pond warnings. Leave
        them blank to use the standard checks alone.
      </Text>
      {(
        [
          ["oxygenMin", "Minimum oxygen (mg/L)"],
          ["phMin", "Minimum pH"],
          ["phMax", "Maximum pH"],
          ["overdueDays", "Days before records are overdue"],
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
        title="Save targets"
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

export default function ConsultantsScreen() {
  const { user } = useAuth();
  return <ConsultantSession key={user?.uid || "signed-out"} />;
}
function ConsultantSession() {
  const { user, company, loading, emailVerified } = useAuth();
  const insets = useSafeAreaInsets();
  const [tabHeight, setTabHeight] = useState(0);
  const router = useRouter();
  const model = useConsultants(
    !loading && emailVerified ? user?.uid : undefined,
    call,
    isActive,
  );
  const browse = useConsultantFarms(model);
  const {
    tab,
    farm,
    farms,
    clients,
    ponds,
    blocks,
    block,
    search,
    setSearch,
    lens,
    setLens,
    filter,
    setFilter,
    visible: filtered,
  } = browse;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const navigate = (next: FarmTab, id = "") => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    browse.navigate(next, id);
    setConnect(false);
    model.closeManagement();
  };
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
  const readouts = (p: ConsultantPond) =>
    lens === "Water"
      ? [
          ["Oxygen", number(p.oxygen.value, " mg/L"), p.oxygen.date],
          ["pH", number(p.ph.value), p.ph.date],
          [
            "Temperature",
            number(p.temperature.value, " °C"),
            p.temperature.date,
          ],
          ["Salinity", number(p.salinity.value, " ppt"), p.salinity.date],
        ]
      : lens === "Growth"
        ? [
            ["Weight", number(p.weight.value, " g"), p.weight.date],
            ["Growth", number(p.growth, " g/day"), p.weight.date],
            ["Est. survival", number(p.survival, "%"), p.weight.date],
            ["Est. biomass", number(p.biomass, " kg"), p.weight.date],
          ]
        : [
            ["Daily feed", number(p.feed.value, " kg"), p.feed.date],
            ["Response", p.feedingResponse || "Missing", p.feedingResponseDate],
            ["Est. FCR", number(p.fcr), p.weight.date],
            ["Culture day", number(p.cultureDay), p.farmDate],
          ];
  const lenses = (detail = false) => (
    <FarmCompactFilter<typeof lens | "Lab results">
      value={detail && model.labs ? "Lab results" : lens}
      options={[
        ...readings.map((value) => ({
          value,
          label: value,
          disabled: detail && model.labLoading,
        })),
        ...(detail
          ? [
              {
                value: "Lab results" as const,
                label:
                  model.labLoading && !model.labs ? "Loading…" : "Lab results",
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
  const flags = (p: ConsultantPond, expanded = false) => {
    const { visible, more } = pondBadges(p);
    const gaps = recordGaps(p);
    return (
      <>
        {(expanded ? consultantAlerts(p) : visible).map((alert, i) => (
          <View key={alert.code + i} style={expanded ? s.alertItem : undefined}>
            <Text style={[s.badge, s[alert.severity]]}>
              {expanded && alertLabel(alert.severity) + " · "}
              {alert.title}
            </Text>
            {expanded && (
              <>
                {!!alert.date && <Text style={s.muted}>{alert.date}</Text>}
                {!!alert.detail && <Text style={s.body}>{alert.detail}</Text>}
                <Text style={s.body}>{alert.action}</Text>
              </>
            )}
          </View>
        ))}
        {!expanded && more > 0 && <Text style={s.muted}>+{more} more</Text>}
        {consultantOverdue(p) && (
          <Text style={s.muted}>Overdue · {overdueReadings(p).join(", ")}</Text>
        )}
        {gaps.length > 0 && (
          <Text style={s.muted}>Check data · {gaps.join(", ")}</Text>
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
          <Text style={dashboard.pondMeta}>{date || "No record"}</Text>
        </View>
      ))}
    </View>
  );
  const pondCard = (p: (typeof ponds)[number]) => {
    const pondKey = key(p.companyId, p.id);
    const pinned = !!model.workspace?.pins.includes(pondKey);
    const open = () => {
      setQuestion("");
      void model.openPond(p.companyId, p.id);
    };
    return (
      <View style={dashboard.pondCard} key={pondKey}>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={model.busy}
          onPress={open}
        >
          <View style={[dashboard.pondHeader, dashboard.pondHeaderOneAction]}>
            <Text style={dashboard.pondName} numberOfLines={1}>
              {p.name}
            </Text>
            <View style={dashboard.pondTitleGroup}>
              <Text style={[dashboard.pondStatus, dashboard.pondStatusActive]}>
                Day {number(p.cultureDay)}
              </Text>
              <Text style={dashboard.pondMeta}>
                {[!farm && p.companyName, p.blockName]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>
          <View style={dashboard.pondDetails}>
            {flags(p)}
            {metrics(p)}
          </View>
        </TouchableOpacity>
        <View style={dashboard.pondActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${pinned ? "Unpin" : "Pin"} ${p.name}`}
            accessibilityState={{ selected: pinned }}
            disabled={model.busy}
            onPress={() =>
              void model.mutate("pin", {
                companyId: p.companyId,
                pondId: p.id,
                pinned: !pinned,
              })
            }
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
            label="Compare"
            checked={selected.includes(pondKey)}
            disabled={!selected.includes(pondKey) && selections.length >= 2}
            onPress={() => {
              setSelected((prev) =>
                prev.includes(pondKey)
                  ? prev.filter((x) => x !== pondKey)
                  : [...prev, pondKey],
              );
              setCompare(null);
            }}
          />
          <TouchableOpacity
            accessibilityRole="button"
            disabled={model.busy}
            onPress={open}
            style={s.viewPond}
          >
            <Text style={dashboard.pondStatus}>View pond</Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.secondaryText}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };
  const closeSheet = () => {
    setNote(null);
    setCompare(null);
    model.closeDetail();
  };
  const exportPond = async () => {
    if (!model.detail || !currentClient) return;
    const value = await model.exportPond(
      currentClient.companyId,
      model.detail.pond.id,
    );
    if (!value) return;
    try {
      if (!(await Sharing.isAvailableAsync()))
        throw new Error("File sharing is unavailable on this device.");
      const uri = FileSystem.cacheDirectory + "shrimply-consultant-pond.csv";
      await FileSystem.writeAsStringAsync(
        uri,
        consultantCsv(currentClient.companyName, value),
      );
      try {
        await Sharing.shareAsync(uri, {
          mimeType: "text/csv",
          UTI: "public.comma-separated-values-text",
        });
      } finally {
        await FileSystem.deleteAsync(uri, { idempotent: true });
      }
    } catch (e) {
      setExtraError(e instanceof Error ? e.message : "Could not export.");
    }
  };
  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <FarmTopBar
        title={farm ? undefined : farmList ? "My farms" : tab}
        left={
          showBack ? (
            <FarmHeaderButton
              icon="arrow-back"
              label={farm || tab !== "Farms" ? "All farms" : "Back"}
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
            label="Refresh farms"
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
              {[
                farm.farmType,
                block?.name ||
                  (farm.scope.allPonds ? "All ponds" : "Selected ponds"),
              ]
                .filter(Boolean)
                .join(" · ")}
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
            {model.error || extraError}
          </Text>
        )}
        {farmList && canManage && (
          <Button
            title="Manage access"
            onPress={() => {
              navigate("Access");
              void model.openManagement(company!.id);
            }}
          />
        )}
        {connect && (
          <View style={s.card}>
            <View style={s.between}>
              <Text style={s.h3}>Connect a client</Text>
              <FarmHeaderButton
                icon="close"
                label="Close"
                onPress={() => setConnect(false)}
              />
            </View>
            <Text style={s.muted}>
              Ask the owner to invite your email, or search using the start of
              the company name with its original capital letters.
            </Text>
            <Field label="Company name" value={query} onChange={setQuery} />
            <Button
              title="Find company"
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
                  title="Request access"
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
                ? "Waiting for approval"
                : i.allPonds
                  ? "Invitation: all current and future ponds"
                  : `Invitation: ${i.pondIds.length} selected pond records`}
            </Text>
            <Text style={s.muted}>
              Finance {i.permissions.viewFinance ? "on" : "off"} · Exports{" "}
              {i.permissions.exportReports ? "on" : "off"} · Orson{" "}
              {i.permissions.useOrson ? "on" : "off"}
            </Text>
            {i.status === "invited" && (
              <Button
                title="Accept invitation"
                primary
                disabled={model.busy}
                onPress={() =>
                  void model.mutate("accept", { invitationId: i.id })
                }
              />
            )}
            <Button
              title={i.status === "requested" ? "Withdraw request" : "Decline"}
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
                Some farm data could not be loaded. Refresh to try again.
              </Text>
            )}
            <View style={s.controls}>
              {farm && (blocks.length > 1 || block?.key) && (
                <View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.chips}
                  >
                    {blocks.length > 1 && (
                      <SwitchChip
                        label="All ponds"
                        selected={!block}
                        onPress={() => browse.selectBlock()}
                      />
                    )}
                    {blocks.map((b) => (
                      <SwitchChip
                        key={b.key || "unassigned"}
                        label={
                          b.name +
                          " · " +
                          b.ponds.length +
                          (reviewCount(b.ponds)
                            ? " • Review"
                            : b.ponds.some(consultantOverdue)
                              ? " • Overdue"
                              : "")
                        }
                        selected={block === b}
                        onPress={() => browse.selectBlock(b.key)}
                      />
                    ))}
                  </ScrollView>
                  <View style={s.row}>
                    {block?.key && farm.permissions.useOrson && (
                      <Button
                        title={browse.recapLabel}
                        primary
                        disabled={browse.recapDisabled}
                        onPress={() => void browse.openRecap()}
                      />
                    )}
                    {!!browse.recapHint && (
                      <Text style={s.muted}>{browse.recapHint}</Text>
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
                    accessibilityLabel="Search workspace"
                    placeholder={
                      farmList
                        ? "Find a farm…"
                        : tab === "Follow-ups"
                          ? "Find a farm or pond…"
                          : "Find a pond…"
                    }
                    placeholderTextColor={colors.mutedText}
                    value={search}
                    onChangeText={setSearch}
                  />
                  {!!search && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Clear search"
                      hitSlop={10}
                      onPress={() => setSearch("")}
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
              {farmList &&
                browse.types.length > 1 &&
                (browse.types.length <= 2 ? (
                  <FarmCompactFilter
                    options={["", ...browse.types].map((value) => ({
                      value,
                      label: value || "All types",
                    }))}
                    value={browse.farmType}
                    onChange={browse.setFarmType}
                  />
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.chips}
                  >
                    {["", ...browse.types].map((t) => (
                      <SwitchChip
                        key={t}
                        label={t || "All types"}
                        selected={browse.farmType === t}
                        onPress={() => browse.setFarmType(t)}
                      />
                    ))}
                  </ScrollView>
                ))}
              {pondView && (
                <>
                  {lenses()}
                  <FarmCompactFilter
                    options={["All", "Review", "Overdue"].map((value) => ({
                      value,
                      label: value,
                    }))}
                    value={filter}
                    onChange={setFilter}
                  />
                </>
              )}
            </View>
            {selections.length > 0 && (
              <View style={s.card}>
                <Text style={s.body}>
                  {selections.length} of 2 comparison ponds selected
                </Text>
                <View style={s.row}>
                  <Button
                    title={compareBusy ? "Loading…" : "Compare ponds"}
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
                    title="Clear"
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
                {farms.map((c) => (
                  <TouchableOpacity
                    key={c.companyId}
                    accessibilityRole="button"
                    disabled={!!c.error}
                    onPress={() => navigate("Farms", c.companyId)}
                    style={dashboard.pondCard}
                  >
                    <View style={s.farmHeader}>
                      <View style={s.farmIcon}>
                        <DashboardIcon name="company-details" size={22} />
                      </View>
                      <View style={dashboard.pondTitleGroup}>
                        <Text style={s.farmName}>{c.companyName}</Text>
                        <Text style={dashboard.pondMeta}>
                          {c.farmType || "Farm type unavailable"} · {c.active}{" "}
                          {c.active === 1 ? "pond" : "ponds"}
                          {c.blocks
                            ? " · " +
                              c.blocks +
                              (c.blocks === 1 ? " block" : " blocks")
                            : ""}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={colors.secondaryText}
                      />
                    </View>
                    <View style={dashboard.pondFooter}>
                      {c.error ? (
                        <Text style={s.alertCount}>Unavailable</Text>
                      ) : (
                        <View style={s.farmAlerts}>
                          {!!c.review && (
                            <Text style={s.alertCount}>
                              {c.review} to review
                            </Text>
                          )}
                          {!!c.overdue && (
                            <Text style={dashboard.pondStatus}>
                              {c.overdue} overdue
                            </Text>
                          )}
                          {!c.review && !c.overdue && (
                            <Text style={dashboard.pondStatus}>
                              {c.active ? "No flags" : "No active ponds"}
                            </Text>
                          )}
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
                {!farms.length && (
                  <Text style={s.muted}>No farms match these filters.</Text>
                )}
              </>
            )}
            {pondView && !!model.workspace && (
              <>
                {filtered.map(pondCard)}
                {!filtered.length && !!clients.length && (
                  <View style={dashboard.emptyState}>
                    <Text style={dashboard.emptySubtitle}>
                      {search || filter !== "All"
                        ? "No ponds match these filters."
                        : tab === "Watchlist"
                          ? "Star a pond to keep it here."
                          : tab === "Attention"
                            ? "No review flags or overdue records on this page."
                            : "No approved active ponds."}
                    </Text>
                  </View>
                )}
                {!!filtered.length && (
                  <Text style={s.muted}>
                    Flags include pond warnings, lab results, performance and
                    farm targets. Overdue means oxygen, pH or feed records are
                    missing or late.
                  </Text>
                )}
                {farm?.scope.allPonds && (
                  <Button
                    title="Add farm advice"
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
                notes={clients
                  .flatMap((c) => c.notes)
                  .filter((n) =>
                    `${n.companyName} ${n.pondName || ""}`
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                  )
                  .sort((a, b) =>
                    (a.followUpDate || "9999").localeCompare(
                      b.followUpDate || "9999",
                    ),
                  )}
                uid={user?.uid}
                edit={setNote}
              />
            )}
            {model.loading && <ActivityIndicator color="#0F4C75" />}
            {model.workspace && !clients.length && (
              <View style={s.card}>
                <Text style={s.h2}>Your client workspace starts here</Text>
                <Text style={s.body}>
                  Accept an invitation or tap + on Farms to request access.
                </Text>
              </View>
            )}
            <View style={s.row}>
              {!farm && model.paged && (
                <Button
                  title="First page"
                  disabled={model.loading}
                  onPress={() => void model.refresh(undefined, true)}
                />
              )}
              {!farm && model.workspace?.nextCursor && (
                <Button
                  title="Next clients"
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
          accessibilityLabel="Connect farm"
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
            label={name}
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
                    Orson recap
                  </Text>
                  <Text style={s.muted}>
                    {farm.companyName} · {block.name}
                  </Text>
                </View>
                <FarmHeaderButton
                  label="Close recap"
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
                  {browse.recap || "Reviewing this block’s ponds…"}
                </Text>
                {browse.recapActions.length > 0 && (
                  <View style={s.alertItem}>
                    <Text style={s.h3} accessibilityRole="header">
                      Next actions
                    </Text>
                    {browse.recapActions.map(
                      ({ ponds, action, severity }, index) => (
                        <View key={index} style={s.alertItem}>
                          <Text style={[s.badge, s[severity]]}>
                            {ponds.join(", ")} · {alertLabel(severity)}
                          </Text>
                          <Text selectable style={s.body}>
                            {action}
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
                ? "Advice"
                : details.length >= 2
                  ? "Compare ponds"
                  : model.detail?.pond.name || "Pond details"
            }
            subtitle={
              note || details.length >= 2
                ? undefined
                : [currentClient?.companyName, model.detail?.pond.blockName]
                    .filter(Boolean)
                    .join(" · ")
            }
            onBack={closeSheet}
            backLabel="Back to dashboard"
          />
          <ScrollView
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
          >
            {!!(model.error || extraError) && (
              <Text accessibilityRole="alert" style={s.error}>
                {model.error || extraError}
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
                <Text style={s.h2}>Compare ponds</Text>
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
                        Day {number(d.pond.cultureDay)} · Density{" "}
                        {number(d.pond.density)}
                      </Text>
                      <Text style={s.body}>
                        Growth {number(d.pond.growth, " g/day")}
                      </Text>
                      <Text style={s.body}>
                        Est. survival {number(d.pond.survival, "%")}
                      </Text>
                      <Text style={s.body}>Est. FCR {number(d.pond.fcr)}</Text>
                    </View>
                  ))}
                </View>
                <Text style={s.muted}>
                  Compare sampling dates and culture stage. FCR is feed
                  conversion ratio.
                </Text>
                <View style={s.row}>
                  <Button
                    title="Culture day"
                    primary={alignment === "cultureDay"}
                    onPress={() => setAlignment("cultureDay")}
                  />
                  <Button
                    title="Calendar date"
                    primary={alignment === "date"}
                    onPress={() => setAlignment("date")}
                  />
                </View>
                <View style={s.row}>
                  {(["weight", "oxygen", "feed"] as const).map((v) => (
                    <Button
                      key={v}
                      title={v}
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
                        {alignment === "date" ? k : `Day ${k}`}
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
                              <Text style={s.date}>{h?.date || "Missing"}</Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  ))}
                <Text style={s.muted}>
                  Up to 30 aligned rows from each pond’s latest 90 records.
                </Text>
              </View>
            ) : model.detailLoading ? (
              <ActivityIndicator />
            ) : (
              model.detail && (
                <View>
                  <Text style={s.muted}>
                    Day {number(model.detail.pond.cultureDay)} · Density{" "}
                    {number(model.detail.pond.density, "/m²")}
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
                        Oxygen shows the lower morning/evening reading. pH shows
                        evening when recorded, otherwise morning.
                      </Text>
                      <Button
                        title="Add advice"
                        primary
                        onPress={() =>
                          setNote({
                            companyId: model.detail!.pond.companyId,
                            companyName: currentClient?.companyName,
                            pondId: model.detail!.pond.id,
                            pondName: model.detail!.pond.name,
                          })
                        }
                      />
                      {currentClient?.permissions.exportReports && (
                        <Button
                          title="Export CSV"
                          disabled={model.busy}
                          onPress={() => void exportPond()}
                        />
                      )}
                      <Text style={s.h2}>Recent records</Text>
                      {model.detail.history.map((h, i) => (
                        <View key={`${h.date}:${i}`} style={s.card}>
                          <Text style={s.label}>{h.date}</Text>
                          <Text style={s.body}>
                            Weight {number(h.weight, " g")} · Feed{" "}
                            {number(h.feed, " kg")}
                          </Text>
                          <Text style={s.body}>
                            Oxygen {number(h.oxygen, " mg/L")} · pH{" "}
                            {number(h.ph)}
                          </Text>
                          <Text style={s.body}>
                            Temperature {number(h.temperature, " °C")} ·
                            Salinity {number(h.salinity, " ppt")}
                          </Text>
                        </View>
                      ))}
                      {!model.detail.history.length && (
                        <Text style={s.muted}>No records yet.</Text>
                      )}
                      {model.detail.nextOffset !== null && (
                        <Button
                          title="Load older records"
                          disabled={model.busy}
                          onPress={() => void model.moreHistory()}
                        />
                      )}
                      {model.detail.finance && (
                        <View>
                          <Text style={s.h2}>Recorded pond finance</Text>
                          <Text style={s.muted}>
                            Directly assigned entries only. Shared costs
                            excluded. Currency:{" "}
                            {model.detail.finance.currency || "Not configured"}.
                          </Text>
                          {model.detail.finance.entries.map((e, i) => (
                            <Text key={i} style={s.body}>
                              {e.date} · {e.kind} · {e.description} · {e.amount}
                            </Text>
                          ))}
                          {!model.detail.finance.entries.length && (
                            <Text style={s.muted}>
                              No directly assigned entries.
                            </Text>
                          )}
                          {model.detail.finance.truncated && (
                            <Text style={s.muted}>
                              Showing the first 100 entries of each type.
                            </Text>
                          )}
                        </View>
                      )}
                      <Notes
                        notes={model.detail.notes}
                        uid={user?.uid}
                        edit={setNote}
                      />
                      {currentClient?.permissions.useOrson && (
                        <View>
                          <Text style={s.h2}>Ask Orson about this pond</Text>
                          <Text style={s.muted}>
                            Uses this company’s allowance. Only this pond’s
                            operational records are included.
                          </Text>
                          <Field
                            label="Question"
                            value={question}
                            onChange={setQuestion}
                            multiline
                          />
                          <Button
                            title="Ask Orson"
                            disabled={model.busy || !question.trim()}
                            onPress={() => void model.ask(question)}
                          />
                          {!!model.answer && (
                            <Text selectable style={s.card}>
                              {model.answer}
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
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    alignItems: "center",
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
  viewPond: {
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
