"use client";
import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  useCompanyBlocks,
  useCompanyMembers,
} from '@/hooks/useDashboardData';
import {
  getEnterpriseTechnicianLabel,
  sortFarmBlocks,
  type EnterprisePond,
  type EnterprisePondRisk,
  type FarmBlock,
} from '../../../shared/enterpriseBlocks';
import styles from './EnterpriseDashboard.module.css';

interface EnterpriseGroupedPondGridProps {
  ponds: EnterprisePond[];
  onSelect: (pond: EnterprisePond) => void;
  getTone?: (pond: EnterprisePond) => EnterprisePondRisk | 'neutral';
  getSubtitle?: (pond: EnterprisePond) => string | undefined;
  emptyMessage: string;
}

interface CompanyMember {
  id: string;
  uid?: string;
  name?: string;
  email?: string;
  role?: string;
}

const riskClass: Record<EnterprisePondRisk, string> = {
  unknown: styles.unknown,
  stable: styles.stable,
  warning: styles.warning,
  'high-risk': styles.highRisk,
};

export function EnterpriseGroupedPondGrid({
  ponds,
  onSelect,
  getTone = () => 'neutral',
  getSubtitle,
  emptyMessage,
}: EnterpriseGroupedPondGridProps) {
  const { t } = useLanguage();
  const { company } = useAuth();
  const { data: blocks } = useCompanyBlocks<FarmBlock>('asc');
  const { data: members } = useCompanyMembers<CompanyMember>();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const technicians = useMemo(() => members
    .filter((member) => member.role === 'technician')
    .map((member) => ({
      id: member.id,
      uid: member.id,
      name: member.name?.trim() || '',
      email: member.email || '',
    })), [members]);
  const unassigned = useMemo(() => ponds.filter((pond) => !pond.blockId), [ponds]);
  const displayBlocks = useMemo(() => [
    ...sortFarmBlocks(blocks),
    ...(unassigned.length > 0 ? [{ id: '__unassigned__', companyId: company?.id || '', name: t.enterprise.unassignedPonds }] : []),
  ], [blocks, company?.id, t.enterprise.unassignedPonds, unassigned.length]);

  if (displayBlocks.length === 0) return <div className={styles.empty}><p>{emptyMessage}</p></div>;

  return (
    <div className={styles.blockList}>
      {displayBlocks.map((block) => {
        const blockPonds = block.id === '__unassigned__' ? unassigned : ponds.filter((pond) => pond.blockId === block.id);
        const isExpanded = Boolean(expanded[block.id]);
        const currentTechnician = technicians.find((technician) => technician.uid === block.assignedTechnicianId);
        const technicianLabel = getEnterpriseTechnicianLabel(
          currentTechnician?.name,
          currentTechnician?.email,
          getEnterpriseTechnicianLabel(
            block.assignedTechnicianName,
            block.assignedTechnicianEmail,
            t.enterprise.unassigned,
          ),
        );
        return (
          <section key={block.id} className={styles.block}>
            <button className={styles.blockHeader} onClick={() => setExpanded((current) => ({ ...current, [block.id]: !current[block.id] }))} aria-expanded={isExpanded}>
              <span className={styles.blockCopy}>
                <span className={styles.blockTitleRow}>
                  <strong>{block.name}</strong>
                  <span className={styles.technicianBadge}>{technicianLabel}</span>
                </span>
                <small>{t.enterprise.pondCount.replace('{{count}}', String(blockPonds.length))}</small>
              </span>
              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
            {isExpanded ? blockPonds.length > 0 ? (
              <div className={styles.pondGrid}>
                {blockPonds.map((pond) => {
                  const tone = getTone(pond);
                  const toneClass = tone === 'neutral' ? styles.neutral : riskClass[tone];
                  return (
                    <button key={pond.id} className={`${styles.pondTile} ${toneClass}`} onClick={() => onSelect(pond)}>
                      <span>{pond.pondName}</span>
                      {getSubtitle ? <small>{getSubtitle(pond)}</small> : null}
                    </button>
                  );
                })}
              </div>
            ) : <p className={styles.noPonds}>{t.enterprise.noPondsInBlock}</p> : null}
          </section>
        );
      })}
    </div>
  );
}
