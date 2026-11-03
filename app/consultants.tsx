import React, { useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getFunctions, httpsCallable } from "firebase/functions";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { useRouter } from "expo-router";
import app from "../config/firebase";
import { useAuth } from "../context/AuthContext";
import { hasFarmPermission } from "../shared/permissions";
import { useConsultants, type ConsultantCall } from "../shared/useConsultants";
import {
  consultantIssues,
  consultantOverdue,
  consultantNumber as number,
  consultantPondKey as key,
  type ConsultantPond,
  type ConsultantDetail,
  type ConsultantNote,
  type ConsultantScope,
  type ConsultantPermissions,
  type ConsultantTargets,
} from "../shared/consultants";
import { consultantCsv } from "../shared/consultantExport";
import { AppAlert } from "../components/alerts/appAlert";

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
}: {
  notes: ConsultantNote[];
  uid?: string;
  owner?: boolean;
  edit: (note: ConsultantNote) => void;
}) {
  return (
    <View>
      <Text style={s.h2}>Advice & follow-ups</Text>
      {!notes.length && (
        <Text style={s.muted}>No advice in this view yet.</Text>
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
        Optional review targets, not a diagnosis. Blank water targets do not
        generate water alerts.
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
  const { user, company, loading, emailVerified, signOut } = useAuth();
  const router = useRouter();
  const model = useConsultants(
    !loading && emailVerified ? user?.uid : undefined,
    call,
    isActive,
  );
  const [tab, setTab] = useState("Overview");
  const [lens, setLens] = useState<"Water" | "Growth" | "Feeding">("Water");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [expanded, setExpanded] = useState<string[]>([]);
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
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ id: string; name: string }[]>([]);
  const [extraError, setExtraError] = useState("");
  const clients = model.workspace?.clients || [];
  const ponds = clients.flatMap((c) =>
    c.ponds.map((p) => ({ ...p, companyName: c.companyName })),
  );
  const filtered = ponds.filter(
    (p) =>
      p.active &&
      `${p.companyName} ${p.name}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "Review"
        ? consultantIssues(p).length
        : filter === "Overdue"
          ? consultantOverdue(p)
          : true),
  );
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
  const metrics = (p: ConsultantPond) => (
    <View style={s.metrics}>
      {readouts(p).map(([label, value, date]) => (
        <View key={label} style={s.metric}>
          <Text style={s.muted}>{label}</Text>
          <Text style={s.metricValue}>{value}</Text>
          <Text style={s.date}>{date || "No record"}</Text>
        </View>
      ))}
    </View>
  );
  const pondCard = (p: (typeof ponds)[number]) => (
    <View style={s.card} key={key(p.companyId, p.id)}>
      <View style={s.between}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setQuestion("");
            void model.openPond(p.companyId, p.id);
          }}
          disabled={model.busy}
        >
          <Text style={s.h3}>{p.name}</Text>
          <Text style={s.muted}>
            {p.companyName} · Day {number(p.cultureDay)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pin ${p.name}`}
          accessibilityState={{
            selected: !!model.workspace?.pins.includes(key(p.companyId, p.id)),
          }}
          disabled={model.busy}
          onPress={() =>
            void model.mutate("pin", {
              companyId: p.companyId,
              pondId: p.id,
              pinned: !model.workspace?.pins.includes(key(p.companyId, p.id)),
            })
          }
          style={{ padding: 12 }}
        >
          <Ionicons
            name={
              model.workspace?.pins.includes(key(p.companyId, p.id))
                ? "star"
                : "star-outline"
            }
            size={22}
            color="#0F4C75"
          />
        </Pressable>
      </View>
      {metrics(p)}
      {consultantIssues(p).map((issue) => (
        <Text style={s.badge} key={issue}>
          {issue}
        </Text>
      ))}
      {consultantOverdue(p) && <Text style={s.muted}>Records overdue</Text>}
      <View style={s.between}>
        <Check
          label="Compare"
          checked={selected.includes(key(p.companyId, p.id))}
          disabled={
            !selected.includes(key(p.companyId, p.id)) && selections.length >= 2
          }
          onPress={() => {
            const k = key(p.companyId, p.id);
            setSelected((prev) =>
              prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k],
            );
            setCompare(null);
          }}
        />
        <Button
          title="View pond"
          disabled={model.busy}
          onPress={() => void model.openPond(p.companyId, p.id)}
        />
      </View>
    </View>
  );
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
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <View>
          <Text style={s.eyebrow}>CONSULTANT WORKSPACE</Text>
          <Text style={s.title}>My clients</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh clients"
          disabled={model.loading}
          onPress={() => {
            setCompare(null);
            void model.refresh();
          }}
          style={{ padding: 12 }}
        >
          <Ionicons name="refresh-outline" size={24} color="#0d2137" />
        </Pressable>
      </View>
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {!!(model.error || extraError) && (
          <Text accessibilityRole="alert" style={s.error}>
            {model.error || extraError}
          </Text>
        )}
        <View style={s.row}>
          <Button
            title="Connect a client"
            primary
            onPress={() => setConnect(!connect)}
          />
          {user?.role !== "consultant" ? (
            <Button
              title="My farm"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/")
              }
            />
          ) : (
            <Button title="Sign out" onPress={() => void signOut()} />
          )}
          {canManage && (
            <Button
              title="Manage access"
              onPress={() => {
                setTab("Access");
                void model.openManagement(company!.id);
              }}
            />
          )}
        </View>
        {connect && (
          <View style={s.card}>
            <Text style={s.h3}>Connect a client</Text>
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
            <View style={s.metrics}>
              {[
                ["Clients on this page", clients.length],
                ["Active ponds", ponds.filter((p) => p.active).length],
                [
                  "Need review",
                  ponds.filter((p) => consultantIssues(p).length).length,
                ],
                ["Records overdue", ponds.filter(consultantOverdue).length],
              ].map(([label, value]) => (
                <View style={[s.metric, s.summary]} key={label}>
                  <Text style={s.muted}>{label}</Text>
                  <Text style={s.count}>{value}</Text>
                </View>
              ))}
            </View>
            {clients.some((c) => c.error) && (
              <Text style={s.error}>
                Totals are incomplete. Some client data could not be loaded.
              </Text>
            )}
            <Field
              label="Find a client or pond"
              value={search}
              onChange={setSearch}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={s.row}>
                {(["Water", "Growth", "Feeding"] as const).map((v) => (
                  <Button
                    key={v}
                    title={v}
                    primary={lens === v}
                    onPress={() => setLens(v)}
                  />
                ))}
              </View>
            </ScrollView>
            <View style={s.row}>
              {["All", "Review", "Overdue"].map((v) => (
                <Button
                  key={v}
                  title={v}
                  primary={filter === v}
                  onPress={() => setFilter(v)}
                />
              ))}
            </View>
            <Text style={s.muted}>
              Dates are local to each farm. Missing records are not healthy
              readings. Water alerts use farm review targets.
            </Text>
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
            {tab === "Overview" && (
              <View>
                <Text style={s.h2}>Today’s priorities</Text>
                {filtered
                  .filter((p) => consultantIssues(p).length)
                  .slice(0, 6)
                  .map(pondCard)}
                {!filtered.some((p) => consultantIssues(p).length) && (
                  <Text style={s.muted}>
                    No recorded issues match this view. Check overdue records
                    too.
                  </Text>
                )}
              </View>
            )}
            {(tab === "Overview" || tab === "Clients") && (
              <View>
                <Text style={s.h2}>Your companies</Text>
                {clients
                  .filter(
                    (c) =>
                      c.companyName
                        .toLowerCase()
                        .includes(search.toLowerCase()) ||
                      filtered.some((p) => p.companyId === c.companyId),
                  )
                  .map((c) => (
                    <View style={s.card} key={c.companyId}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{
                          expanded: expanded.includes(c.companyId),
                        }}
                        onPress={() =>
                          setExpanded((prev) =>
                            prev.includes(c.companyId)
                              ? prev.filter((id) => id !== c.companyId)
                              : [...prev, c.companyId],
                          )
                        }
                      >
                        <View style={s.between}>
                          <Text style={s.h3}>{c.companyName}</Text>
                          <Ionicons
                            name={
                              expanded.includes(c.companyId)
                                ? "chevron-up"
                                : "chevron-down"
                            }
                            size={18}
                          />
                        </View>
                        <Text style={s.muted}>
                          {c.timeZone} ·{" "}
                          {c.scope.allPonds ? "All ponds" : "Selected ponds"}
                        </Text>
                        <Text style={s.body}>
                          {c.ponds.filter((p) => p.active).length} ponds ·{" "}
                          {
                            c.ponds.filter((p) => consultantIssues(p).length)
                              .length
                          }{" "}
                          need review ·{" "}
                          {c.ponds.filter(consultantOverdue).length} overdue
                        </Text>
                        <Text style={s.muted}>
                          Next follow-up:{" "}
                          {c.notes
                            .filter(
                              (n) => n.status !== "completed" && n.followUpDate,
                            )
                            .sort((a, b) =>
                              a.followUpDate!.localeCompare(b.followUpDate!),
                            )[0]?.followUpDate || "None"}
                        </Text>
                      </Pressable>
                      {c.error && <Text style={s.error}>{c.error}</Text>}
                      {expanded.includes(c.companyId) && (
                        <View>
                          {filtered
                            .filter((p) => p.companyId === c.companyId)
                            .map(pondCard)}
                          {c.scope.allPonds && (
                            <Button
                              title="Add company advice"
                              onPress={() =>
                                setNote({
                                  companyId: c.companyId,
                                  companyName: c.companyName,
                                  pondId: null,
                                })
                              }
                            />
                          )}
                        </View>
                      )}
                    </View>
                  ))}
              </View>
            )}
            {tab === "Watchlist" && (
              <View>
                <Text style={s.h2}>Pinned ponds</Text>
                {filtered
                  .filter((p) =>
                    model.workspace?.pins.includes(key(p.companyId, p.id)),
                  )
                  .map(pondCard)}
                {!filtered.some((p) =>
                  model.workspace?.pins.includes(key(p.companyId, p.id)),
                ) && (
                  <Text style={s.muted}>
                    Tap the star on a pond to keep it here.
                  </Text>
                )}
              </View>
            )}
            {tab === "Follow-ups" && (
              <Notes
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
                  Accept an invitation or request company access. Approved ponds
                  will appear here.
                </Text>
              </View>
            )}
            <View style={s.row}>
              <Button
                title="First page"
                disabled={model.loading}
                onPress={() => void model.refresh(undefined, true)}
              />
              {model.workspace?.nextCursor && (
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
      <View style={s.tabs}>
        {[
          ["Overview", "grid-outline"],
          ["Clients", "business-outline"],
          ["Watchlist", "star-outline"],
          ["Follow-ups", "checkbox-outline"],
        ].map(([name, icon]) => (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === name }}
            onPress={() => {
              setTab(name);
              model.closeManagement();
            }}
            style={s.tab}
          >
            <Ionicons
              name={icon as React.ComponentProps<typeof Ionicons>["name"]}
              size={21}
              color={tab === name ? "#0F4C75" : "#788b98"}
            />
            <Text
              style={[
                s.date,
                tab === name && { color: "#0F4C75", fontWeight: "700" },
              ]}
            >
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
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
          <ScrollView
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
          >
            <Button title="Back to clients" onPress={closeSheet} />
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
                  <Text style={s.eyebrow}>{currentClient?.companyName}</Text>
                  <Text style={s.title}>{model.detail.pond.name}</Text>
                  <Text style={s.muted}>
                    Day {number(model.detail.pond.cultureDay)} · Density{" "}
                    {number(model.detail.pond.density, "/m²")}
                  </Text>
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
                        Oxygen {number(h.oxygen, " mg/L")} · pH {number(h.ph)}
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
                        Directly assigned entries only. Shared costs excluded.
                        Currency:{" "}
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
  screen: { flex: 1, backgroundColor: "#f4f8fc" },
  content: { padding: 18, paddingBottom: 35 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    paddingBottom: 10,
  },
  title: {
    fontSize: 29,
    color: "#0d2137",
    fontWeight: "700",
    marginVertical: 5,
  },
  eyebrow: {
    color: "#506e82",
    fontSize: 10,
    letterSpacing: 1.6,
    fontWeight: "600",
  },
  h2: {
    fontSize: 21,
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
  card: {
    borderWidth: 1,
    borderColor: "#dce5ec",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 15,
    marginVertical: 7,
  },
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
  button: {
    borderWidth: 1,
    borderColor: "#c9d9e4",
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 4,
  },
  primary: { backgroundColor: "#0d2137", borderColor: "#0d2137" },
  buttonText: { color: "#0d2137", fontSize: 13, fontWeight: "600" },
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
  metricValue: {
    color: "#0d2137",
    fontSize: 17,
    fontWeight: "600",
    marginVertical: 2,
  },
  summary: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dce5ec",
    padding: 12,
    borderRadius: 10,
  },
  count: { fontSize: 27, fontWeight: "600", color: "#0d2137" },
  check: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingVertical: 10,
  },
  badge: {
    color: "#80530c",
    backgroundColor: "#fff2d9",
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
  tabs: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#dce5ec",
    paddingVertical: 9,
  },
  tab: { flex: 1, alignItems: "center", padding: 6, minHeight: 48 },
});
