import { useEffect } from 'react';
import type { CompanyTechnician } from '../../shared/cycleTechnicianAssignment';
import { EMPTY_TECHNICIANS, useEnterpriseBlocksStore } from '../store/enterpriseBlocksStore';

export const useCompanyTechnicians = (companyId?: string | null, userId?: string): { technicians: CompanyTechnician[] } => {
  const technicians = useEnterpriseBlocksStore((state) => (
    companyId ? (state.byCompany[companyId]?.technicians ?? EMPTY_TECHNICIANS) : EMPTY_TECHNICIANS
  ));
  const subscribeTechnicians = useEnterpriseBlocksStore((state) => state.subscribeTechnicians);

  useEffect(() => {
    if (!companyId) return undefined;
    return subscribeTechnicians(companyId, userId);
  }, [companyId, userId, subscribeTechnicians]);

  return { technicians };
};
