"use client";
import Link from 'next/link';
import { lazy, Suspense } from 'react';
import { useCompanyId } from '@/hooks/useDashboardData';

import { useWaterQuality } from './useWaterQuality';
import { WaterQualityOverview } from './WaterQualityOverview';
import { WaterQualityStyles } from './WaterQualityStyles';
import { WaterReadingDialog } from './WaterReadingDialog';
import { WaterQualityTabs } from './WaterQualityTabs';
import { WaterQualityToolbar } from './WaterQualityToolbar';

const WaterHistoryDrawer = lazy(() => import('./WaterHistoryDrawer').then(module => ({ default: module.WaterHistoryDrawer })));
const LabReportActionsDialog = lazy(() => import('./LabReportActionsDialog').then(module => ({ default: module.LabReportActionsDialog })));
const LabReportDialog = lazy(() => import('./LabReportDialog').then(module => ({ default: module.LabReportDialog })));

export default function WaterQualityPage() {
  const { scope } = useCompanyId();
  return <WaterQualityContent key={scope || 'signed-out'} />;
}

function WaterQualityContent() {
  const model = useWaterQuality();

  return (
    <div className="dashboard-page water-quality-page">
      {model.sopTaskError && <div role="alert" className="glass-card" style={{padding: 16}}>
        <p>{model.copy(model.sopTaskError)}</p><Link href="/dashboard/todo">{model.copy('Back to tasks')}</Link>
      </div>}
      <WaterQualityTabs {...model} />

      {/* Toolbar */}
      <WaterQualityToolbar {...model} />

      {/* Daily Pond Grid */}
      <WaterQualityOverview {...model} />

      <Suspense fallback={<p role="status">{model.t.common.loading}</p>}>
        {model.selectedPondForHistory && <WaterHistoryDrawer {...model} />}
        {model.isLabActionModalOpen && <LabReportActionsDialog {...model} />}
        {model.isLabModalOpen && <LabReportDialog {...model} />}
        {model.isModalOpen && <WaterReadingDialog {...model} />}
      </Suspense>

      <WaterQualityStyles />
    </div>
  );
}
