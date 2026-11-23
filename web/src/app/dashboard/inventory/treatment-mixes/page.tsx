"use client";
import { getUserErrorMessage } from '@/lib/userError';

import { confirmAppAction, showAppAlert } from '@/lib/appDialogs';

import { useSaveOperation } from '../../../../../../shared/useSaveOperation';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { db } from '@/lib/firebase';
import { ArrowLeft, Check, Loader2, Pencil, Plus, RefreshCw, Trash2, Waves, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useInventoryFeeds } from '@/hooks/useDashboardData';
import {
  archiveTreatmentMix,
  createMix,
  ingredientKey,
  makeMixBatch,
  mixRecipe,
  mixYield,
  updateMixRecipe,
  useTreatmentMix as applyTreatmentMix,
  type MixKind,
  type MixRecipe,
  type TreatmentMixComponent,
  type TreatmentMixInventoryItem,
} from '@/lib/treatmentMixInventory';
import { calculateTreatmentDoseLiters, isFeedSupplementMix } from '../../../../../../shared/treatmentMix';
import { applyFeedSupplementMix, archiveFeedMix, latestActiveFeedMixBatch, reverseFeedMixBatch } from '../../../../../../shared/feedSupplementInventory';
import styles from './TreatmentMixesPage.module.css';
import { useFarmPermissions } from '@/hooks/useFarmPermissions';
import { useDashboardCopy } from '@/hooks/useDashboardCopy';

type Ingredient = TreatmentMixInventoryItem & { key: string; collection?: 'feeds' };

type Pond = {
  id: string;
  pondName: string;
  pondArea: number;
  cycleStatus?: string;
  cycleId?: string;
  cycleName?: string;
  pondCycleId?: string;
};

const positiveNumber = (value: string) => {
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};
const message = (error: unknown) => getUserErrorMessage(error, 'Operation failed');

