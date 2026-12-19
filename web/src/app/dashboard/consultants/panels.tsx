"use client";
import AccessibleDialog from "@/components/AccessibleDialog";
import { useState } from "react";
import { X } from "lucide-react";
import type { useConsultants } from "../../../../../shared/useConsultants";
import type {
  ConsultantNote,
  ConsultantPermissions,
  ConsultantScope,
  ConsultantTargets,
} from "../../../../../shared/consultants";
import styles from "./workspace.module.css";

export function Notes({
  notes,
  uid,
  onEdit,
  owner = false,
}: {
  notes: ConsultantNote[];
  uid?: string;
  onEdit: (note: ConsultantNote) => void;
  owner?: boolean;
}) {
  return (
    <section>
      <h2>Advice & follow-ups</h2>
      {!notes.length && (
        <p className={styles.empty}>No advice in this view yet.</p>
      )}
      {notes.map((n) => (
        <article className={styles.note} key={`${n.companyId}:${n.id}`}>
          <div className={styles.inlineRow}>
            <strong>
              {n.companyName}
              {n.pondName ? ` · ${n.pondName}` : " · Company advice"}
            </strong>
            <span className={styles.mutedBadge}>
              {n.visibility === "draft" ? "Private draft" : n.status}
            </span>
          </div>
          <p>{n.observation}</p>
          <p>
            <strong>Recommendation:</strong> {n.recommendation}
          </p>
          <small>
            {n.authorName} · {new Date(n.updatedAt).toLocaleDateString()}
            {n.followUpDate ? ` · Follow up ${n.followUpDate}` : ""}
          </small>
          {n.outcome && (
            <p>
              <strong>Outcome:</strong> {n.outcome}
            </p>
          )}
          {(n.authorId === uid || owner) && (
            <button onClick={() => onEdit(n)}>
              {n.authorId === uid
                ? "Edit / follow up"
                : "Acknowledge / add outcome"}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}

export function NoteEditor({
  note,
  busy,
  onClose,
  onSave,
  ownerReply = false,
  error,
}: {
  note: Partial<ConsultantNote>;
  busy: boolean;
  onClose: () => void;
  onSave: (
    value: Partial<ConsultantNote> & { companyId: string },
  ) => Promise<void>;
  ownerReply?: boolean;
  error?: string;
}) {
  const [observation, setObservation] = useState(note.observation || "");
  const [recommendation, setRecommendation] = useState(
    note.recommendation || "",
  );
  const [followUpDate, setFollowUpDate] = useState(note.followUpDate || "");
  const [status, setStatus] = useState(note.status || "open");
  const [outcome, setOutcome] = useState(note.outcome || "");
  const save = (visibility: "draft" | "shared") =>
    onSave({
      ...note,
      companyId: note.companyId!,
      observation,
      recommendation,
      followUpDate: followUpDate || null,
      status,
      outcome,
      visibility,
    });
  return (
    <AccessibleDialog
      title="Edit advice"
      busy={busy}
      onClose={onClose}
      className={styles.editor}
      style={{
        margin: 0,
        width: "min(650px,94vw)",
        height: "auto",
        maxHeight: "90vh",
        border: "1px solid #bbccd7",
      }}
    >
      <div className={styles.inlineRow}>
        <div>
          <h2>
            {ownerReply
              ? "Follow up on advice"
              : note.id
                ? "Edit advice"
                : "New advice"}
          </h2>
          <p>
            {note.companyName} · {note.pondName || "Company advice"}
          </p>
        </div>
        <button
          aria-label="Close advice editor"
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save("shared");
        }}
      >
        <label>
          Observation
          <textarea
            required
            disabled={ownerReply}
            value={observation}
            maxLength={2000}
            onChange={(e) => setObservation(e.target.value)}
          />
        </label>
        <label>
          Recommendation
          <textarea
            required
            disabled={ownerReply}
            value={recommendation}
            maxLength={4000}
            onChange={(e) => setRecommendation(e.target.value)}
          />
        </label>
        <label>
          Follow-up date
          <input
            type="date"
            disabled={ownerReply}
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
          />
        </label>
        <label>
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
          >
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <label>
          Outcome / reply
          <textarea
            required={status === "completed"}
            value={outcome}
            maxLength={2000}
            onChange={(e) => setOutcome(e.target.value)}
          />
        </label>
        <p className={styles.subtle}>
          {note.visibility === "shared"
            ? "Changes remain visible to this farm."
            : "Drafts are private. Sharing makes this advice visible to approved people in this farm."}
        </p>
        <div className={styles.actions}>
          {note.visibility !== "shared" && (
            <button
              type="button"
              disabled={busy || !observation.trim() || !recommendation.trim()}
              onClick={() => void save("draft")}
            >
              Save draft
            </button>
          )}
          <button className={styles.primary} disabled={busy}>
            {busy
              ? "Saving…"
              : note.visibility === "shared"
                ? "Save changes"
                : "Share with farm"}
          </button>
          <button type="button" disabled={busy} onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </AccessibleDialog>
  );
}

export function AccessPanel({
  model,
}: {
  model: ReturnType<typeof useConsultants>;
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
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null);
  const [targetDraft, setTargetDraft] = useState<ConsultantTargets | null>(
    null,
  );
  const [note, setNote] = useState<ConsultantNote | null>(null);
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
  if (!data) return <p role="status">Loading company access…</p>;
  const targets = targetDraft || data.targets;
  return (
    <div>
      <section className={styles.panel}>
        <h2>Consultant access · {data.companyName}</h2>
        <p>
          Invitations appear in the consultant’s workspace when they sign in
          with the invited email. They expire after seven days.
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await model.mutate(
              requestId ? "approve" : editing ? "updateAccess" : "invite",
              {
                companyId: data.companyId,
                ...(requestId
                  ? { invitationId: requestId }
                  : editing
                    ? { consultantId: editing }
                    : { email }),
                scope,
                permissions,
              },
            );
            if (ok) reset();
          }}
        >
          {!editing && !requestId && (
            <label>
              Consultant email
              <input
                type="email"
                required
                value={email}
                maxLength={254}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="consultant@example.com"
              />
            </label>
          )}
          {(editing || requestId) && (
            <p>
              <strong>
                {requestId
                  ? "Approve this access request"
                  : "Edit consultant access"}
              </strong>
            </p>
          )}
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={scope.allPonds}
              onChange={(e) =>
                setScope({ allPonds: e.target.checked, pondIds: [] })
              }
            />{" "}
            All current and future ponds
          </label>
          {!scope.allPonds && (
            <fieldset>
              <legend>Select pond records</legend>
              <p className={styles.subtle}>
                New pond records and future cycles require a new selection.
              </p>
              <div className={styles.pondPicker}>
                {data.ponds.map((p) => (
                  <label className={styles.check} key={p.id}>
                    <input
                      type="checkbox"
                      checked={scope.pondIds.includes(p.id)}
                      onChange={(e) =>
                        setScope((prev) => ({
                          ...prev,
                          pondIds: e.target.checked
                            ? [...prev.pondIds, p.id]
                            : prev.pondIds.filter((id) => id !== p.id),
                        }))
                      }
                    />
                    {p.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend>Additional permissions</legend>
            {(
              [
                [
                  "viewFinance",
                  "View finance directly assigned to approved ponds",
                ],
                ["exportReports", "Export approved operational records"],
                ["useOrson", "Ask Orson using your company’s allowance"],
              ] as const
            ).map(([permission, label]) => (
              <label className={styles.check} key={permission}>
                <input
                  type="checkbox"
                  checked={permissions[permission]}
                  onChange={(e) =>
                    setPermissions((prev) => ({
                      ...prev,
                      [permission]: e.target.checked,
                    }))
                  }
                />
                {label}
              </label>
            ))}
          </fieldset>
          <div className={styles.actions}>
            <button
              className={styles.primary}
              disabled={
                model.busy || (!scope.allPonds && !scope.pondIds.length)
              }
            >
              {model.busy
                ? "Saving…"
                : requestId
                  ? "Approve access"
                  : editing
                    ? "Save access"
                    : "Create invitation"}
            </button>
            {(editing || requestId) && (
              <button type="button" onClick={reset}>
                Cancel
              </button>
            )}
          </div>
        </form>
        <h3>Current consultants</h3>
        {!data.grants.some((g) => g.status === "active") && (
          <p>No active consultants yet.</p>
        )}
        {data.grants
          .filter((g) => g.status === "active")
          .map((g) => (
            <article className={styles.note} key={g.id}>
              <div className={styles.inlineRow}>
                <strong>{g.consultantName}</strong>
                <small>
                  {g.allPonds
                    ? "All current and future ponds"
                    : `${g.pondIds.length} selected pond records`}
                </small>
                <button
                  disabled={model.busy}
                  onClick={() => {
                    setEditing(g.consultantId);
                    setRequestId(null);
                    setScope({ allPonds: g.allPonds, pondIds: g.pondIds });
                    setPermissions(g.permissions);
                  }}
                >
                  Edit access
                </button>
                <button
                  disabled={model.busy}
                  onClick={() => setConfirmRevoke(g.consultantId)}
                >
                  Revoke
                </button>
              </div>
              {confirmRevoke === g.consultantId && (
                <div className={styles.actions}>
                  <span>Remove this consultant’s access?</span>
                  <button
                    disabled={model.busy}
                    onClick={() =>
                      void model
                        .mutate("revoke", {
                          companyId: data.companyId,
                          consultantId: g.consultantId,
                        })
                        .then((ok) => {
                          if (ok) setConfirmRevoke(null);
                        })
                    }
                  >
                    Confirm revoke
                  </button>
                  <button onClick={() => setConfirmRevoke(null)}>Cancel</button>
                </div>
              )}
            </article>
          ))}
        <h3>Invitations and requests</h3>
        {data.invitations.map((i) => (
          <div className={styles.inlineRow} key={i.id}>
            <span>
              {i.email} ·{" "}
              {i.status === "requested" ? "Requested access" : "Invited"}
            </span>
            {i.status === "requested" && (
              <button
                onClick={() => {
                  reset();
                  setRequestId(i.id);
                }}
              >
                Choose access
              </button>
            )}
            <button
              disabled={model.busy}
              onClick={() =>
                void model.mutate("decline", { invitationId: i.id })
              }
            >
              {i.status === "requested" ? "Decline" : "Cancel invitation"}
            </button>
          </div>
        ))}
      </section>
      <section className={styles.panel}>
        <h2>Farm review targets</h2>
        <p>
          These targets flag readings for consultant review. They do not
          diagnose a problem or replace your farm’s operating procedures.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void model
              .mutate("targets", { companyId: data.companyId, targets })
              .then((ok) => {
                if (ok) setTargetDraft(null);
              });
          }}
        >
          <div className={styles.targetGrid}>
            {(
              [
                ["oxygenMin", "Minimum oxygen (mg/L)", 30],
                ["phMin", "Minimum pH", 14],
                ["phMax", "Maximum pH", 14],
                ["overdueDays", "Days before a record is overdue", 30],
              ] as const
            ).map(([k, label, max]) => (
              <label key={k}>
                {label}
                <input
                  type="number"
                  min={0}
                  max={max}
                  step={k === "overdueDays" ? 1 : 0.1}
                  required={k === "overdueDays"}
                  value={targets[k] ?? ""}
                  onChange={(e) =>
                    setTargetDraft({
                      ...targets,
                      [k]:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <button disabled={model.busy}>Save targets</button>
        </form>
      </section>
      <Notes notes={data.notes} owner onEdit={setNote} />
      {note && (
        <NoteEditor
          note={note}
          ownerReply
          busy={model.busy}
          error={model.error}
          onClose={() => setNote(null)}
          onSave={async (n) => {
            if (await model.saveNote(n)) setNote(null);
          }}
        />
      )}
    </div>
  );
}
