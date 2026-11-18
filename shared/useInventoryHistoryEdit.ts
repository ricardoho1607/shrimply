import { useCallback, useState } from 'react';
import type { FirebaseApp } from 'firebase/app';
import { getFunctions, httpsCallable } from 'firebase/functions';
import type { InventoryHistoryEdit } from './inventoryHistoryEdit';
import type { createSaveOperation } from './saveOperation';
import { getUserErrorMessage } from './userError';

export function useInventoryHistoryEdit(app: FirebaseApp, save: ReturnType<typeof createSaveOperation>) {
  const [draft, setDraft] = useState<InventoryHistoryEdit | null>(null);
  const [error, setError] = useState('');
  const open = useCallback((next: InventoryHistoryEdit | null) => {
    if (save.busy) return;
    setDraft(next);
    setError('');
  }, [save]);
  const change = (key: keyof InventoryHistoryEdit['fields'], value: string) => {
    setDraft(previous => previous && ({ ...previous, fields: { ...previous.fields, [key]: value } }));
  };
  const submit = async (companyId: string, itemId: string, itemType: 'feed' | 'additive') => {
    if (!draft || !save.acquire()) return;
    setError('');
    try {
      await httpsCallable(getFunctions(app), 'updateInventoryHistory')({ companyId, itemId, itemType, ...draft });
      setDraft(null);
    } catch (failure) {
      const serverError = failure as { code?: string; message?: string } | null;
      const showMessage = ['functions/failed-precondition', 'functions/invalid-argument'].includes(serverError?.code || '');
      setError(showMessage && serverError?.message
        ? serverError.message
        : getUserErrorMessage(failure, 'Could not save this history change. Please try again.'));
    } finally {
      save.release();
    }
  };
  return { draft, error, open, change, submit };
}
