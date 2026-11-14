"use client";

import { useFarmPermissions } from '@/hooks/useFarmPermissions';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  Activity,
  Building2,
  ChevronDown,
  Edit3,
  FlaskConical,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCompanyMembers } from '@/hooks/useDashboardData';
import { useDashboardCopy } from '@/hooks/useDashboardCopy';
import styles from './CompanyPage.module.css';

type RoleKey = 'owner' | 'co-owner' | 'manager' | 'technician' | 'admin' | 'buyer' | 'mechanic';

interface CompanyProfile {
  companyName?: string;
  primaryLocation?: string | { address?: string };
  location?: string;
  farmType?: string;
  description?: string;
  contactPhone?: string;
  isPublicProfile?: boolean;
}

interface TeamMember {
  id: string;
  email?: string;
  name?: string;
  role?: RoleKey;
  status?: 'active' | 'pending' | 'inactive';
}

interface RoleDefinition {
  title: string;
  description: string;
  permissions: string[];
  icon: React.ComponentType<{ size?: number; color?: string }>;
  maxCount: number;
}

const formatLocation = (company: CompanyProfile, copy: (text: string) => string) => {
  const primaryLocation = company?.primaryLocation;
  if (typeof primaryLocation === 'string') return primaryLocation;
  return company?.location || primaryLocation?.address || copy('Not set');
};

const statusColor = (status?: string) => {
  if (status === 'active') return '#16a34a';
  if (status === 'pending') return '#f59e0b';
  return '#94a3b8';
};