export default function TreatmentMixesPage() {
  const copy = useDashboardCopy();
  const { company } = useAuth();
  const { formatCurrency } = useCurrency();
  const { feeds, additives, ponds, loading, companyId } = useInventoryFeeds<TreatmentMixInventoryItem, TreatmentMixInventoryItem, Pond>();
  const [kind, setKind] = useState<MixKind>('treatmentMix');
  const isFeedMix = kind === 'feedMix';
  const unit = isFeedMix ? 'kg' : 'L';
  const [showCreate, setShowCreate] = useState(false);
  const [ingredientEdit, setIngredientEdit] = useState<{
    mix: TreatmentMixInventoryItem;
    ingredients: Ingredient[];
  } | null>(null);
  const [useMix, setUseMix] = useState<TreatmentMixInventoryItem | null>(null);
  const [batchMix, setBatchMix] = useState<TreatmentMixInventoryItem | null>(null);
  const [name, setName] = useState('');
  const [batchYield, setBatchYield] = useState('');
  const [notes, setNotes] = useState('');
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [selectedIngredientIds, setSelectedIngredientIds] = useState<string[]>([]);
  const [isIngredientMenuOpen, setIngredientMenuOpen] = useState(false);
  const [pondId, setPondId] = useState('');
  const [doseInput, setDoseInput] = useState('');
  const { save } = useSaveOperation();
  const [saving, setSaving] = useState(false);
  const hasPermission = useFarmPermissions();
  const canEdit = hasPermission('manageFeedInventory');

  const inventory = isFeedMix ? feeds : additives;
  const mixes = inventory.filter((item) => item.inventoryKind === kind && !item.archived);
  const ingredients = useMemo<Ingredient[]>(() => [
    ...(isFeedMix ? feeds
      .filter(item => !item.archived && item.inventoryKind !== 'feedMix')
      .map(item => ({ ...item, collection: 'feeds' as const, key: `feeds:${item.id}` })) : []),
    ...additives.filter(item => !item.archived && item.inventoryKind !== 'treatmentMix')
      .map(item => ({ ...item, key: `additives:${item.id}` })),
  ], [feeds, additives, isFeedMix]);
  const editMix = ingredientEdit?.mix;
  const ingredientInventory = ingredientEdit?.ingredients ?? ingredients;
  const selectedIngredients = selectedIngredientIds.flatMap(key => {
    const item = ingredientInventory.find(ingredient => ingredient.key === key);
    return item ? [item] : [];
  });
  const ingredientOptions = ingredientInventory.filter(item => editMix || item.totalStock > 0);
  const missingIngredients = mixRecipe(editMix)?.components.filter(component => {
    const key = ingredientKey(component);
    return selectedIngredientIds.includes(key) && !selectedIngredients.some(item => item.key === key);
  }) ?? [];
  const activePonds = useMemo(() => ponds.filter((pond) => pond.cycleStatus !== 'ended'), [ponds]);
  const selectedPond = activePonds.find((pond) => pond.id === pondId);
  const dose = useMemo(() => {
    const parsedPpm = positiveNumber(doseInput);
    return !isFeedMix && selectedPond && parsedPpm ? calculateTreatmentDoseLiters(selectedPond.pondArea, parsedPpm) : null;
  }, [doseInput, isFeedMix, selectedPond]);

  const reset = () => {
    if (save.busy) return;
    save.reset();
    setShowCreate(false);
    setIngredientEdit(null);
    setUseMix(null);
    setBatchMix(null);
    setName('');
    setBatchYield('');
    setNotes('');
    setQuantities({});
    setSelectedIngredientIds([]);
    setIngredientMenuOpen(false);
    setPondId('');
    setDoseInput('');
    setSaving(false);
  };

  const openIngredientEditor = (mix: TreatmentMixInventoryItem) => {
    const recipe = mixRecipe(mix);
    if (!recipe || !save.reset()) return;
    setName(mix.itemName);
    setBatchYield(String(mixYield(recipe)));
    setNotes(recipe.notes ?? '');
    setSelectedIngredientIds(recipe.components.map(ingredientKey));
    setQuantities(Object.fromEntries(recipe.components.map((component) => {
      const key = ingredientKey(component);
      const item = ingredients.find(ingredient => ingredient.key === key);
      return [key, item && (item.unit || 'kg') === component.unit ? String(component.quantity) : ''];
    })));
    setIngredientEdit({ mix, ingredients });
  };

  const saveMix = async () => {
    if (!companyId || !canEdit) return;
    const finalYield = positiveNumber(batchYield);
    const components: TreatmentMixComponent[] = selectedIngredients.flatMap((item) => {
      const quantity = positiveNumber(quantities[item.key] || '');
      return quantity ? [{
        additiveId: item.id, additiveName: item.itemName, quantity, unit: item.unit || 'kg',
        ...(item.collection ? { collection: item.collection } : {}),
      }] : [];
    });
    if (missingIngredients.length) return showAppAlert(copy('Remove unavailable ingredients before saving.'));
    if (!name.trim() || !finalYield) return showAppAlert(copy(isFeedMix ? 'Enter a mix name and final weight.' : 'Enter a mix name and final volume.'));
    if (!components.length || components.length !== selectedIngredientIds.length) {
      return showAppAlert(copy('Select at least one ingredient and enter a positive quantity for each.'));
    }
    const operationId = save.id(`mix:${companyId}`);
    if (inventory.some(item => !item.archived && item.id !== (editMix?.id ?? operationId)
      && item.itemName.trim().toLowerCase() === name.trim().toLowerCase())) {
      return showAppAlert(copy('That inventory name already exists.'));
    }
    const details = { components, notes };
    const recipe: MixRecipe = isFeedMix ? { yieldKg: finalYield, ...details } : { yieldLiters: finalYield, ...details };
    if (!save.acquire()) return;
    setSaving(true);
    try {
      const expectedRecipe = mixRecipe(editMix);
      if (editMix && expectedRecipe) {
        await updateMixRecipe(companyId, editMix.id, kind, { name: editMix.itemName, recipe: expectedRecipe }, { name, recipe });
      } else {
        await createMix(companyId, kind, { name, recipe, timeZone: company?.timeZone, operationId });
      }
      save.complete();
      save.release();
      reset();
    } catch (error) {
      showAppAlert(copy(message(error)));
      setSaving(false);
    }
    finally { save.release(); setSaving(false); }
  };

  const toggleIngredient = (id: string) => {
    const isSelected = selectedIngredientIds.includes(id);
    setSelectedIngredientIds((current) => isSelected ? current.filter((itemId) => itemId !== id) : [...current, id]);
    if (isSelected) {
      setQuantities((values) => {
        const next = { ...values };
        delete next[id];
        return next;
      });
    }
  };

  const confirmBatch = async () => {
    const recipe = mixRecipe(batchMix ?? undefined);
    if (!companyId || !canEdit || !batchMix || !recipe) return;
    if (!save.acquire()) return;
    setSaving(true);
    try {
      await makeMixBatch(companyId, batchMix.id, kind, company?.timeZone, save.id(`batch:${batchMix.id}`), recipe);
      save.complete();
      save.release();
      reset();
    } catch (error) {
      showAppAlert(copy(message(error)));
      setSaving(false);
    }
    finally { save.release(); setSaving(false); }
  };

  const deleteMix = async (mix: TreatmentMixInventoryItem) => {
    if (!companyId || !canEdit || !save.acquire()) return;
    setSaving(true);
    try {
      if (await confirmAppAction(copy('Delete {name}? Batch and usage history will be kept.', { name: mix.itemName }))) {
        if (isFeedMix) await archiveFeedMix(db, companyId, mix.id);
        else await archiveTreatmentMix(companyId, mix.id);
      }
    } catch (error) {
      showAppAlert(copy(message(error)));
    } finally {
      save.release();
      setSaving(false);
    }
  };

  const undoBatch = async (mix: TreatmentMixInventoryItem, batchId: string) => {
    if (!companyId || !canEdit || !save.acquire()) return;
    setSaving(true);
    try {
      if (await confirmAppAction(copy('Undo the latest batch of {name}? The ingredients will be returned to stock.', { name: mix.itemName }))) {
        await reverseFeedMixBatch(db, companyId, mix.id, batchId, company?.timeZone);
      }
    } catch (error) {
      showAppAlert(copy(message(error)));
    } finally {
      save.release();
      setSaving(false);
    }
  };

  const recordUse = async () => {
    if (!companyId || !canEdit) return;
    if (!useMix || !selectedPond) return showAppAlert(copy('Select a pond.'));
    const amount = positiveNumber(doseInput);
    if (!amount) return showAppAlert(copy(isFeedMix ? 'Enter a mix quantity of at least 0.001 kg.' : 'PPM must be greater than zero.'));
    if (isFeedMix && amount > useMix.totalStock) {
      return showAppAlert(copy('Only {amount} kg is available.', { amount: useMix.totalStock }));
    }
    if (!save.acquire()) return;
    setSaving(true);
    try {
      if (isFeedMix) {
        await applyFeedSupplementMix(db, companyId, useMix.id, selectedPond.id, amount, company?.timeZone, notes, save.id(`supplement:${useMix.id}`));
      } else {
        await applyTreatmentMix(companyId, useMix.id, {
          id: selectedPond.id,
          name: selectedPond.pondName,
          areaM2: selectedPond.pondArea,
          cycleId: selectedPond.cycleId,
          cycleName: selectedPond.cycleName,
          pondCycleId: selectedPond.pondCycleId,
        }, amount, company?.timeZone, notes, save.id(`treatment:${useMix.id}`));
      }
      save.complete();
      save.release();
      reset();
    } catch (error) {
      showAppAlert(copy(message(error)));
      setSaving(false);
    }
    finally { save.release(); setSaving(false); }
  };

  if (loading) return <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}><Loader2 className="animate-spin" size={42} /></div>;

  return (
    <div className="dashboard-page-relaxed authenticated-compact-page business-dashboard-page" style={{ paddingBottom: 40 }}>
      <div className={`dashboard-inline-toolbar ${styles.toolbarCompact}`}>
        <Link href="/dashboard/inventory/feeds" className="dashboard-action dashboard-action-secondary" aria-label={copy('Back to feeds and additives')}><ArrowLeft size={18} /></Link>
        <div className={styles.toolbarCopy}>
          <h1>{copy(isFeedMix ? 'Feed Mixes' : 'Treatment Mixes')}</h1>
          <p>{copy(isFeedMix ? 'Prepare batches for daily feeding.' : 'Prepare recipes, then apply finished mix to ponds by PPM.')}</p>
        </div>
        {canEdit && <button className="dashboard-action dashboard-action-primary" disabled={saving} onClick={() => { if (save.reset()) setShowCreate(true); }}><Plus size={17} /> {copy('Create Mix')}</button>}
      </div>

      <div className={styles.mixSwitch} role="group" aria-label={copy('Mix type')}>
        {(['treatmentMix', 'feedMix'] as const).map(option => (
          <button key={option} type="button" className={`dashboard-action ${kind === option ? 'dashboard-action-primary' : 'dashboard-action-secondary'}`}
            aria-pressed={kind === option} disabled={saving} onClick={() => { reset(); setKind(option); }}>
            {copy(option === 'feedMix' ? 'Feed Mixes' : 'Treatment Mixes')}
          </button>
        ))}
      </div>

      {!isFeedMix && <div className={styles.doseLogic}>
        <strong style={{ color: 'var(--primary)' }}>{copy('Dose logic:')}</strong> {copy('at the current assumed 1 m depth, required litres = PPM × pond area (m²) ÷ 1,000. A 2,500 m² pond at 2 PPM uses 5 L.')}
      </div>}

      <div className={styles.mixGrid}>
        {mixes.map((mix) => {
          const supplement = isFeedSupplementMix(mix);
          const latestBatch = isFeedMix ? latestActiveFeedMixBatch(mix) : undefined;
          const batchToUndo = latestBatch?.source === 'treatmentMixProduction' && latestBatch.id
            && mix.totalStock >= latestBatch.quantity ? latestBatch.id : undefined;
          const lastApplication = supplement ? mix.usageHistory?.findLast(entry => entry.feedSupplementApplication === true) : undefined;
          return (
            <article key={mix.id} className={`glass-card ${styles.mixCard}`} style={{ padding: 16 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ flex: 1 }}><h2 style={{ margin: 0, fontSize: 19 }}>{mix.itemName}</h2><div style={{ marginTop: 4, color: 'var(--text-muted)' }}>{mix.totalStock || 0} {copy(isFeedMix ? 'kg available' : 'L available')}</div></div>
                <strong>{formatCurrency(mix.totalCost || 0)}</strong>
              </div>
              <div style={{ marginTop: 16, padding: 14, borderRadius: 14, background: 'var(--bg-mid)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{copy('Recipe for')} {mixYield(mixRecipe(mix))} {unit}</strong>
                  {canEdit && mixRecipe(mix) && (
                    <button type="button" className="dashboard-action dashboard-action-secondary" disabled={saving} onClick={() => openIngredientEditor(mix)}>
                      <Pencil size={15} /> {copy('Edit Mix')}
                    </button>
                  )}
                </div>
                {(mixRecipe(mix)?.components || []).map((component) => <div key={ingredientKey(component)} style={{ marginTop: 7, color: 'var(--text-muted)' }}>{component.quantity} {component.unit} · {component.additiveName}</div>)}
              </div>
              {lastApplication && <p className={styles.selectionHint}>{copy('Last application: {pond} · {quantity} kg', { pond: lastApplication.pondName || '', quantity: lastApplication.quantity })}</p>}
              {canEdit && <div className={styles.mixActions}>
                <button className="dashboard-action dashboard-action-secondary" style={{ flex: 1 }} disabled={saving || !mixRecipe(mix)} onClick={() => { if (save.reset()) setBatchMix(mix); }}><RefreshCw size={17} /> {copy('Make Batch')}</button>
                {isFeedMix && !supplement ? (
                  mix.totalStock > 0 && <Link className="dashboard-action dashboard-action-primary" href="/dashboard/feed" style={{ flex: 1 }}>{copy('Log Feeding')}</Link>
                ) : <button className="dashboard-action dashboard-action-primary" style={{ flex: 1 }} onClick={() => { if (save.reset()) setUseMix(mix); }} disabled={saving || (mix.totalStock || 0) <= 0}><Waves size={17} /> {copy(supplement ? 'Apply to Pond' : 'Use')}</button>}
                {batchToUndo && <button type="button" className="dashboard-action dashboard-action-secondary"
                  disabled={saving} onClick={() => void undoBatch(mix, batchToUndo)}>{copy('Undo Latest Batch')}</button>}
                {mix.totalStock === 0 && <button type="button" className="dashboard-action dashboard-action-secondary"
                  disabled={saving} aria-label={copy('Delete {name}', { name: mix.itemName })} onClick={() => void deleteMix(mix)}><Trash2 size={16} /></button>}
              </div>}
            </article>
          );
        })}
      </div>
      {!mixes.length && <div className={styles.emptyState}><h2>{isFeedMix ? copy('No feed mixes yet') : copy('No treatment mixes yet')}</h2><p>{copy(isFeedMix ? 'Create a reusable recipe from feed and additives.' : 'Create a reusable recipe from your additive inventory.')}</p></div>}

      {(showCreate || editMix || useMix || batchMix) && (
        <div
          className={`responsive-modal-overlay ${styles.modalOverlay}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) reset();
          }}
          style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(5,20,30,.55)', display: 'grid', placeItems: 'center', padding: 12 }}
        >
          <div className={`glass-card responsive-modal ${styles.modal}`} role="dialog" aria-modal="true" aria-labelledby="treatment-mix-modal-title" style={{ width: 'min(620px, 100%)', maxHeight: 'calc(100dvh - 24px)', overflow: 'hidden', padding: 0, background: '#fff' }}>
            <fieldset disabled={saving} style={{ display: 'contents' }}>
            <div className={`responsive-modal-header ${styles.modalHeader}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 16 }}>
              <div><h2 id="treatment-mix-modal-title" style={{ margin: 0 }}>{editMix ? `${copy('Edit Mix')} · ${editMix.itemName}` : showCreate ? copy(isFeedMix ? 'Create Feed Mix' : 'Create Treatment Mix') : useMix ? `${copy('Use')} ${useMix.itemName}` : `${copy('Make')} ${batchMix?.itemName}`}</h2><p style={{ color: 'var(--text-faint)' }}>{editMix ? copy('Changes apply to future batches. Existing batches and stock stay as recorded.') : showCreate ? copy('Saving makes the first batch and deducts ingredients.') : useMix ? copy(isFeedMix ? 'Select the pond and enter the amount used.' : 'Select the pond and PPM.') : copy('Confirm the recipe before deducting ingredients.')}</p></div>
              <button className="dashboard-action dashboard-action-secondary" onClick={reset} aria-label={copy('Close')}><X size={18} /></button>
            </div>

            <div className={`responsive-modal-body ${styles.modalBody}`}>
            {showCreate || editMix ? <>

                <label style={labelStyle}>{copy('Mix name')}<input style={inputStyle} value={name} onChange={(event) => setName(event.target.value)} placeholder={isFeedMix ? undefined : copy('e.g. Ionisation')} /></label>
              <label style={labelStyle}>{copy(isFeedMix ? 'Final prepared weight (kg)' : 'Final prepared volume (L)')}<input style={inputStyle} type="number" min="0" step="any" value={batchYield} onChange={(event) => setBatchYield(event.target.value)} /></label>
              <section className={styles.ingredientsSection}>
                <div className={styles.ingredientsHeader}>
                  <div><h3>{copy(isFeedMix ? 'Ingredients' : 'Additive ingredients')}</h3><p>{copy('Select ingredients and enter the amount for one batch.')}</p></div>
                  <span>{selectedIngredientIds.length} {copy('selected')}</span>
                </div>
                <div className={styles.ingredientPicker}>
                  <button
                    type="button"
                    className="dashboard-action dashboard-action-secondary"
                    aria-label={copy('Select ingredients')}
                    aria-haspopup="menu"
                    aria-expanded={isIngredientMenuOpen}
                    onClick={() => setIngredientMenuOpen((current) => !current)}
                  ><Plus size={16} /> {copy('Select ingredients')}</button>
                  {isIngredientMenuOpen && (
                    <div className={styles.ingredientMenu} role="menu" aria-label={copy('Select ingredients')}>
                      {ingredientOptions.length === 0 ? (
                        <p>{copy(isFeedMix || editMix ? 'No ingredients are available.' : 'No stocked additives are available. Add additive stock from Feeds & Additives first.')}</p>
                      ) : ingredientOptions.map((item) => {
                        const isSelected = selectedIngredientIds.includes(item.key);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            role="menuitemcheckbox"
                            aria-checked={isSelected}
                            onClick={() => toggleIngredient(item.key)}
                          >
                            <span><strong>{item.itemName}</strong><small>{isFeedMix && `${copy(item.collection ? 'Feed' : 'Additive')} · `}{item.totalStock || 0} {item.unit || 'kg'} {copy('available')}</small></span>
                            {isSelected && <Check size={17} aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                {selectedIngredientIds.length === 0 ? (
                  <p className={styles.selectionHint}>{copy('No ingredients selected yet.')}</p>
                ) : selectedIngredients.map((item) => <div key={item.key} className={styles.ingredientRow}>
                  <div><strong>{item.itemName}</strong><small>{isFeedMix && `${copy(item.collection ? 'Feed' : 'Additive')} · `}{item.totalStock || 0} {item.unit || 'kg'} {copy('available')}</small></div>
                  <input aria-label={`${item.itemName} ${copy('quantity')}`} style={inputStyle} type="number" min="0" max={editMix ? undefined : item.totalStock || undefined} step="any" value={quantities[item.key] || ''} onChange={(event) => setQuantities((current) => ({ ...current, [item.key]: event.target.value }))} placeholder="0" />
                  <span>{item.unit || 'kg'}</span>
                  <button type="button" aria-label={`${copy('Remove')} ${item.itemName}`} onClick={() => toggleIngredient(item.key)}><X size={16} /></button>
                </div>)}
                {missingIngredients.map((component) => <div key={ingredientKey(component)} className={styles.ingredientRow}>
                  <div><strong>{component.additiveName}</strong><small>{copy('No longer in inventory')}</small></div>
                  <span>{component.quantity}</span><span>{component.unit}</span>
                  <button type="button" aria-label={`${copy('Remove')} ${component.additiveName}`} onClick={() => toggleIngredient(ingredientKey(component))}><X size={16} /></button>
                </div>)}
              </section>
            </> : useMix ? <>
              <div style={{ ...labelStyle, display: 'block' }}>{copy('Pond')}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{activePonds.map((pond) => <button key={pond.id} className={`dashboard-action ${pond.id === pondId ? 'dashboard-action-primary' : 'dashboard-action-secondary'}`} onClick={() => setPondId(pond.id)}>{pond.pondName} · {pond.pondArea} m²</button>)}</div>
              <label style={labelStyle}>{copy(isFeedMix ? 'Mix quantity (kg)' : 'Treatment concentration (PPM)')}<input style={inputStyle} type="number" min={isFeedMix ? '0.001' : '0'} step="any" value={doseInput} onChange={(event) => setDoseInput(event.target.value)} /></label>
              {isFeedMix && <p className={styles.selectionHint}>{useMix.totalStock || 0} {copy('kg available')}</p>}
              {dose && <div style={{ marginTop: 14, padding: 16, borderRadius: 14, background: 'var(--primary-dim)' }}><strong>{copy('Dose')}: {dose.requiredMixLiters} L</strong><div style={{ marginTop: 5 }}>{doseInput} PPM × {selectedPond?.pondArea} m² ÷ 1,000</div>{useMix && dose.requiredMixLiters > useMix.totalStock && <div style={{ marginTop: 6, color: '#c0392b', fontWeight: 600 }}>{copy('Only {amount} L is available.', { amount: useMix.totalStock })}</div>}</div>}
            </> : <div className={styles.batchSummary}>
              <strong>{copy('Recipe for')} {mixYield(mixRecipe(batchMix ?? undefined))} {unit}</strong>
              {(mixRecipe(batchMix ?? undefined)?.components || []).map((component) => <div key={ingredientKey(component)}><span>{component.additiveName}</span><strong>{component.quantity} {component.unit}</strong></div>)}
            </div>}

            {!batchMix && <label style={labelStyle}>{copy('Notes (optional)')}<textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>}
            </div>
            <div className={`responsive-modal-footer ${styles.modalFooter}`}>
              <button className="dashboard-action dashboard-action-secondary" onClick={reset}>{copy('Cancel')}</button>
              <button className="dashboard-action dashboard-action-primary" disabled={saving} onClick={showCreate || editMix ? saveMix : useMix ? recordUse : confirmBatch}>{saving ? <Loader2 className="animate-spin" size={18} /> : editMix ? copy('Save Changes') : showCreate ? copy('Save & Make First Batch') : useMix ? copy(isFeedMix ? 'Record Application' : 'Record Treatment') : copy('Make Batch')}</button>
            </div>
            </fieldset>
          </div>
        </div>
      )}
    </div>
  );
}

const labelStyle = { display: 'grid', gap: 8, marginTop: 16, fontSize: 13, fontWeight: 600 } as const;
const inputStyle = { width: '100%', minHeight: 46, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg-mid)', color: 'var(--text)' } as const;
