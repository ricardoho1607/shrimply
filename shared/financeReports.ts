import { buildCogsReport, type CogsTransaction } from './cogsReport';
import { CAPITAL_CATEGORIES, FINANCING_CATEGORIES, OTHER_EXPENSE_CATEGORIES, NON_PRODUCTION_CATEGORIES, NON_OPERATING_INCOME, amountAfterSupplierReturns, isSupplierReturn, monetaryValue } from './financeIntegrity';
import { isDateKeyInRange, normalizeFarmDateKey } from './farmDate';
import { expenseAmountForCycle, expenseMatchesCycle, requiresProductionAllocation } from './financeExpenseAllocation';

export function buildProfitLoss(input: Parameters<typeof buildCogsReport>[0], openingWip = 0, closingWip = 0) {
  return prepareProfitLoss(input)(openingWip, closingWip);
}

/** Reuse the ledger and pond totals while editing work in progress. */
export function prepareProfitLoss(input: Parameters<typeof buildCogsReport>[0]) {
  const cogs = buildCogsReport(input);
  const pondCycleById = new Map<string, string | null | undefined>();
  for (let i = 0; i < input.ponds.length; i++) {
    const pond = input.ponds[i];
    if (!pondCycleById.has(pond.id)) pondCycleById.set(pond.id, pond.cycleId);
  }
  const opexBreakdown: Record<string, number> = {};
  const otherExpenseBreakdown: Record<string, number> = {};
  let excludedCapital = 0;
  let missingAmounts = cogs.details.missingCostCount + cogs.details.missingRevenueAmountCount;
  for (const expense of input.expenses) {
    if (expense.voided || !expense.date || !isDateKeyInRange(expense.date, input.startDateKey, input.endDateKey, input.timeZone)) continue;
    const cycleId = expense.cycleId || (expense.pondId ? pondCycleById.get(expense.pondId) : undefined);
    if (!expenseMatchesCycle(expense, input.cycleScope, input.ponds)) continue;
    const amount = expenseAmountForCycle(expense, input.cycleScope, input.ponds);
    if (amount === null) { missingAmounts++; continue; }
    const category = input.normalizeCategory(expense.category || 'Uncategorised');
    if (expense.reference?.startsWith('INVENTORY-')) continue;
    if (CAPITAL_CATEGORIES.includes(category) || FINANCING_CATEGORIES.includes(category)) { excludedCapital += amount; continue; }
    const target = OTHER_EXPENSE_CATEGORIES.includes(category) ? otherExpenseBreakdown
      : !cycleId && !expense.pondAllocations?.length && !requiresProductionAllocation(expense) && !NON_PRODUCTION_CATEGORIES.includes(category) ? opexBreakdown : null;
    if (target) target[category] = (target[category] || 0) + amount;
  }
  const revenueBreakdown: Record<string, number> = {};
  for (const record of input.revenues) {
    const cycleId = record.cycleId || (record.pondId ? pondCycleById.get(record.pondId) : undefined);
    if (record.voided || !record.date || !isDateKeyInRange(record.date, input.startDateKey, input.endDateKey, input.timeZone) || (input.cycleScope !== 'all' && cycleId !== input.cycleScope)) continue;
    const category = input.normalizeCategory(record.category || 'Uncategorised');
    const amount = monetaryValue(record.amount);
    if (amount !== null && !NON_OPERATING_INCOME.includes(category)) revenueBreakdown[category] = (revenueBreakdown[category] || 0) + amount;
  }
  const baseExpenseBreakdown: Record<string, number> = {};
  for (const breakdown of [cogs.categoryBreakdown, opexBreakdown, otherExpenseBreakdown]) {
    for (const [category, amount] of Object.entries(breakdown)) baseExpenseBreakdown[category] = (baseExpenseBreakdown[category] || 0) + amount;
  }
  const totalOPEX = Object.values(opexBreakdown).reduce((a, b) => a + b, 0);
  const totalOtherExpenses = Object.values(otherExpenseBreakdown).reduce((a, b) => a + b, 0);

  return (openingWip = 0, closingWip = 0) => {
    const expenseBreakdown = { ...baseExpenseBreakdown };
    const cogsBreakdown = { ...cogs.categoryBreakdown };
    if (openingWip || closingWip) {
      const adjustment = openingWip - closingWip;
      expenseBreakdown['Production carry-forward adjustment'] = adjustment;
      cogsBreakdown['Production carry-forward adjustment'] = adjustment;
    }
    const totalCOGS = cogs.totalProductionCost + openingWip - closingWip;
    const grossProfit = cogs.revenue - totalCOGS;
    const operatingIncome = grossProfit - totalOPEX;
    return {
      ...cogs, revenueBreakdown, expenseBreakdown, totalRevenue: cogs.revenue, totalCOGS, cogsBreakdown,
      totalOPEX, opexBreakdown, totalOtherExpenses, otherExpenseBreakdown, grossProfit, operatingIncome,
      netProfit: operatingIncome - totalOtherExpenses, excludedCapital, missingAmounts,
    };
  };
}

