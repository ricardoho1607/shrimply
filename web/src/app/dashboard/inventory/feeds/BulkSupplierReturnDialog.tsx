'use client';

import { useEffect, useRef } from 'react';
import { formatReturnQuantity } from '../../../../../../shared/bulkSupplierReturn';
import type { useBulkSupplierReturn } from '../../../../../../shared/useBulkSupplierReturn';
import styles from './InventoryFeeds.module.css';

interface Props {
  bulkReturn: ReturnType<typeof useBulkSupplierReturn>;
  savePending: boolean;
  cancelLabel: string;
}

export function BulkSupplierReturnDialog({ bulkReturn, savePending, cancelLabel }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { copy, rows, formatCurrency } = bulkReturn;
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog ref={dialog} className={styles.bulkReturnDialog} aria-labelledby="bulk-return-title"
      onCancel={event => { event.preventDefault(); bulkReturn.close(); }}>
      <form onSubmit={event => { event.preventDefault(); void bulkReturn.submit(); }} className={styles.bulkReturnForm}>
        <header>
          <h2 id="bulk-return-title">{copy.action}</h2>
          {rows?.length ? <p>{copy.instructions}</p> : null}
        </header>
        {rows?.length ? (
          <>
            <div className={styles.bulkReturnControls}>
              <time dateTime={bulkReturn.date}>{bulkReturn.date}</time>
              <button type="button" className="btn-secondary" disabled={savePending} onClick={bulkReturn.toggleAll}>
                {bulkReturn.allSelected ? copy.deselectAll : copy.selectAll}
              </button>
            </div>
            <div className={styles.bulkReturnList}>
              {rows.map(row => {
                const checked = bulkReturn.selected.includes(row.id);
                return (
                  <div key={row.id} className={styles.bulkReturnRow}>
                    <label>
                      <input type="checkbox" checked={checked} disabled={savePending} onChange={() => bulkReturn.toggle(row.id)} />
                      <span>{row.name}</span>
                      <strong>{formatReturnQuantity(row.quantity)} {row.unit} · {formatCurrency(row.amount)}</strong>
                    </label>
                    {row.stock - row.quantity > 0.000001 && (
                      <small>{copy.stock} · {formatReturnQuantity(row.stock)} {row.unit}</small>
                    )}
                    {checked && row.allocations.map(line => (
                      <small key={line.purchaseId}>
                        {copy.purchase} {line.purchaseDate} · {formatReturnQuantity(line.quantity)} {row.unit} · {formatCurrency(line.amount)}
                      </small>
                    ))}
                  </div>
                );
              })}
            </div>
          </>
        ) : <p className={styles.bulkReturnEmpty}>{copy.empty}</p>}
        <footer>
          {bulkReturn.error && <p className={styles.historyEditError} role="alert">{bulkReturn.error}</p>}
          {rows?.length ? <strong>{copy.total} · {formatCurrency(bulkReturn.total)}</strong> : null}
          <div className="responsive-modal-footer inventory-modal-footer">
            <button type="button" className="btn-secondary" disabled={savePending} onClick={bulkReturn.close}>{cancelLabel}</button>
            {rows?.length ? <button type="submit" className="btn-primary" disabled={!bulkReturn.canSubmit || savePending}>{copy.submit}</button> : null}
          </div>
        </footer>
      </form>
    </dialog>
  );
}
