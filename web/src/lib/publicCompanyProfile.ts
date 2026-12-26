import { doc, runTransaction, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { publicCompanyProfileFields, getPublicMemberCount, type CompanyProfileSource } from '../../../shared/publicCompanyProfile';

export const buildPublicCompanyProfile = (companyId: string, source: CompanyProfileSource) => ({
  ...publicCompanyProfileFields(companyId, source),
  updatedAt: serverTimestamp(),
});

export const syncPublicCompanyProfile = async (companyId: string, source: CompanyProfileSource) => {
  const profileRef = doc(db, 'publicCompanyProfiles', companyId);
  const shouldPublish = source.isPublicProfile === true || source.isSearchable === true;

  if (!shouldPublish) {
    await runTransaction(db, async tx => {
      await tx.get(doc(db, 'companies', companyId));
      tx.delete(profileRef);
    });
    return;
  }

  await runTransaction(db, async tx => {
    await tx.get(doc(db, 'companies', companyId));
    tx.set(profileRef, buildPublicCompanyProfile(companyId, source), { merge: true });
  });
};

export const syncPublicCompanyMemberCount = async (
  companyId: string,
  source: Pick<CompanyProfileSource, 'ownerId' | 'teamMembers' | 'publicMemberCount'>,
) => {
  const publicMemberCount = getPublicMemberCount(source);
  if (publicMemberCount === undefined) return;

  await updateDoc(doc(db, 'publicCompanyProfiles', companyId), {
    publicMemberCount,
    updatedAt: serverTimestamp(),
  });
};
