import { useMemo, useState } from 'react';
import { FirebaseError, type FirebaseApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { bulkReturnOptions, type BulkReturnFeed } from './bulkSupplierReturn';
import { getFarmDateKey } from './farmDate';
import { supplierReturnCurrency } from './financeSync';
import type { createSaveOperation } from './saveOperation';
import { getUserErrorMessage } from './userError';

export function bulkSupplierReturnCopy(language: string) {
  return language === 'id' ? {
    menu: 'Tindakan inventaris', action: 'Retur Beberapa Pakan', selectAll: 'Pilih semua', deselectAll: 'Hapus pilihan',
    instructions: 'Retur memakai pembelian terbaru yang terhubung ke Keuangan. Periksa rinciannya sebelum menyimpan.',
    empty: 'Belum ada stok pakan yang bisa diretur.', total: 'Total kredit', submit: 'Simpan retur', saved: 'Stok dan keuangan sudah diperbarui.',
    purchase: 'Pembelian', stock: 'Stok tersedia', limit: 'Maksimal 150 transaksi pembelian per retur. Kurangi pilihan.',
    failed: 'Retur belum dapat dikonfirmasi. Coba lagi atau periksa riwayat retur.',
  } : {
    menu: 'Inventory actions', action: 'Return Multiple Feeds', selectAll: 'Select all', deselectAll: 'Clear selection',
    instructions: 'Returns use the newest linked purchases first. Review the quantities and credit before saving.',
    empty: 'There is no feed stock available to return.', total: 'Total credit', submit: 'Save returns', saved: 'Stock and Finance updated.',
    purchase: 'Purchase', stock: 'Stock on hand', limit: 'Choose fewer feeds. Each return can include up to 150 purchases.',
    failed: 'Could not confirm the returns. Retry or check the return history.',
  };
}

export function useBulkSupplierReturn(app: FirebaseApp, save: ReturnType<typeof createSaveOperation>, company: {
  id: string; timeZone?: string; currency?: string; currencyCode?: string;
} | null, language: string) {
  const copy = bulkSupplierReturnCopy(language);
  const companyId = company?.id;
  const timeZone = company?.timeZone;
  const { code, decimals } = supplierReturnCurrency(company || undefined);
  const formatter = useMemo(() => new Intl.NumberFormat(language, { style: 'currency', currency: code,
    minimumFractionDigits: decimals, maximumFractionDigits: decimals }), [language, code, decimals]);
  const [draft, setDraft] = useState<{ companyId: string; date: string; rows: ReturnType<typeof bulkReturnOptions> } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const activeDraft = draft?.companyId === companyId ? draft : null;
  const rows = activeDraft?.rows ?? null;
  const selectedRows = (rows || []).filter(row => selected.includes(row.id));
  const allSelected = Boolean(rows?.length && rows.length === selectedRows.length);
  const lines = selectedRows.flatMap(row => row.allocations);
  const total = selectedRows.reduce((sum, row) => sum + row.amount, 0);

  function open(feeds: BulkReturnFeed[]) {
    if (!companyId || !save.reset()) return;
    const date = getFarmDateKey(new Date(), timeZone);
    setDraft({ companyId, date, rows: bulkReturnOptions(feeds, date, decimals, timeZone) });
    setSelected([]);
    setError('');
    setSaved(false);
  }

  function close() {
    if (!save.reset()) return;
    setDraft(null);
  }

  function toggle(id: string) {
    if (save.busy) return;
    setError('');
    setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  }

  function toggleAll() {
    if (save.busy) return;
    setError('');
    setSelected(allSelected ? [] : (rows || []).map(row => row.id));
  }

  async function submit() {
    if (!activeDraft || !lines.length || lines.length > 150 || !save.acquire()) return false;
    try {
      setError('');
      const result = await httpsCallable<Record<string, unknown>, { saved: boolean }>(getFunctions(app), 'recordSupplierReturnBatch')({
        companyId: activeDraft.companyId, date: activeDraft.date, operationId: save.id('bulk-supplier-return'),
        lines: lines.map(({ itemId, purchaseId, quantity, amount }) => ({ itemId, purchaseId, quantity, amount })),
      });
      if (!result.data.saved) {
        setError(copy.failed);
        return false;
      }
      save.complete();
      setDraft(null);
      setSaved(true);
      return true;
    } catch (failure) {
      const known = failure instanceof FirebaseError && ['functions/failed-precondition', 'functions/invalid-argument'].includes(failure.code);
      setError(known ? failure.message : getUserErrorMessage(failure, copy.failed));
      return false;
    } finally {
      save.release();
    }
  }

  return { copy, rows, date: activeDraft?.date, open, close, allSelected, selected, toggle, toggleAll, total, submit, saved, formatCurrency: formatter.format,
    error: lines.length > 150 ? copy.limit : error, canSubmit: lines.length > 0 && lines.length <= 150 };
}
