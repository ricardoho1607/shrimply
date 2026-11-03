"use client";

import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";
import {
  BriefcaseBusiness,
  RefreshCw,
  Plus,
  ChevronDown,
  ArrowLeft,
  Star,
  X,
  Download,
} from "lucide-react";
import { app } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { useFarmPermissions } from "@/hooks/useFarmPermissions";
import {
  useConsultants,
  type ConsultantCall,
} from "../../../../../shared/useConsultants";
import {
  consultantIssues,
  consultantOverdue,
  consultantNumber as number,
  consultantPondKey as key,
  type ConsultantPond,
  type ConsultantDetail,
  type ConsultantNote,
} from "../../../../../shared/consultants";
import { consultantCsv } from "../../../../../shared/consultantExport";
import { AccessPanel, NoteEditor, Notes } from "./panels";
import styles from "./workspace.module.css";

const call: ConsultantCall = async <T,>(
  action: string,
  data: Record<string, unknown> = {},
) => {
  const result = await httpsCallable<Record<string, unknown>, T>(
    getFunctions(app),
    action === "insights" ? "consultantInsights" : "consultantWorkspace",
    { timeout: 180000 },
  )({ action, ...data });
  return result.data;
};
const isActive = () =>
  typeof document === "undefined" || document.visibilityState === "visible";