export interface SettledTransaction extends CogsTransaction {
  paymentType?: string;
  supplierReturnApplied?: number;
  supplierRefundAmount?: number;
  settlements?: { id: string; date: string; amount: number }[];
}
/** Cash-flow uses confirmed settlement dates. Legacy entries require confirmation. */
export function buildConfirmedCashFlow(input: { expenses: SettledTransaction[]; revenues: SettledTransaction[]; startDateKey: string | null; endDateKey: string; timeZone?: string; normalizeCategory: (s: string) => string }) {
  const operating = { cashFromSales: 0, cashFromCustomers: 0, paymentToSuppliers: 0, paymentForExpenses: 0, otherOperatingCash: 0 };
  const investing = { purchaseOfAssets: 0, saleOfAssets: 0, purchaseOfInvestments: 0, saleOfInvestments: 0 };
  const financing = { loansReceived: 0, loanRepayments: 0, capitalContributed: 0, dividendsPaid: 0, ownerWithdrawals: 0 };
  let openingBalance = 0;
  let unconfirmedCount = 0;
  let invalidCount = 0;
  for (const [records, sign] of [[input.revenues, 1], [input.expenses, -1]] as const) {
    for (const record of records) {
      // Voiding a sale does not undo money actually received; refunds need their own recorded cash movement.
      if (sign === -1 && isSupplierReturn(record)) {
        const refund = monetaryValue(record.supplierRefundAmount);
        const date = normalizeFarmDateKey(record.date, input.timeZone);
        if (refund === null || refund < 0 || refund > -(monetaryValue(record.amount) ?? 0) || !date) { invalidCount++; continue; }
        if (input.startDateKey && date < input.startDateKey) openingBalance += refund;
        else if (isDateKeyInRange(date, input.startDateKey, input.endDateKey, input.timeZone)) operating.otherOperatingCash += refund;
        continue;
      }
      const amount = amountAfterSupplierReturns(record);
      if (amount === null) { invalidCount++; continue; }
      const settlements = record.settlements || [];
      const ids = new Set<string>();
      let paid = 0;
      let invalidSettlement = false;
      for (const settlement of settlements) {
        const value = monetaryValue(settlement.amount);
        if (!settlement.id || ids.has(settlement.id) || value === null || value <= 0 || !normalizeFarmDateKey(settlement.date, input.timeZone)) { invalidCount++; invalidSettlement = true; continue; }
        ids.add(settlement.id); paid += value;
      }
      if (invalidSettlement) continue;
      if (paid > amount + 0.01) { invalidCount++; continue; }
      if (!record.voided && paid < amount - 0.01) unconfirmedCount++;
      for (const settlement of settlements) {
        const value = monetaryValue(settlement.amount);
        const key = normalizeFarmDateKey(settlement.date, input.timeZone);
        if (!key || value === null || value <= 0) continue;
        if (input.startDateKey && key < input.startDateKey) { openingBalance += sign * value; continue; }
        if (!isDateKeyInRange(key, input.startDateKey, input.endDateKey, input.timeZone)) continue;
        const category = input.normalizeCategory(record.category || 'Uncategorised');
        if (sign === 1) {
          if (category === 'Loan Received') financing.loansReceived += value;
          else if (category === 'Capital Contribution') financing.capitalContributed += value;
          else if (category === 'Asset Sale') investing.saleOfAssets += value;
          else if (category === 'Shrimp Sales') operating.cashFromSales += value;
          else operating.cashFromCustomers += value;
        } else if (CAPITAL_CATEGORIES.includes(category)) investing.purchaseOfAssets += value;
        else if (category === 'Loan Payment') financing.loanRepayments += value;
        else if (category === 'Dividend') financing.dividendsPaid += value;
        else if (category === 'Owner Withdrawal') financing.ownerWithdrawals += value;
        else if (['Feed', 'Pond Additives'].includes(category)) operating.paymentToSuppliers += value;
        else operating.paymentForExpenses += value;
      }
    }
  }
  return { operating, investing, financing, openingBalance, unconfirmedCount, invalidCount };
}
