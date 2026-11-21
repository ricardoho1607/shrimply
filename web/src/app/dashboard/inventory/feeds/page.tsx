"use client";
import {
  Loader2
} from 'lucide-react';
import { useInventoryFeeds } from './useInventoryFeeds';
import { app } from '@/lib/firebase';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBulkSupplierReturn } from '../../../../../../shared/useBulkSupplierReturn';

import { InventoryEntryDialog } from './InventoryEntryDialog';
import { InventoryFeedsStyles } from './InventoryFeedsStyles';
import { InventoryOverview } from './InventoryOverview';
import { InventoryToolbar } from './InventoryToolbar';
import { BulkSupplierReturnDialog } from './BulkSupplierReturnDialog';
export default function InventoryFeedsPage() {
  const model = useInventoryFeeds();
  const { currentLanguage } = useLanguage();
  const bulkReturn = useBulkSupplierReturn(app, model.save, model.company, currentLanguage);
  const { loading } = model;
  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <Loader2 className="animate-spin" size={48} color="var(--primary)" />
      </div>
    );
  }
  return (
    <div className="inventory-feeds-page dashboard-page-relaxed authenticated-compact-page business-dashboard-page" style={{ paddingBottom: '32px' }}>
      <InventoryToolbar {...model} bulkReturnLabel={bulkReturn.copy.action} openBulkReturn={() => bulkReturn.open(model.feeds)} />
      {bulkReturn.saved && <p role="status">{bulkReturn.copy.saved}</p>}

      {/* Main Content Area */}
      <InventoryOverview {...model} />

      {/* -- MODERNIZED MODALS --------------------------------------------- */}
      <InventoryEntryDialog {...model} />
      {bulkReturn.rows && model.canEditInventory && (
        <BulkSupplierReturnDialog bulkReturn={bulkReturn} savePending={model.savePending}
          cancelLabel={model.t.actions.cancel} />
      )}

      <InventoryFeedsStyles />
    </div>
  );
}