type Tab = "Overview" | "Clients" | "Watchlist" | "Follow-ups" | "Access";
type Lens = "Water" | "Growth" | "Feeding";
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
  const [tab, setTab] = useState<Tab>("Overview");
  const [lens, setLens] = useState<Lens>("Water");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");
  const [expanded, setExpanded] = useState<string[]>([]);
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
  const workspace = model.workspace;
  const clients = workspace?.clients || [];
  const all = clients.flatMap((c) =>
    c.ponds.map((p) => ({ ...p, companyName: c.companyName })),
  );
  const visible = all.filter(
    (p) =>
      `${p.companyName} ${p.name}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "review"
        ? consultantIssues(p).length > 0
        : filter === "overdue"
          ? consultantOverdue(p)
          : p.active),
  );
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
  const priorities = visible
    .filter((p) => consultantIssues(p).length > 0)
    .slice(0, 8);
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
  const download = async () => {
    if (!model.detail || !currentClient) return;
    const exported = await model.exportPond(
      currentClient.companyId,
      model.detail.pond.id,
    );
    if (!exported) return;
    const url = URL.createObjectURL(
      new Blob([consultantCsv(currentClient.companyName, exported)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "shrimply-consultant-pond.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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
          void model.openPond(p.companyId, p.id);
        }}
      >
        <strong>{p.name}</strong>
        <small>
          {p.companyName} · Day {number(p.cultureDay)}
        </small>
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
      <div className={styles.badges}>
        {consultantIssues(p).map((issue) => (
          <span className={styles.warning} key={issue}>
            {issue}
          </span>
        ))}
        {consultantOverdue(p) && (
          <span className={styles.mutedBadge}>Records overdue</span>
        )}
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
    </article>
  );
  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>
            <BriefcaseBusiness size={16} /> CONSULTANT WORKSPACE
          </p>
          <h1>My clients</h1>
          <p className={styles.subtle}>
            A clear view of your farms. A focused plan for today.
          </p>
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
            <Plus size={16} /> Connect a client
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
          <h2>Connect a client</h2>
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
      <div role="navigation" className={styles.tabs} aria-label="Consultant workspace">
        {(
          [
            "Overview",
            "Clients",
            "Watchlist",
            "Follow-ups",
            ...(managementAllowed ? ["Access"] : []),
          ] as Tab[]
        ).map((t) => (
          <button
            key={t}
            aria-current={tab === t ? "page" : undefined}
            onClick={() => {
              setTab(t);
              if (t === "Access" && company?.id)
                void model.openManagement(company.id);
              else model.closeManagement();
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Access" ? (
        <AccessPanel model={model} />
      ) : (
        <>
          <div className={styles.summary}>
            {[
              ["Clients on this page", clients.length],
              ["Active ponds", all.filter((p) => p.active).length],
              [
                "Need review",
                all.filter((p) => consultantIssues(p).length).length,
              ],
              ["Records overdue", all.filter(consultantOverdue).length],
            ].map(([label, count]) => (
              <div key={label}>
                <span>{label}</span>
                <strong>{model.loading && !workspace ? "—" : count}</strong>
              </div>
            ))}
          </div>
          {clients.some((c) => c.error) && (
            <p role="status" className={styles.error}>
              Totals are incomplete. Some client data could not be loaded.
            </p>
          )}
          <div className={styles.toolbar}>
            <input
              aria-label="Filter clients or ponds"
              placeholder="Find a client or pond…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Data view"
              value={lens}
              onChange={(e) => setLens(e.target.value as Lens)}
            >
              {["Water", "Growth", "Feeding"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            <select
              aria-label="Pond filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">Active ponds</option>
              <option value="review">Needs review</option>
              <option value="overdue">Records overdue</option>
            </select>
            <select
              aria-label="Sort companies"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="name">Company name</option>
              <option value="review">Most needing review</option>
            </select>
          </div>
          <p className={styles.subtle}>
            Dates are local to each farm. Missing readings are never counted as
            healthy. Water alerts use the owner’s review targets.
          </p>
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
          {(tab === "Overview" || tab === "Clients") && (
            <section>
              <h2>Your companies</h2>
              {[...clients]
                .sort((a, b) =>
                  sort === "review"
                    ? b.ponds.filter((p) => consultantIssues(p).length).length -
                      a.ponds.filter((p) => consultantIssues(p).length).length
                    : a.companyName.localeCompare(b.companyName),
                )
                .filter(
                  (c) =>
                    !search ||
                    c.companyName
                      .toLowerCase()
                      .includes(search.toLowerCase()) ||
                    visible.some((p) => p.companyId === c.companyId),
                )
                .map((c) => (
                  <section className={styles.client} key={c.companyId}>
                    <button
                      className={styles.clientHeader}
                      aria-expanded={expanded.includes(c.companyId)}
                      onClick={() =>
                        setExpanded((prev) =>
                          prev.includes(c.companyId)
                            ? prev.filter((id) => id !== c.companyId)
                            : [...prev, c.companyId],
                        )
                      }
                    >
                      <span>
                        <strong>{c.companyName}</strong>
                        <small>
                          {c.timeZone} ·{" "}
                          {c.scope.allPonds ? "All ponds" : "Selected ponds"}
                        </small>
                      </span>
                      <span>
                        {c.error ? "—" : c.ponds.filter((p) => p.active).length}
                        <small>active ponds</small>
                      </span>
                      <span>
                        {c.error
                          ? "—"
                          : c.ponds.filter((p) => consultantIssues(p).length)
                              .length}
                        <small>need review</small>
                      </span>
                      <span>
                        {c.error
                          ? "—"
                          : c.ponds.filter(consultantOverdue).length}
                        <small>overdue</small>
                      </span>
                      <span>
                        {c.notes
                          .filter(
                            (n) => n.status !== "completed" && n.followUpDate,
                          )
                          .sort((a, b) =>
                            a.followUpDate!.localeCompare(b.followUpDate!),
                          )[0]?.followUpDate || "—"}
                        <small>next follow-up</small>
                      </span>
                      <ChevronDown size={18} />
                    </button>
                    {c.error && (
                      <p role="alert" className={styles.error}>
                        {c.error}
                      </p>
                    )}
                    {expanded.includes(c.companyId) && (
                      <div>
                        {visible
                          .filter((p) => p.companyId === c.companyId)
                          .map(pondRow)}
                        {!visible.some((p) => p.companyId === c.companyId) && (
                          <p className={styles.empty}>
                            No ponds match this filter.
                          </p>
                        )}
                        {c.scope.allPonds && (
                          <button
                            onClick={() =>
                              setNote({
                                companyId: c.companyId,
                                companyName: c.companyName,
                                pondId: null,
                              })
                            }
                          >
                            Add company advice
                          </button>
                        )}
                      </div>
                    )}
                  </section>
                ))}
            </section>
          )}
          {tab === "Overview" && (
            <section>
              <h2>Today’s priorities</h2>
              {priorities.length ? (
                priorities.map(pondRow)
              ) : (
                <p className={styles.empty}>
                  No recorded issues match this view. Check overdue records
                  before drawing conclusions.
                </p>
              )}
            </section>
          )}
          {tab === "Watchlist" && (
            <section>
              <h2>Pinned ponds</h2>
              {visible
                .filter((p) => workspace?.pins.includes(key(p.companyId, p.id)))
                .map(pondRow)}
              {!visible.some((p) =>
                workspace?.pins.includes(key(p.companyId, p.id)),
              ) && (
                <p className={styles.empty}>
                  Use the star beside a pond to keep it here.
                </p>
              )}
            </section>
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
            <button
              disabled={model.loading}
              onClick={() => void model.refresh(undefined, true)}
            >
              First page
            </button>
            {workspace?.nextCursor && (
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
        <aside className={styles.detail} aria-label="Pond detail">
          <button
            className={styles.actions}
            onClick={() => {
              model.closeDetail();
              setNote(null);
            }}
          >
            <ArrowLeft size={16} /> Back to clients
          </button>
          {model.detailLoading ? (
            <p role="status">Loading pond history…</p>
          ) : (
            model.detail && (
              <>
                <p className={styles.eyebrow}>{currentClient?.companyName}</p>
                <h2>{model.detail.pond.name}</h2>
                <p>
                  Culture day {number(model.detail.pond.cultureDay)} · Density{" "}
                  {number(model.detail.pond.density, "/m²")}
                </p>
                <div className={styles.readings}>
                  {readings(model.detail.pond).map(([label, value, date]) => (
                    <div key={label}>
                      <small>{label}</small>
                      <strong>{value}</strong>
                      <small>{date || "Missing"}</small>
                    </div>
                  ))}
                </div>
                <p className={styles.subtle}>
                  Oxygen shows the lower recorded morning/evening value. pH
                  shows evening when recorded, otherwise morning.
                </p>
                <div className={styles.actions}>
                  <button
                    className={styles.primary}
                    onClick={() =>
                      setNote({
                        companyId: model.detail!.pond.companyId,
                        companyName: currentClient?.companyName,
                        pondId: model.detail!.pond.id,
                        pondName: model.detail!.pond.name,
                      })
                    }
                  >
                    Add advice
                  </button>
                  {currentClient?.permissions.exportReports && (
                    <button
                      disabled={model.busy}
                      onClick={() => void download()}
                    >
                      <Download size={16} /> Export CSV
                    </button>
                  )}
                </div>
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
                      </tr>
                    </thead>
                    <tbody>
                      {model.detail.history.map((h, i) => (
                        <tr key={`${h.date}:${i}`}>
                          <td>{h.date}</td>
                          <td>{number(h.weight)}</td>
                          <td>{number(h.feed)}</td>
                          <td>{number(h.oxygen)}</td>
                          <td>{number(h.ph)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!model.detail.history.length && <p>No records yet.</p>}
                {model.detail.nextOffset !== null && (
                  <button
                    disabled={model.busy}
                    onClick={() => void model.moreHistory()}
                  >
                    Load older records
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
                <Notes
                  notes={model.detail.notes}
                  uid={user?.uid}
                  onEdit={setNote}
                />
                {currentClient?.permissions.useOrson && (
                  <section>
                    <h3>Ask Orson about this pond</h3>
                    <p className={styles.subtle}>
                      Uses this company’s Orson allowance. Only this pond’s
                      operational records are included.
                    </p>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void model.ask(question);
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
                      <button disabled={model.busy}>Ask Orson</button>
                    </form>
                    {model.answer && (
                      <p className={styles.answer}>{model.answer}</p>
                    )}
                  </section>
                )}
              </>
            )
          )}
        </aside>
      )}
    </div>
  );
}
