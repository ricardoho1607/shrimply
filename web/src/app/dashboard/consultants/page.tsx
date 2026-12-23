"use client";

import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import {
  BriefcaseBusiness,
  RefreshCw,
  Plus,
  ChevronRight,
  Waves,
  CircleAlert,
  Clock3,
  ArrowLeft,
  Star,
  X,
  Download,
} from "lucide-react";
import AccessibleDialog from "@/components/AccessibleDialog";
import {
  useConsultantFarms,
  type FarmTab,
} from "../../../../../shared/useConsultantFarms";
import { app } from "@/lib/firebase";
import { callRegionalCallable } from "@/lib/regionalCallable";
import { useConsultantSampling } from "../../../../../shared/useConsultantSampling";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { useFarmPermissions } from "@/hooks/useFarmPermissions";
import {
  useConsultants,
  type ConsultantCall,
} from "../../../../../shared/useConsultants";
import {
  consultantIssues,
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
} from "../../../../../shared/consultants";
import { AccessPanel, NoteEditor, Notes } from "./panels";
import styles from "./workspace.module.css";
import { LabResults } from "./LabResults";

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

const call: ConsultantCall = async <T,>(
  action: string,
  data: Record<string, unknown> = {},
) => {
  const result =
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
        );
  return result.data;
};
const isActive = () =>
  typeof document === "undefined" || document.visibilityState === "visible";
