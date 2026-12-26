export const isOwnerRole = (role: string) => role === 'owner' || role === 'co-owner';
export const isStaffRole = (role: string) => ['technician', 'manager', 'admin', 'mechanic'].includes(role);
export const isActiveCycleStatus = (status: unknown) => ['planning', 'stocking', 'active'].includes(String(status || '').toLowerCase());
export const isActivePondCycle = (pond: Record<string, unknown>) => String(pond.cycleStatus || 'active').toLowerCase() !== 'ended';
const getPhysicalPondKey = (pondName: unknown) => String(pondName || '').trim().toLowerCase();

export const getCompanyPondCounts = (
  pondDocs: Array<{ data?: () => Record<string, unknown> }>,
  physicalPondDocs: Array<{ data?: () => Record<string, unknown> }>,
) => {
  const pondNames = new Set<string>();
  const activePondNames = new Set<string>();
  const inactivePondNames = new Set<string>();
  let unnamedPonds = 0;
  let activeUnnamedPonds = 0;
  const countPond = (pond: Record<string, unknown>) => {
    const key = getPhysicalPondKey(pond.pondName);
    if (key) {
      pondNames.add(key);
    } else {
      unnamedPonds += 1;
    }
  };

  physicalPondDocs.forEach((pondDoc) => {
    const pond = typeof pondDoc.data === 'function' ? pondDoc.data() : {};
    countPond(pond);
    const key = getPhysicalPondKey(pond.pondName);
    const isActivePhysicalPond = pond.status === 'active' || Boolean(pond.activePondId);
    if (key && !isActivePhysicalPond) inactivePondNames.add(key);
  });
  pondDocs.forEach((pondDoc) => {
    const pond = typeof pondDoc.data === 'function' ? pondDoc.data() : {};
    countPond(pond);
    const key = getPhysicalPondKey(pond.pondName);
    if (isActivePondCycle(pond)) {
      if (key) activePondNames.add(key);
      else activeUnnamedPonds += 1;
    } else if (key) {
      inactivePondNames.add(key);
    }
  });
  activePondNames.forEach((pondName) => inactivePondNames.delete(pondName));

  const pondCount = pondNames.size + unnamedPonds;
  const activePondCount = activePondNames.size + activeUnnamedPonds;
  const inactivePondCount = Math.max(pondCount - activePondCount, inactivePondNames.size);

  return { pondCount, activePondCount, inactivePondCount };
};

export const countLinkedCompanyUsers = (
  companyId: string,
  company: Record<string, unknown>,
  usersById: Map<string, Record<string, unknown>>,
) => {
  const userIds = new Set<string>();
  if (typeof company.ownerId === 'string' && company.ownerId) userIds.add(company.ownerId);
  if (Array.isArray(company.teamMembers)) {
    company.teamMembers.forEach((userId) => {
      if (typeof userId === 'string' && userId) userIds.add(userId);
    });
  }
  usersById.forEach((adminUser, userId) => {
    if (adminUser.companyId === companyId) userIds.add(userId);
  });
  return userIds.size;
};