export default function CompanyPage() {
  const copy = useDashboardCopy();
  const { company, user } = useAuth();
  const hasPermission = useFarmPermissions();
  const canEditCompany = hasPermission('editCompanySettings');
  const canManageTeam = hasPermission('manageTeam');
  const { t } = useLanguage();
  const companyProfile = company as CompanyProfile | null;
  const { data: members, loading: loadingMembers } = useCompanyMembers<TeamMember>();

  const roleDefinitions = useMemo<Record<RoleKey, RoleDefinition>>(() => ({
    owner: {
      title: t.companyDetails?.farmOwner || 'Farm Owner',
      description: t.companyDetails?.fullAccess || 'Full access to company operations and settings.',
      permissions: [
        t.companyDetails?.allPermissions || 'All permissions',
        t.companyDetails?.inviteMembers || 'Invite members',
        t.companyDetails?.manageFinances || 'Manage finances',
        t.companyDetails?.exportData || 'Export data',
      ],
      icon: ShieldCheck,
      maxCount: 1,
    },
    'co-owner': {
      title: t.companyDetails?.coOwner || 'Co-owner',
      description: t.companyDetails?.coOwnerAccess || 'Full access except removing owners and co-owners.',
      permissions: [
        t.companyDetails?.allPermissions || 'All permissions',
        t.companyDetails?.inviteMembers || 'Invite members',
        t.companyDetails?.manageFinances || 'Manage finances',
        t.companyDetails?.exportData || 'Export data',
      ],
      icon: ShieldCheck,
      maxCount: 10,
    },
    manager: {
      title: t.companyDetails?.farmManager || 'Farm Manager',
      description: t.companyDetails?.overseeOperations || 'Oversees day-to-day production workflows.',
      permissions: [
        t.companyDetails?.managePonds || 'Manage ponds',
        t.companyDetails?.viewReports || 'View reports',
        t.companyDetails?.manageHarvest || 'Manage harvest',
        t.companyDetails?.superviseTeam || 'Supervise team',
      ],
      icon: Users,
      maxCount: 3,
    },
    technician: {
      title: t.companyDetails?.aquacultureTechnician || 'Aquaculture Technician',
      description: t.companyDetails?.handsOnManagement || 'Handles pond records, water quality, and feed activity.',
      permissions: [
        t.companyDetails?.addSamplingData || 'Add sampling data',
        t.companyDetails?.monitorWaterQuality || 'Monitor water quality',
        t.companyDetails?.recordFeeding || 'Record feeding',
        t.companyDetails?.basicReports || 'Basic reports',
      ],
      icon: FlaskConical,
      maxCount: 10,
    },
    mechanic: {
      title: t.companyDetails?.mechanic || 'Mechanic',
      description: t.companyDetails?.assetMaintenance || 'Maintains farm assets and service records without editing pond operations.',
      permissions: [
        t.companyDetails?.viewPonds || 'View ponds',
        t.companyDetails?.viewAssetInventory || 'View asset inventory',
        t.companyDetails?.logMaintenance || 'Log maintenance',
        t.companyDetails?.updateServiceRecords || 'Update service records',
      ],
      icon: Wrench,
      maxCount: 8,
    },
    admin: {
      title: t.companyDetails?.systemAdministrator || 'System Administrator',
      description: t.companyDetails?.technicalSupport || 'Supports user access, data hygiene, and system setup.',
      permissions: [
        t.companyDetails?.userManagement || 'User management',
        t.companyDetails?.systemSettings || 'System settings',
        t.companyDetails?.troubleshoot || 'Troubleshoot',
        t.companyDetails?.dataBackup || 'Data backup',
      ],
      icon: Activity,
      maxCount: 2,
    },
    buyer: {
      title: copy('Buyer'),
      description: copy('Purchasing and procurement access.'),
      permissions: [copy('View harvests'), copy('Monitor farm profiles')],
      icon: UserRound,
      maxCount: 5,
    },
  }), [copy, t]);

  const membersByRole = useMemo(() => {
    return members.reduce((acc, member) => {
      const role = (member.role || 'technician') as RoleKey;
      acc[role] = [...(acc[role] || []), member];
      return acc;
    }, {} as Record<RoleKey, TeamMember[]>);
  }, [members]);

  if (!companyProfile) {
    return (
      <div className={`${styles.page} authenticated-compact-page`}>
        <section className={`glass-card ${styles.empty}`}>
          <Building2 size={28} aria-hidden="true" />
          <h1>{copy('No company profile found')}</h1>
          <p>{copy('Set up your company profile before using this page.')}</p>
          <Link href="/dashboard/settings?tab=company" className="dashboard-action dashboard-action-secondary">
            {copy('Open settings')}
          </Link>
        </section>
      </div>
    );
  }

  const companyName = companyProfile.companyName || t.companyDetails?.title || 'Company Details';
  const memberLabel = t.companyDetails?.members || copy('members');

  return (
    <div className={`${styles.page} authenticated-compact-page`}>
      <section className={`glass-card ${styles.panel}`} aria-labelledby="company-name">
        <header className={styles.panelHeader}>
          <div className={styles.identity}>
            <span className={styles.avatar} aria-hidden="true">
              {companyName.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase()}
            </span>
            <div className={styles.companyName}>
              <div className={styles.titleRow}>
                <h1 id="company-name">{companyName}</h1>
                <span className={styles.visibility} data-public={Boolean(companyProfile.isPublicProfile)}>
                  {companyProfile.isPublicProfile ? copy('Public profile') : copy('Private profile')}
                </span>
              </div>
              {companyProfile.description && <p>{companyProfile.description}</p>}
            </div>
          </div>
          {canEditCompany && (
            <Link href="/dashboard/settings?tab=company" className="dashboard-action dashboard-action-secondary">
              <Edit3 size={16} aria-hidden="true" />
              {copy('Edit details')}
            </Link>
          )}
        </header>

        <dl className={styles.companyDetails}>
          <div>
            <dt>{t.companyDetails?.location || 'Location'}</dt>
            <dd>{formatLocation(companyProfile, copy)}</dd>
          </div>
          <div>
            <dt>{t.companyDetails?.farmType || 'Farm Type'}</dt>
            <dd>{companyProfile.farmType || copy('Not specified')}</dd>
          </div>
          {companyProfile.contactPhone && (
            <div>
              <dt>{t.settings.phoneNumber || 'Phone number'}</dt>
              <dd>{companyProfile.contactPhone}</dd>
            </div>
          )}
          {user?.email && (
            <div>
              <dt>{t.auth.email || 'Email'}</dt>
              <dd>{user.email}</dd>
            </div>
          )}
        </dl>
      </section>

      <section className={`glass-card ${styles.panel}`} aria-labelledby="company-team">
        <header className={styles.panelHeader}>
          <div>
            <h2 id="company-team">{t.companyDetails?.organizationStructure || 'Organization Structure'}</h2>
            <p>{loadingMembers ? copy('Loading team members...') : `${members.length} ${memberLabel}`}</p>
          </div>
          {canManageTeam && (
            <Link href="/dashboard/settings?tab=organization" className="dashboard-action dashboard-action-secondary">
              <Users size={16} aria-hidden="true" />
              {t.companyDetails?.joinRequests || 'Join Requests'}
            </Link>
          )}
        </header>

        {!loadingMembers && (Object.entries(roleDefinitions) as [RoleKey, RoleDefinition][]).map(([roleKey, role]) => {
          const roleMembers = membersByRole[roleKey] || [];
          return (
            <details key={roleKey} className={styles.role} open={roleMembers.length > 0}>
              <summary className={styles.roleSummary}>
                <role.icon size={18} aria-hidden="true" />
                <span className={styles.roleTitle}>{role.title}</span>
                <span className={styles.roleCount} aria-label={`${roleMembers.length} / ${role.maxCount} ${memberLabel}`}>
                  {roleMembers.length} / {role.maxCount}
                </span>
                <ChevronDown className={styles.chevron} size={15} aria-hidden="true" />
              </summary>
              <div className={styles.roleBody}>
                <p>{role.description}</p>
                {roleMembers.length ? (
                  <ul className={styles.members}>
                    {roleMembers.map(member => (
                      <li key={member.id}>
                        <span className={styles.statusDot} style={{ background: statusColor(member.status) }} aria-hidden="true" />
                        <div>
                          <strong>{member.name || member.email || copy('Team member')}</strong>
                          {member.name && member.email && <p>{member.email}</p>}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <p>{copy('No members assigned yet.')}</p>}
                <ul className={styles.permissions} aria-label={t.companyDetails?.permissions || 'Permissions'}>
                  {role.permissions.map(permission => <li key={permission}>{permission}</li>)}
                </ul>
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
