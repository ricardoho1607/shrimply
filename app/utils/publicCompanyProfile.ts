import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { publicCompanyProfileFields, type CompanyProfileSource } from '../../shared/publicCompanyProfile';

export const buildPublicCompanyProfile = (companyId: string, source: CompanyProfileSource) => ({
  ...publicCompanyProfileFields(companyId, source),
  updatedAt: serverTimestamp(),
});

export const syncPublicCompanyProfile = async (companyId: string, source: CompanyProfileSource) => {
  const profileRef = doc(db, 'publicCompanyProfiles', companyId);
  const shouldPublish = source.isPublicProfile === true || source.isSearchable === true;

  if (!shouldPublish) {
    await deleteDoc(profileRef).catch(() => undefined);
    return;
  }

  await setDoc(profileRef, buildPublicCompanyProfile(companyId, source), { merge: true });
};
