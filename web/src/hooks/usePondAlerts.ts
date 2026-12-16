import { collection, doc, FieldPath, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePondInbox, type PondInboxStore } from '../../../shared/usePondInbox';

const store: PondInboxStore = {
  listen: (companyId, next, fail) => onSnapshot(collection(db, 'companies', companyId, 'pondAlerts'),
    { includeMetadataChanges: true }, next, fail),
  save: (companyId, uid, pondId, itemId, value) => updateDoc(doc(db, 'companies', companyId, 'pondAlerts', pondId),
    new FieldPath('receipts', uid, itemId), value),
};

export function usePondAlerts(enabled = true) {
  const { user, company } = useAuth();
  const { currentLanguage } = useLanguage();
  return usePondInbox(store, user, company, currentLanguage, enabled);
}