export default function ConsultantWorkspacePage() {
  const { user } = useAuth();
  return <ConsultantSession key={user?.uid || "signed-out"} />;
}
function ConsultantSession() {
  const { user, company, loading: authLoading, emailVerified } = useAuth();
  const hasPermission = useFarmPermissions();
  const model = useConsultants(
    !authLoading && emailVerified ? user?.uid : undefined,
    call,
    isActive,
  );
  const browse = useConsultantFarms(model);
  const {
    tab,
    navigate,
    farm,
    farms,
    blocks,
    block,
    search,
    setSearch,
    lens,
    setLens,
    clients,
    ponds: all,
    visible,
  } = browse;
  const { currentLanguage } = useLanguage();
  const sampling = useConsultantSampling(
    model,
    farm,
    currentLanguage,
    user?.name,
    async (report) => {
      const [
        { downloadMobilePdf, loadMobilePdfBrandAssets },
        { generateSamplingReportHTML },
      ] = await Promise.all([
        import("@/lib/mobilePdfExport"),
        import("@/lib/generated/mobileSamplingReport"),
      ]);
      const html = generateSamplingReportHTML(
        report,
        await loadMobilePdfBrandAssets("landscape"),
        currentLanguage,
      );
      await downloadMobilePdf({
        html,
        filename: "Sampling_Report.pdf",
        orientation: "landscape",
        preserveTemplateScale: true,
      });
    },
  );
  const attentionCount = all.filter(
    (p) => consultantIssues(p).length || consultantOverdue(p),
  ).length;
  const pondView = !!farm || tab === "Watchlist" || tab === "Attention";
  const [connect, setConnect] = useState(false);
  const [companySearch, setCompanySearch] = useState("");
  const [found, setFound] = useState<{ id: string; name: string }[]>([]);
  const [connectError, setConnectError] = useState("");
  const [finding, setFinding] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparison, setComparison] = useState<{
    uid: string;
    details: ConsultantDetail[];
  } | null>(null);
  const [compareBusy, setCompareBusy] = useState(false);
  const [alignment, setAlignment] = useState<"date" | "cultureDay">(
    "cultureDay",
  );
  const [historyMetric, setHistoryMetric] = useState<
    "weight" | "oxygen" | "feed"
  >("weight");
  const [note, setNote] = useState<Partial<ConsultantNote> | null>(null);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const workspace = model.workspace;
  const selectedPonds = all.filter((p) =>
    selected.includes(key(p.companyId, p.id)),
  );
  const compared =
    comparison && comparison.uid === user?.uid
      ? comparison.details.filter((d) =>
          selectedPonds.some(
            (p) => p.companyId === d.pond.companyId && p.id === d.pond.id,
          ),
        )
      : [];
  const notes = clients
    .flatMap((c) => c.notes)
    .sort((a, b) =>
      (a.followUpDate || "9999").localeCompare(b.followUpDate || "9999"),
    );
  const currentClient = clients.find(
    (c) => c.companyId === model.detail?.pond.companyId,
  );
  const noteAllowed =
    !!note &&
    clients.some(
      (c) =>
        c.companyId === note.companyId &&
        !c.error &&
        (note.pondId
          ? c.ponds.some((p) => p.id === note.pondId)
          : c.scope.allPonds),
    );
  const managementAllowed = !!company?.id && hasPermission("manageTeam");
  const comparedRows = (() => {
    const keys = new Set(
      compared.flatMap((d) =>
        d.history
          .map((h) => h[alignment])
          .filter((v) => v !== null)
          .map(String),
      ),
    );
    return [...keys]
      .sort((a, b) =>
        alignment === "date" ? b.localeCompare(a) : Number(b) - Number(a),
      )
      .slice(0, 30);
  })();
  const toggleSelected = (p: ConsultantPond) => {
    const k = key(p.companyId, p.id);
    setSelected((prev) =>
      prev.includes(k)
        ? prev.filter((v) => v !== k)
        : prev.length < 4
          ? [...prev, k]
          : prev,
    );
    setComparison(null);
  };
  const compare = async () => {
    setCompareBusy(true);
    setConnectError("");
    try {
      const details = await Promise.all(
        selectedPonds.map((p) =>
          call<ConsultantDetail>("detail", {
            companyId: p.companyId,
            pondId: p.id,
          }),
        ),
      );
      setComparison({ uid: user!.uid, details });
    } catch (e) {
      setComparison(null);
      setConnectError(
        e instanceof Error ? e.message : "Comparison could not be loaded.",
      );
    } finally {
      setCompareBusy(false);
    }
  };
  const readings = (p: ConsultantPond) =>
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
    <div className={styles.segment} role="group" aria-label="Pond readings">
      {(["Water", "Growth", "Feeding"] as const).map((v) => (
        <button
          key={v}
          aria-pressed={(!detail || !model.labs) && lens === v}
          disabled={detail && model.labLoading}
          onClick={() => {
            if (detail) model.closeLabs();
            setLens(v);
          }}
        >
          {v}
        </button>
      ))}
      {detail && (
        <button
          aria-pressed={!!model.labs}
          disabled={model.busy}
          onClick={() => {
            if (!model.labs) void model.loadLabs();
          }}
        >
          {model.labLoading && !model.labs ? "Loading…" : "Lab results"}
        </button>
      )}
    </div>
  );
  const flags = (p: ConsultantPond, expanded = false) => {
    const { all, visible, more } = pondBadges(p);
    const gaps = recordGaps(p);
    return (
      <div className={expanded ? styles.alertList : styles.badges}>
        {(expanded ? all : visible).map((alert, i) => (
          <div
            key={alert.code + i}
            className={expanded ? styles.alert : undefined}
          >
            <span className={styles.warning} data-level={alert.severity}>
              {expanded && alertLabel(alert.severity) + " · "}
              {alert.title}
            </span>
            {expanded && (
              <>
                {alert.date && <small> {alert.date}</small>}
                {alert.findings.some((a) => a.detail) && (
                  <div>
                    {alert.findings
                      .map((a) => a.detail)
                      .filter(Boolean)
                      .join(" ")}
                  </div>
                )}
                <div>
                  {[...new Set(alert.findings.map((a) => a.action))].join(" ")}
                </div>
              </>
            )}
          </div>
        ))}
        {!expanded && more > 0 && (
          <span className={styles.mutedBadge}>+{more} more</span>
        )}
        {consultantOverdue(p) && (
          <span className={styles.mutedBadge}>
            Overdue · {overdueReadings(p).join(", ")}
          </span>
        )}
        {gaps.length > 0 && (
          <span className={styles.mutedBadge}>
            Check data · {gaps.join(", ")}
          </span>
        )}
      </div>
    );
  };
  const pondRow = (p: (typeof all)[number]) => (
    <article className={styles.pondRow} key={key(p.companyId, p.id)}>
      <label className={styles.check}>
        <input
          type="checkbox"
          aria-label={`Compare ${p.companyName}, ${p.name}`}
          checked={selected.includes(key(p.companyId, p.id))}
          disabled={
            !selected.includes(key(p.companyId, p.id)) &&
            selectedPonds.length >= 4
          }
          onChange={() => toggleSelected(p)}
        />
      </label>
      <button
        className={styles.pondName}
        disabled={model.busy}
        onClick={() => {
          setNote(null);
          setQuestion("");
          setAsking(false);
          void model.openPond(p.companyId, p.id);
        }}
      >
        <strong>{p.name}</strong>
        <small>
          {farm ? "" : p.companyName + " · "}
          {p.blockName && p.blockName + " · "}Day {number(p.cultureDay)}
        </small>
        {flags(p)}
      </button>
      <div className={styles.readings}>
        {readings(p).map(([label, value, date]) => (
          <div key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
            <small>{date || "No record"}</small>
          </div>
        ))}
      </div>
      <button
        className={styles.iconButton}
        aria-label={`${workspace?.pins.includes(key(p.companyId, p.id)) ? "Unpin" : "Pin"} ${p.name}`}
        aria-pressed={workspace?.pins.includes(key(p.companyId, p.id))}
        disabled={model.busy}
        onClick={() =>
          void model.mutate("pin", {
            companyId: p.companyId,
            pondId: p.id,
            pinned: !workspace?.pins.includes(key(p.companyId, p.id)),
          })
        }
      >
        <Star
          size={18}
          fill={
            workspace?.pins.includes(key(p.companyId, p.id))
              ? "currentColor"
              : "none"
          }
        />
      </button>
      <ChevronRight size={16} aria-hidden />
    </article>
  );
  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <div
          role="navigation"
          className={styles.tabs}
          aria-label="Consultant workspace"
        >
          {(
            [
              "Farms",
              "Attention",
              "Watchlist",
              "Follow-ups",
              ...(managementAllowed ? ["Access"] : []),
            ] as FarmTab[]
          ).map((t) => (
            <button
              key={t}
              aria-current={tab === t ? "page" : undefined}
              onClick={() => {
                navigate(t);
                if (t === "Access" && company?.id)
                  void model.openManagement(company.id);
                else model.closeManagement();
              }}
            >
              {t}
              {t === "Attention" && attentionCount > 0 && (
                <span className={styles.total}>{attentionCount}</span>
              )}
            </button>
          ))}
        </div>
        <div className={styles.actions}>
          <button
            disabled={model.loading || model.busy}
            onClick={() => {
              setComparison(null);
              void model.refresh();
            }}
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            className={styles.primary}
            onClick={() => setConnect(!connect)}
          >
            <Plus size={16} /> Connect farm
          </button>
        </div>
      </header>
      {model.error && (
        <div className={styles.error} role="alert">
          {model.error}
        </div>
      )}
      {connectError && (
        <div className={styles.error} role="alert">
          {connectError}
        </div>
      )}
      {connect && (
        <section className={styles.panel}>
          <h2>Connect farm</h2>
          <p>
            Ask the owner to invite your account email, or find a company and
            request access. The owner chooses what to share.
          </p>
          <form
            className={styles.actions}
            onSubmit={async (e) => {
              e.preventDefault();
              setFinding(true);
              setConnectError("");
              try {
                const r = await call<{ companies: typeof found }>("search", {
                  search: companySearch,
                });
                setFound(r.companies);
                if (!r.companies.length)
                  setConnectError(
                    "No matches. Use the start of the company name with its original capital letters.",
                  );
              } catch (e) {
                setConnectError(
                  e instanceof Error ? e.message : "Search failed.",
                );
              } finally {
                setFinding(false);
              }
            }}
          >
            <input
              aria-label="Company name"
              placeholder="Start of company name"
              value={companySearch}
              onChange={(e) => setCompanySearch(e.target.value)}
              minLength={3}
              required
            />
            <button disabled={finding}>Find company</button>
          </form>
          {found.map((c) => (
            <div className={styles.inlineRow} key={c.id}>
              <strong>{c.name}</strong>
              <button
                disabled={model.busy}
                onClick={() =>
                  void model
                    .mutate("request", { companyId: c.id })
                    .then((ok) => {
                      if (ok)
                        setFound((prev) => prev.filter((v) => v.id !== c.id));
                    })
                }
              >
                Request access
              </button>
            </div>
          ))}
        </section>
      )}
      {workspace?.invitations.map((invite) => (
        <section key={invite.id} className={styles.invitation}>
          <div>
            <strong>{invite.companyName}</strong>
            <p>
              {invite.status === "requested"
                ? "Waiting for the owner to approve your request."
                : `Invitation · ${invite.allPonds ? "All current and future ponds" : `${invite.pondIds.length} selected pond records`}`}
            </p>
            {invite.status === "invited" && (
              <small>
                Finance {invite.permissions.viewFinance ? "on" : "off"} ·
                Exports {invite.permissions.exportReports ? "on" : "off"} ·
                Orson {invite.permissions.useOrson ? "on" : "off"}
              </small>
            )}
          </div>
          <div className={styles.actions}>
            {invite.status === "invited" && (
              <button
                className={styles.primary}
                disabled={model.busy}
                onClick={() =>
                  void model.mutate("accept", { invitationId: invite.id })
                }
              >
                Accept
              </button>
            )}
            <button
              disabled={model.busy}
              onClick={() =>
                void model.mutate("decline", { invitationId: invite.id })
              }
            >
              {invite.status === "requested" ? "Withdraw" : "Decline"}
            </button>
          </div>
        </section>
      ))}
      {tab === "Access" ? (
        <AccessPanel model={model} />
      ) : (
        <>
          {clients.some((c) => c.error) && (
            <p role="status" className={styles.error}>
              Some farm data could not be loaded. Refresh to try again.
            </p>
          )}
          {farm && (
            <div className={styles.farmHeading}>
              <button className={styles.back} onClick={() => navigate("Farms")}>
                <ArrowLeft size={16} /> All farms
              </button>
              <div>
                <h1>{farm.companyName}</h1>
                <small>
                  {farm.scope.allPonds ? "All ponds" : "Selected ponds"}
                </small>
              </div>
              {farm.permissions.exportReports && !!sampling.ponds.length && (
                <button
                  aria-haspopup="dialog"
                  disabled={model.busy}
                  onClick={sampling.open}
                >
                  <Download size={16} /> {sampling.tr("Sampling PDF")}
                </button>
              )}
              {farm.scope.allPonds && (
                <button
                  onClick={() =>
                    setNote({
                      companyId: farm.companyId,
                      companyName: farm.companyName,
                      pondId: null,
                    })
                  }
                >
                  <Plus size={15} /> Farm advice
                </button>
              )}
            </div>
          )}
          {sampling.visible && farm && (
            <AccessibleDialog
              title={sampling.tr("Sampling report")}
              onClose={() => {
                if (!model.busy) sampling.close();
              }}
              dismissOnBackdrop={!model.busy}
              className={styles.recap}
              style={{
                margin: "auto",
                width: "min(474px, calc(100vw - 28px))",
                height: "fit-content",
                maxHeight: "90dvh",
              }}
            >
              <div className={styles.recapHeader}>
                <div>
                  <h2>{sampling.tr("Sampling report")}</h2>
                  <small>{farm.companyName}</small>
                </div>
                <button
                  aria-label={sampling.tr("Close")}
                  className={styles.iconButton}
                  disabled={model.busy}
                  onClick={sampling.close}
                >
                  <X size={19} />
                </button>
              </div>
              <div className={styles.reportDates}>
                <label>
                  {sampling.tr("Start date")}
                  <input
                    type="date"
                    value={sampling.from}
                    max={sampling.to || sampling.today}
                    disabled={model.busy}
                    onChange={(e) => sampling.setFrom(e.target.value)}
                  />
                </label>
                <label>
                  {sampling.tr("End date")}
                  <input
                    type="date"
                    value={sampling.to}
                    min={sampling.from}
                    max={sampling.today}
                    disabled={model.busy}
                    onChange={(e) => sampling.setTo(e.target.value)}
                  />
                </label>
              </div>
              <div className={styles.recapHeader}>
                <strong>
                  {sampling.tr("{count} of {total} ponds", {
                    count: sampling.count,
                    total: sampling.ponds.length,
                  })}
                </strong>
                <button onClick={sampling.toggleAll} disabled={model.busy}>
                  {sampling.tr(sampling.all ? "Clear all" : "Select all")}
                </button>
              </div>
              <div className={styles.reportPonds}>
                {sampling.ponds.map((p) => (
                  <label key={p.id} className={styles.check}>
                    <input
                      type="checkbox"
                      checked={sampling.selected.has(p.id)}
                      disabled={model.busy}
                      onChange={() => sampling.toggle(p.id)}
                    />
                    <strong>{p.name}</strong>
                    <small>{p.blockName}</small>
                  </label>
                ))}
              </div>
              <p className={styles.subtle}>
                {sampling.tr(
                  "Only ponds with weight samples in this period are included.",
                )}
              </p>
              {(sampling.invalid || model.error) && (
                <p role="alert" className={styles.error}>
                  {sampling.tr(
                    sampling.invalid
                      ? "Check the ponds and sampling dates."
                      : model.error,
                  )}
                </p>
              )}
              <button
                className={styles.primary}
                onClick={() => void sampling.submit()}
                disabled={model.busy || !sampling.count || sampling.invalid}
              >
                <Download size={16} />
                {sampling.tr(model.busy ? "Preparing PDF…" : "Generate PDF")}
              </button>
            </AccessibleDialog>
          )}
          {farm && (blocks.length > 1 || block?.key) && (
            <div className={styles.blockBar}>
              <div
                className={styles.blocks}
                role="group"
                aria-label="Filter by block"
              >
                {blocks.length > 1 && (
                  <button
                    aria-pressed={!block}
                    onClick={() => browse.selectBlock()}
                  >
                    All ponds
                  </button>
                )}
                {blocks.map((b) => (
                  <button
                    key={b.key || "unassigned"}
                    aria-pressed={block === b}
                    onClick={() => browse.selectBlock(b.key)}
                  >
                    {b.name} <span>{b.ponds.length}</span>
                    {reviewCount(b.ponds) > 0 ? (
                      <CircleAlert
                        size={14}
                        color="#aa480c"
                        aria-label="Needs review"
                      />
                    ) : b.ponds.some(consultantOverdue) ? (
                      <Clock3 size={14} aria-label="Overdue" />
                    ) : null}
                  </button>
                ))}
              </div>
              {browse.recapHint && <small>{browse.recapHint}</small>}
              {block?.key && farm.permissions.useOrson && (
                <button
                  className={styles.primary}
                  aria-haspopup="dialog"
                  disabled={browse.recapDisabled}
                  onClick={() => void browse.openRecap()}
                >
                  {browse.recapLabel}
                </button>
              )}
            </div>
          )}
          {browse.recap !== null && farm && block && (
            <AccessibleDialog
              title={`Orson recap for ${block.name}`}
              onClose={browse.closeRecap}
              dismissOnBackdrop
              className={styles.recap}
              style={{
                margin: "auto",
                width: "min(420px, calc(100vw - 32px))",
                height: "fit-content",
                maxHeight: "75dvh",
              }}
            >
              <div className={styles.recapHeader}>
                <div>
                  <h2>Orson recap</h2>
                  <small>
                    {farm.companyName} · {block.name}
                  </small>
                </div>
                <button
                  aria-label="Close recap"
                  className={styles.iconButton}
                  onClick={browse.closeRecap}
                >
                  <X size={19} />
                </button>
              </div>
              <div className={styles.recapBody}>
                <p role="status">
                  {browse.recap || "Reviewing this block’s ponds…"}
                </p>
                {browse.recapActions.length > 0 && (
                  <>
                    <h3>Next actions</h3>
                    {browse.recapActions.map(
                      ({ severity, ponds, action }, index) => (
                        <div className={styles.action} key={index}>
                          <strong>{ponds.join(", ")}</strong>
                          <span
                            className={styles.warning}
                            data-level={severity}
                          >
                            {alertLabel(severity)}
                          </span>
                          <div>{action}</div>
                        </div>
                      ),
                    )}
                  </>
                )}
              </div>
            </AccessibleDialog>
          )}
          {workspace && clients.length > 0 && (
            <div className={styles.toolbar}>
              {tab === "Farms" && !farm && (
                <strong>
                  {clients.length} {clients.length === 1 ? "farm" : "farms"} ·{" "}
                  {all.filter((p) => p.active).length} active ponds
                  {(model.paged || workspace.nextCursor) && " on this page"}
                </strong>
              )}
              <input
                aria-label="Search workspace"
                placeholder={
                  tab === "Farms" && !farm ? "Find a farm…" : "Find a pond…"
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {pondView && lenses()}
            </div>
          )}
          {selectedPonds.length > 0 && (
            <div className={styles.selection}>
              <strong>{selectedPonds.length} ponds selected</strong>
              <button
                disabled={selectedPonds.length < 2 || compareBusy}
                onClick={() => void compare()}
              >
                {compareBusy ? "Loading…" : "Compare ponds"}
              </button>
              <button
                onClick={() => {
                  setSelected([]);
                  setComparison(null);
                }}
              >
                Clear
              </button>
              <small>Up to 4 ponds</small>
            </div>
          )}
          {compared.length >= 2 && (
            <section className={styles.panel}>
              <div className={styles.inlineRow}>
                <h2>Compare ponds</h2>
                <button
                  onClick={() => setComparison(null)}
                  aria-label="Close comparison"
                >
                  <X size={18} />
                </button>
              </div>
              <p className={styles.subtle}>
                Estimates are labelled. Sampling dates and culture stages may
                differ. FCR is feed conversion ratio.
              </p>
              <div className={styles.tableScroll}>
                <table>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      {compared.map((d) => (
                        <th key={key(d.pond.companyId, d.pond.id)}>
                          {
                            clients.find(
                              (c) => c.companyId === d.pond.companyId,
                            )?.companyName
                          }
                          <br />
                          {d.pond.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        "cultureDay",
                        "density",
                        "growth",
                        "survival",
                        "biomass",
                        "fcr",
                      ] as const
                    ).map((metric, index) => (
                      <tr key={metric}>
                        <th>
                          {
                            [
                              "Culture day",
                              "Stocking density (per m²)",
                              "Growth (g/day)",
                              "Est. survival (%)",
                              "Est. biomass (kg)",
                              "Est. FCR",
                            ][index]
                          }
                        </th>
                        {compared.map((d) => (
                          <td key={key(d.pond.companyId, d.pond.id)}>
                            {number(d.pond[metric])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className={styles.actions}>
                <select
                  aria-label="Align comparison"
                  value={alignment}
                  onChange={(e) =>
                    setAlignment(e.target.value as typeof alignment)
                  }
                >
                  <option value="cultureDay">Align by culture day</option>
                  <option value="date">Align by calendar date</option>
                </select>
                <select
                  aria-label="Compare metric"
                  value={historyMetric}
                  onChange={(e) =>
                    setHistoryMetric(e.target.value as typeof historyMetric)
                  }
                >
                  <option value="weight">Weight (g)</option>
                  <option value="oxygen">Oxygen (mg/L)</option>
                  <option value="feed">Feed (kg)</option>
                </select>
              </div>
              <div className={styles.tableScroll}>
                <table>
                  <thead>
                    <tr>
                      <th>
                        {alignment === "date" ? "Record date" : "Culture day"}
                      </th>
                      {compared.map((d) => (
                        <th key={key(d.pond.companyId, d.pond.id)}>
                          {d.pond.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comparedRows.map((row) => (
                      <tr key={row}>
                        <th>{row}</th>
                        {compared.map((d) => {
                          const record = d.history.find(
                            (h) => String(h[alignment]) === row,
                          );
                          return (
                            <td key={key(d.pond.companyId, d.pond.id)}>
                              {number(record?.[historyMetric] ?? null)}
                              <small>{record?.date}</small>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <small>
                Shows up to 30 aligned rows from each pond’s latest 90 records.
              </small>
            </section>
          )}
          {tab === "Farms" && !farm && clients.length > 0 && (
            <>
              <section className={styles.farmList} aria-label="Approved farms">
                {farms.map((c) => (
                  <button
                    className={styles.farmRow}
                    key={c.companyId}
                    disabled={!!c.error}
                    onClick={() => navigate("Farms", c.companyId)}
                  >
                    <span className={styles.farmIcon}>
                      <Waves size={22} />
                    </span>
                    <span className={styles.farmName}>
                      <strong>{c.companyName}</strong>
                      {c.error ? (
                        <small>Unavailable</small>
                      ) : (
                        <>
                          <small>
                            {c.active} {c.active === 1 ? "pond" : "ponds"}
                            {c.blocks > 0 &&
                              ` · ${c.blocks} ${c.blocks === 1 ? "block" : "blocks"}`}
                            {!c.scope.allPonds && " · Selected ponds"}
                          </small>
                          <span className={styles.signals}>
                            {!!c.review && (
                              <span className={styles.warning}>
                                <CircleAlert size={14} />
                                {c.review} to review
                              </span>
                            )}
                            {!!c.overdue && (
                              <span className={styles.mutedBadge}>
                                <Clock3 size={14} />
                                {c.overdue} overdue
                              </span>
                            )}
                            {!c.review && !c.overdue && (
                              <small>
                                {c.active ? "No flags" : "No active ponds"}
                              </small>
                            )}
                          </span>
                        </>
                      )}
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </section>
              {!farms.length && (
                <p className={styles.empty}>No farms match your search.</p>
              )}
            </>
          )}
          {pondView && !!workspace && (
            <section className={styles.farmList}>
              {visible.map(pondRow)}
              {!visible.length && (
                <p className={styles.empty}>
                  {search
                    ? "No ponds match your search."
                    : tab === "Watchlist"
                      ? "Star a pond to keep it here."
                      : tab === "Attention"
                        ? "No review flags or overdue records on this page."
                        : "No approved active ponds."}
                </p>
              )}
            </section>
          )}
          {pondView && (
            <p className={styles.subtle}>
              Flags include pond warnings, lab results, performance and farm
              targets. Overdue means oxygen, pH or feed records are missing or
              late. Dates are local to the farm.
            </p>
          )}
          {tab === "Follow-ups" && (
            <Notes
              notes={notes.filter((n) =>
                `${n.companyName} ${n.pondName || ""}`
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )}
              uid={user?.uid}
              onEdit={setNote}
            />
          )}
          {model.loading && !workspace && (
            <p role="status" className={styles.empty}>
              Loading approved clients…
            </p>
          )}
          {workspace && !clients.length && (
            <section className={styles.empty}>
              <BriefcaseBusiness size={32} />
              <h2>Your client workspace starts here</h2>
              <p>
                Accept an invitation or request access to a company. Its
                approved ponds will appear here.
              </p>
            </section>
          )}
          <div className={styles.actions}>
            {!farm && model.paged && (
              <button
                disabled={model.loading}
                onClick={() => void model.refresh(undefined, true)}
              >
                First page
              </button>
            )}
            {!farm && workspace?.nextCursor && (
              <button
                disabled={model.loading}
                onClick={() => void model.refresh(workspace.nextCursor!, true)}
              >
                Next clients
              </button>
            )}
            <small>
              {workspace
                ? `Refreshed ${new Date(workspace.fetchedAt).toLocaleTimeString()}`
                : ""}
            </small>
          </div>
        </>
      )}
      {note && noteAllowed && (
        <NoteEditor
          key={note.id || `${note.companyId}:${note.pondId}`}
          note={note}
          busy={model.busy}
          error={model.error}
          onClose={() => setNote(null)}
          onSave={async (value) => {
            if (await model.saveNote(value)) setNote(null);
          }}
        />
      )}
      {(model.detailLoading || model.detail) && (
        <AccessibleDialog
          title="Pond detail"
          className={styles.detail}
          onClose={model.closeDetail}
          style={{ marginLeft: "auto", width: "min(560px,100vw)" }}
        >
          <button
            className={styles.actions}
            onClick={() => {
              model.closeDetail();
              setNote(null);
            }}
          >
            <ArrowLeft size={16} /> Back to ponds
          </button>
          {model.detailLoading ? (
            <p role="status">Loading pond history…</p>
          ) : (
            model.detail && (
              <>
                <p className={styles.eyebrow}>{currentClient?.companyName}</p>
                <h2>
                  {model.detail.pond.name}
                  {model.detail.pond.blockName &&
                    " · " + model.detail.pond.blockName}
                </h2>
                {model.error && (
                  <p className={styles.error} role="alert">
                    {model.error}
                  </p>
                )}
                <p>
                  Culture day {number(model.detail.pond.cultureDay)} · Density{" "}
                  {number(model.detail.pond.density, "/m²")}
                </p>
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
                    <div className={styles.readings}>
                      {readings(model.detail.pond).map(
                        ([label, value, date]) => (
                          <div key={label}>
                            <small>{label}</small>
                            <strong>{value}</strong>
                            <small>{date || "Missing"}</small>
                          </div>
                        ),
                      )}
                    </div>
                    <p className={styles.subtle}>
                      Oxygen shows the lower reading. pH and temperature use the
                      evening reading when available.
                    </p>
                    {currentClient?.permissions.useOrson && (
                      <section>
                        <button
                          className={styles.primary}
                          aria-expanded={asking}
                          onClick={() => setAsking(!asking)}
                        >
                          Ask Orson
                        </button>
                        {asking && (
                          <>
                            <p className={styles.subtle}>
                              Uses this company’s Orson allowance. Only this
                              pond’s operational records are included.
                            </p>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (question.trim() && !model.busy)
                                  void model.ask(question.trim());
                              }}
                            >
                              <textarea
                                required
                                aria-label="Question for Orson"
                                value={question}
                                maxLength={2000}
                                onChange={(e) => setQuestion(e.target.value)}
                                placeholder="What changed in the latest records?"
                              />
                              <button disabled={model.busy || !question.trim()}>
                                Send question
                              </button>
                            </form>
                            {model.answer && (
                              <p className={styles.answer}>{model.answer}</p>
                            )}
                          </>
                        )}
                      </section>
                    )}
                    <h3>Recent records</h3>
                    <div className={styles.tableScroll}>
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Weight (g)</th>
                            <th>Feed (kg)</th>
                            <th>O₂ (mg/L)</th>
                            <th>pH</th>
                            <th>Temp (°C)</th>
                            <th>Salinity (ppt)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {model.visibleHistory.map((h, i) => (
                            <tr key={`${h.date}:${i}`}>
                              <td>{h.date}</td>
                              <td>{number(h.weight)}</td>
                              <td>{number(h.feed)}</td>
                              <td>{number(h.oxygen)}</td>
                              <td>{number(h.ph)}</td>
                              <td>{number(h.temperature)}</td>
                              <td>{number(h.salinity)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {!model.detail.history.length && <p>No records yet.</p>}
                    {model.hasMoreHistory && (
                      <button
                        disabled={model.busy}
                        onClick={() => void model.moreHistory()}
                      >
                        Show more
                      </button>
                    )}
                    {model.detail.finance && (
                      <section>
                        <h3>Recorded pond finance</h3>
                        <p className={styles.subtle}>
                          Entries directly assigned to this pond. Shared company
                          costs are excluded. Currency:{" "}
                          {model.detail.finance.currency || "Not configured"}.
                        </p>
                        {model.detail.finance.entries.map((e, i) => (
                          <p key={i}>
                            {e.date} · {e.kind} · {e.description} · {e.amount}
                          </p>
                        ))}
                        {!model.detail.finance.entries.length && (
                          <p>No directly assigned entries.</p>
                        )}
                        {model.detail.finance.truncated && (
                          <p>Showing the first 100 entries of each type.</p>
                        )}
                      </section>
                    )}
                  </>
                )}
              </>
            )
          )}
        </AccessibleDialog>
      )}
    </div>
  );
}
