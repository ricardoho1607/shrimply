import { ChevronRight } from "lucide-react";
import {
  labComparison,
  labDate,
  labStatus,
  type ConsultantLabPage,
} from "../../../../../shared/consultantLabs";
import styles from "./workspace.module.css";

export function LabResults({
  page,
  busy,
  loadMore,
}: {
  page: ConsultantLabPage;
  busy: boolean;
  loadMore: () => void;
}) {
  const { samples, nextCursor } = page;
  if (!samples.length && !nextCursor)
    return (
      <p role="status" className={styles.subtle}>
        No confirmed lab results for this cycle.
      </p>
    );
  return (
    <section aria-label="Lab results" className={styles.labs}>
      <p className={styles.subtle}>Confirmed samples · Current cycle</p>
      {samples.map((sample, index) => {
        const { rows, previous } = labComparison(samples, index);
        return (
          <details key={index} open={index === 0} className={styles.sample}>
            <summary>
              <span>
                <strong>{sample.type}</strong>
                <small>{labDate(sample.sampleDate)}</small>
              </span>
              <span className={styles.warning} data-level={sample.status}>
                {labStatus[sample.status]}
              </span>
              <ChevronRight aria-hidden size={16} />
            </summary>
            <div className={styles.results}>
              {sample.alerts.map((alert, i) => (
                <div
                  key={i}
                  className={styles.labFinding}
                  data-level={alert.severity}
                >
                  <strong>{alert.title}</strong>
                  {alert.action && <div>{alert.action}</div>}
                </div>
              ))}
              {rows.length ? (
                <table
                  aria-label={
                    sample.type + " measurements for " + sample.sampleDate
                  }
                >
                  <thead>
                    <tr>
                      <th scope="col">Test</th>
                      <th scope="col">Result</th>
                      {previous && (
                        <th scope="col">
                          Previous<small>{labDate(previous)}</small>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.key}>
                        <th scope="row">
                          {row.label}
                          {row.unitLabel && <small>{row.unitLabel}</small>}
                        </th>
                        <td>
                          <strong
                            className={
                              row.severity ? styles.warning : undefined
                            }
                            data-level={row.severity}
                            aria-label={
                              row.severity
                                ? row.display + " · " + labStatus[row.severity]
                                : undefined
                            }
                          >
                            {row.display}
                          </strong>
                        </td>
                        {previous && <td>{row.prior ?? "N/A"}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className={styles.subtle}>
                  No measurements recorded for this sample.
                </p>
              )}
              {previous && rows.some((r) => r.prior === null) && (
                <small>
                  N/A means there is no matching previous reading in the same
                  units and basis.
                </small>
              )}
            </div>
          </details>
        );
      })}
      {nextCursor && (
        <button disabled={busy} onClick={loadMore}>
          {busy ? "Loading…" : "Load older samples"}
        </button>
      )}
    </section>
  );
}
