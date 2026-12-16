import { collection, doc, FieldPath, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { usePondInbox, type PondInboxStore } from '../../shared/usePondInbox';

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
