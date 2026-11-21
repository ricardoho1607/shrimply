import { useCallback, useState } from 'react';
import { FirebaseError, type FirebaseApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { getFarmDateKey, normalizeFarmDateKey } from './farmDate';
import type { SupplierReturnRecord } from './financeSync';
import type { createSaveOperation } from './saveOperation';
import { getUserErrorMessage } from './userError';

interface Purchase {
  id: string;
  date: unknown;
  quantity: number;
  price: number;
  voided?: boolean;
  source?: string;
}

export function returnableQuantity(stock: number, purchase: Purchase, history: SupplierReturnRecord[] = []) {
  if (!purchase.id || purchase.voided || purchase.source === 'treatmentMixProduction' ||
      !Number.isFinite(Number(purchase.price)) || Number(purchase.price) <= 0) return 0;
  const previouslyReturned = history.filter(row => row.purchaseId === purchase.id)
    .reduce((total, row) => total + row.quantity, 0);
  const available = Math.min(stock, purchase.quantity - previouslyReturned);
  return Number.isFinite(available) && available > 0.000001 ? available : 0;
}

export function supplierReturnCopy(language: string) {
  if (language === 'id') return {
    action: 'Retur ke Pemasok', history: 'Riwayat Retur', date: 'Tanggal retur',
    purchase: 'Pembelian', amount: 'Nilai retur', refund: 'Dana diterima pada tanggal retur',
    available: 'Maksimum retur', save: 'Simpan retur', saved: 'Stok dan keuangan sudah diperbarui.',
    invalid: 'Periksa jumlah, nilai, dan tanggal retur.', failed: 'Retur belum dapat dikonfirmasi. Coba lagi atau periksa riwayat retur.',
  };
  return {
    action: 'Return to Supplier', history: 'Supplier Returns', date: 'Return date',
    purchase: 'Purchase', amount: 'Return amount', refund: 'Refund received on the return date',
    available: 'Maximum return', save: 'Save return', saved: 'Stock and Finance updated.',
    invalid: 'Check the return quantity, amount, and date.', failed: 'Could not confirm the return. Retry or check the return history.',
  };
}

const numberFromInput = (value: string) => Number(value.trim().replace(',', '.'));

export function useSupplierReturn(app: FirebaseApp, save: ReturnType<typeof createSaveOperation>, timeZone?: string, decimals = 2, language = 'en') {
  const [draft, setDraft] = useState<{
    purchase: Purchase;
    quantity: string;
    amount: string | null;
    date: string;
    notes: string;
    refundReceived: boolean;
  } | null>(null);
  const [error, setError] = useState('');
  const copy = supplierReturnCopy(language);
  const today = getFarmDateKey(new Date(), timeZone);
  const quantity = numberFromInput(draft?.quantity || '');
  const precision = 10 ** decimals;
  const defaultAmount = draft && Number.isFinite(quantity) && quantity > 0
    ? (Math.round(quantity * draft.purchase.price * precision) / precision).toFixed(decimals)
    : '';
  const amountText = draft?.amount ?? defaultAmount;
  const purchaseDate = normalizeFarmDateKey(draft?.purchase.date, timeZone);

  const open = useCallback((purchase: Purchase | null) => {
    if (!save.reset()) return;
    setError('');
    setDraft(purchase ? { purchase, quantity: '', amount: null, date: today, notes: '', refundReceived: false } : null);
  }, [save, today]);

  function change(fields: Partial<Omit<NonNullable<typeof draft>, 'purchase'>>) {
    setError('');
    setDraft(current => current ? { ...current, ...fields } : null);
  }

  async function submit(companyId: string, itemId: string) {
    if (!draft || !save.acquire()) return false;
    try {
      setError('');
      const amount = numberFromInput(amountText);
      if (!purchaseDate || draft.date < purchaseDate || draft.date > today ||
          !Number.isFinite(quantity) || quantity <= 0 ||
          !Number.isFinite(amount) || amount <= 0) {
        setError(copy.invalid);
        return false;
      }
      const result = await httpsCallable<Record<string, unknown>, { saved: boolean }>(getFunctions(app), 'recordSupplierReturn')({
        companyId, itemId, purchaseId: draft.purchase.id, operationId: save.id('supplier-return'),
        quantity, amount, date: draft.date, notes: draft.notes.trim(), refundReceived: draft.refundReceived,
      });
      if (!result.data.saved) {
        setError(copy.failed);
        return false;
      }
      save.complete();
      setDraft(null);
      return true;
    } catch (failure) {
      const hasReturnError = failure instanceof FirebaseError &&
        ['functions/failed-precondition', 'functions/invalid-argument'].includes(failure.code);
      setError(hasReturnError ? failure.message : getUserErrorMessage(failure, copy.failed));
      return false;
    } finally {
      save.release();
    }
  }

  return { draft, open, change, submit, error, copy, amountText, purchaseDate, today };
}
