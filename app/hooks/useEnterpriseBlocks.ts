import { useCallback, useEffect, useMemo } from 'react';
import { collection, doc, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  createOfflineOperationId,
  persistOfflineCollection,
  requestOfflineMutationFlush,
  saveDurableMutation,
} from '../services/offlineWorkspace';
import {
  sortFarmBlocks,
  type EnterpriseTechnician,
  type FarmBlock,
} from '../../shared/enterpriseBlocks';
import {
  EMPTY_BLOCKS,
  EMPTY_TECHNICIANS,
  useEnterpriseBlocksStore,
} from '../store/enterpriseBlocksStore';

interface CreateBlockInput {
  name: string;
  technician?: EnterpriseTechnician | null;
}

interface UpdateBlockInput {
  blockId: string;
  name: string;
  technician?: EnterpriseTechnician | null;
}

interface AssignBlockTechnicianInput {
  blockId: string;
  technician: EnterpriseTechnician;
}

export const useEnterpriseBlocks = (companyId?: string, userId?: string) => {
  const slice = useEnterpriseBlocksStore((state) => (companyId ? state.byCompany[companyId] : undefined));
  const subscribeBlocks = useEnterpriseBlocksStore((state) => state.subscribeBlocks);
  const subscribeTechnicians = useEnterpriseBlocksStore((state) => state.subscribeTechnicians);
  const setCompanyBlocks = useEnterpriseBlocksStore((state) => state.setCompanyBlocks);

  useEffect(() => {
    if (!companyId) return undefined;
    const unsubscribeBlocks = subscribeBlocks(companyId, userId);
    const unsubscribeTechnicians = subscribeTechnicians(companyId, userId);
    return () => {
      unsubscribeBlocks();
      unsubscribeTechnicians();
    };
  }, [companyId, userId, subscribeBlocks, subscribeTechnicians]);

  const blocks = companyId ? (slice?.blocks ?? EMPTY_BLOCKS) : EMPTY_BLOCKS;
  const technicians = companyId ? (slice?.technicians ?? EMPTY_TECHNICIANS) : EMPTY_TECHNICIANS;
  const loading = companyId ? (slice ? slice.loading : true) : false;
  const error = companyId ? (slice?.error ?? null) : null;

  const createBlock = useCallback(async ({ name, technician }: CreateBlockInput) => {
    const normalizedName = name.trim();
    if (!companyId || !userId || !normalizedName) {
      throw new Error('Block name and company access are required.');
    }
    const currentBlocks = useEnterpriseBlocksStore.getState().byCompany[companyId]?.blocks ?? EMPTY_BLOCKS;
    if (currentBlocks.some((block) => block.name.trim().toLowerCase() === normalizedName.toLowerCase())) {
      throw new Error('A block with this name already exists.');
    }

    const blockRef = doc(collection(db, 'companies', companyId, 'blocks'));
    const now = Timestamp.now();
    const block = {
      id: blockRef.id,
      companyId,
      name: normalizedName,
      assignedTechnicianId: technician?.uid || null,
      assignedTechnicianName: technician?.name.trim() || null,
      assignedTechnicianEmail: technician?.email || null,
      createdAt: now,
      createdBy: userId,
      updatedAt: now,
      updatedBy: userId,
    } as FarmBlock;
    await saveDurableMutation({
      id: createOfflineOperationId(`block-create-${blockRef.id}`),
      userId,
      companyId,
      createdAt: Date.now(),
      kind: 'set',
      path: ['companies', companyId, 'blocks', blockRef.id],
      data: block as unknown as Record<string, unknown>,
      merge: false,
      createOnly: true,
      serverTimestampFields: ['createdAt', 'updatedAt'],
    }, { deferFlush: true });
    const latestBlocks = useEnterpriseBlocksStore.getState().byCompany[companyId]?.blocks ?? EMPTY_BLOCKS;
    const nextBlocks = sortFarmBlocks([...latestBlocks.filter((item) => item.id !== block.id), block]);
    setCompanyBlocks(companyId, nextBlocks);
    await persistOfflineCollection(userId, companyId, 'enterprise-blocks', nextBlocks);
    requestOfflineMutationFlush(userId, companyId);
  }, [companyId, setCompanyBlocks, userId]);

  const updateBlock = useCallback(async ({ blockId, name, technician }: UpdateBlockInput) => {
    const normalizedName = name.trim();
    if (!companyId || !userId || !normalizedName) {
      throw new Error('Block name and company access are required.');
    }
    const currentBlocks = useEnterpriseBlocksStore.getState().byCompany[companyId]?.blocks ?? EMPTY_BLOCKS;
    const duplicate = currentBlocks.some(
      (b) => b.id !== blockId && b.name.trim().toLowerCase() === normalizedName.toLowerCase(),
    );
    if (duplicate) {
      throw new Error('A block with this name already exists.');
    }

    const now = Timestamp.now();
    const patch = {
      name: normalizedName,
      assignedTechnicianId: technician?.uid || null,
      assignedTechnicianName: technician?.name.trim() || null,
      assignedTechnicianEmail: technician?.email || null,
      updatedAt: now,
      updatedBy: userId,
    };
    await saveDurableMutation({
      id: createOfflineOperationId(`block-update-${blockId}`),
      userId,
      companyId,
      createdAt: Date.now(),
      kind: 'set',
      path: ['companies', companyId, 'blocks', blockId],
      data: patch,
      merge: true,
      serverTimestampFields: ['updatedAt'],
    }, { deferFlush: true });
    const latestBlocks = useEnterpriseBlocksStore.getState().byCompany[companyId]?.blocks ?? EMPTY_BLOCKS;
    const nextBlocks = sortFarmBlocks(latestBlocks.map((block) => block.id === blockId ? { ...block, ...patch } : block));
    setCompanyBlocks(companyId, nextBlocks);
    await persistOfflineCollection(userId, companyId, 'enterprise-blocks', nextBlocks);
    requestOfflineMutationFlush(userId, companyId);
  }, [companyId, setCompanyBlocks, userId]);

  const deleteBlock = useCallback(async (blockId: string) => {
    if (!companyId || !userId || !blockId) {
      throw new Error('Company access and block ID are required.');
    }
    await saveDurableMutation({
      id: createOfflineOperationId(`block-delete-${blockId}`),
      userId,
      companyId,
      createdAt: Date.now(),
      kind: 'delete',
      path: ['companies', companyId, 'blocks', blockId],
    }, { deferFlush: true });
    const latestBlocks = useEnterpriseBlocksStore.getState().byCompany[companyId]?.blocks ?? EMPTY_BLOCKS;
    const nextBlocks = latestBlocks.filter((block) => block.id !== blockId);
    setCompanyBlocks(companyId, nextBlocks);
    await persistOfflineCollection(userId, companyId, 'enterprise-blocks', nextBlocks);
    requestOfflineMutationFlush(userId, companyId);
  }, [companyId, setCompanyBlocks, userId]);

  const assignBlockTechnician = useCallback(async ({ blockId, technician }: AssignBlockTechnicianInput) => {
    const currentSlice = companyId ? useEnterpriseBlocksStore.getState().byCompany[companyId] : undefined;
    const currentBlocks = currentSlice?.blocks ?? EMPTY_BLOCKS;
    const currentTechnicians = currentSlice?.technicians ?? EMPTY_TECHNICIANS;
    const block = currentBlocks.find((candidate) => candidate.id === blockId);
    const approvedTechnician = currentTechnicians.find((candidate) => candidate.uid === technician.uid);
    if (!companyId || !userId || !block || !approvedTechnician) {
      throw new Error('A valid block and approved technician are required.');
    }

    const now = Timestamp.now();
    const patch = {
      assignedTechnicianId: approvedTechnician.uid,
      assignedTechnicianName: approvedTechnician.name.trim() || null,
      assignedTechnicianEmail: approvedTechnician.email,
      updatedAt: now,
      updatedBy: userId,
    };
    await saveDurableMutation({
      id: createOfflineOperationId(`block-assign-${blockId}`),
      userId,
      companyId,
      createdAt: Date.now(),
      kind: 'set',
      path: ['companies', companyId, 'blocks', blockId],
      data: patch,
      merge: true,
      serverTimestampFields: ['updatedAt'],
    }, { deferFlush: true });
    const latestBlocks = useEnterpriseBlocksStore.getState().byCompany[companyId]?.blocks ?? EMPTY_BLOCKS;
    const nextBlocks = sortFarmBlocks(latestBlocks.map((candidate) => candidate.id === blockId ? { ...candidate, ...patch } : candidate));
    setCompanyBlocks(companyId, nextBlocks);
    await persistOfflineCollection(userId, companyId, 'enterprise-blocks', nextBlocks);
    requestOfflineMutationFlush(userId, companyId);
  }, [companyId, setCompanyBlocks, userId]);

  const blocksAssignedToUser = useMemo(
    () => blocks.filter((block) => block.assignedTechnicianId === userId),
    [blocks, userId],
  );

  return {
    blocks,
    blocksAssignedToUser,
    technicians,
    loading,
    error,
    createBlock,
    updateBlock,
    deleteBlock,
    assignBlockTechnician,
  };
};
