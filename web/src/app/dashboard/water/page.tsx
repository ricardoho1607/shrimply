"use client";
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
      <WaterQualityTabs {...model} />

      {/* Toolbar */}
      <WaterQualityToolbar {...model} />

      {/* Daily Pond Grid */}
      <WaterQualityOverview
        loading={model.loading}
        activeView={model.activeView}
        enterpriseOwnerView={model.enterpriseOwnerView}
        filteredPonds={model.filteredPonds}
        copy={model.copy}
        company={model.company}
        today={model.today}
        setSelectedPondForHistory={model.setSelectedPondForHistory}
        getLatestWQ={model.getLatestWQ}
        getSeverityStyle={model.getSeverityStyle}
        savePending={model.savePending}
        t={model.t}
        canEditWater={model.canEditWater}
        openWaterRecord={model.openWaterRecord}
        groupedLabReports={model.groupedLabReports}
        toggleLabDateGroup={model.toggleLabDateGroup}
        expandedLabDateKeys={model.expandedLabDateKeys}
        expandedLabReportId={model.expandedLabReportId}
        accessiblePonds={model.accessiblePonds}
        setExpandedLabReportId={model.setExpandedLabReportId}
        canManageLabReports={model.canManageLabReports}
        openLabReportReview={model.openLabReportReview}
        handleDeleteLabReport={model.handleDeleteLabReport}
        downloadingLabReportId={model.downloadingLabReportId}
        handleDownloadLabReport={model.handleDownloadLabReport}
        formatLabValue={model.formatLabValue}
        filteredLabReports={model.filteredLabReports}
      />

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
