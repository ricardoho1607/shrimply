const admin = require("./firebaseAdmin");

admin.initializeApp();

let companyAccessModule;
const getAssertCompanyMemberForCallable = () =>
  (companyAccessModule ||= require("./shared/companyAccess")).assertCompanyMemberForCallable;

const lazyModule = (loader, names) => {
  let loaded;
  const load = () => (loaded ||= loader());
  for (const name of names) {
    Object.defineProperty(exports, name, {
      enumerable: true,
      configurable: true,
      get: () => load()[name],
    });
  }
};

lazyModule(() => require("./testerRequests"), [
  "requestAndroidTesterAccess",
]);
lazyModule(() => require("./verificationEmail"), [
  "sendVerificationEmail",
]);
lazyModule(() => require("./teamAccess"), [
  "createCompanyInvite",
  "revokeCompanyInvite",
  "listCompanyInvites",
  "acceptCompanyInvite",
  "createCompanyJoinRequest",
  "processCompanyJoinRequest",
  "removeCompanyMember",
  "requestCompanyDeletion",
  "approveCompanyDeletion",
  "cancelCompanyDeletion",
]);
lazyModule(() => require("./consultants"), [
  "consultantWorkspace",
  "consultantWorkspaceSingapore",
  "refreshConsultantPond",
]);
lazyModule(() => require("./orson"), [
  "getOrsonMortalityContext",
  "consultantInsights",
  "generateOrsonResponse",
  "generateOrsonResponseSingapore",
  "extractLabReportFromPdf",
  "deleteConfirmedLabReport",
  "processConfirmedLabReport",
  "notifyNearbyFarmsOnDiseaseReport",
  "orsonProactiveConsultant",
  "orsonDailySupervisor",
  "onOrsonDailyScheduleCompanyChange",
]);
lazyModule(() => require("./adminMetrics"), [
  "hardDeleteCompany",
  "getAdminMetrics",
]);
lazyModule(
  () => require("./orsonLearning")({
    admin,
    assertCompanyMemberForCallable: getAssertCompanyMemberForCallable(),
  }),
  [
    "recordOrsonPrediction",
    "orsonPondCycleLearning",
    "orsonFarmCycleLearning",
  ],
);
lazyModule(() => require("./adminIntelligence")({ admin }), [
  "searchAdminAccounts",
  "getAdminAccountIntelligence",
  "deleteAdminUser",
]);
lazyModule(
  () => require("./operationalNotifications")({
    admin,
    assertCompanyMemberForCallable: getAssertCompanyMemberForCallable(),
  }),
  [
    "ensureOperationalSummary",
    "refreshOperationalSummaries",
    "onFeedOperationalChange",
    "onAdditiveOperationalChange",
    "onAssetOperationalChange",
    "onNotificationOperationalChange",
  ],
);
lazyModule(() => require("./pondInbox"), [
  "onPondInboxChange",
]);
lazyModule(() => require("./billing"), [
  "initializeCompanyPlan",
  "getCompanyBillingSummary",
  "getCompanyBillingSummarySingapore",
  "createCompanyPhysicalPond",
  "trackPhysicalPondDeletion",
  "createMidtransPlanPayment",
  "midtransBillingWebhook",
  "scheduleCompanyPlanChange",
  "expireCompanyPlans",
]);
lazyModule(() => require("./referrals"), [
  "saveReferralInvite",
  "getReferralDashboard",
  "requestReferralPayout",
  "manageReferralPayout",
]);
lazyModule(() => require("./diseasePrivacy"), [
  "publishPublicDiseaseAlert",
  "normalizeNotificationTimestamp",
]);
lazyModule(() => require("./orsonAgent"), [
  "executeOrsonAction",
  "executeOrsonActionSingapore",
  "confirmOrsonOperation",
  "confirmOrsonOperationSingapore",
  "getOrsonOperation",
  "getOrsonAgentCatalog",
  "extractFarmDocument",
  "cleanupOrsonUploads",
]);
lazyModule(() => require("./readOnlyApi"), [
  "readOnlyApi",
]);
lazyModule(() => require("./founderDashboard"), [
  "founderDashboardApi",
  "reconcileFounderAccess",
]);
lazyModule(() => require("./sop"), [
  "getSopHistory",
  "getSopWorkspace",
  "getSopWorkspaceSingapore",
  "previewSopPondChange",
  "checkSopStageGate",
  "sopCommand",
  "deleteSop",
  "runSopScheduler",
  "onSopPondsEvidence",
  "onSopWaterObservationsEvidence",
  "onSopFeedsEvidence",
  "onSopAdditivesEvidence",
  "onSopHarvestRecordsEvidence",
  "onSopLabReportsEvidence",
  "onSopPhysicalPondsEvidence",
  "onSopBlocksEvidence",
  "onSopCyclesEvidence",
  "onSopAssetEvidence",
  "assistSop",
  "assessSopSubmission",
  "deliverSopNotifications",
  "deliverCriticalSopPush",
  "notifySopWithdrawal",
  "retrySopWithdrawals",
  "getSopVersions",
]);
lazyModule(() => require("./webEfficiency"), [
  "getWebPondOverview",
  "getWebPondOverviewSingapore",
  "getWebFinanceView",
  "getWebFinanceViewSingapore",
  "onWebExpenseChange",
  "onWebRevenueChange",
  "onWebPondChange",
  "onWebHarvestChange",
]);
lazyModule(() => require("./inventoryHistory"), [
  "updateInventoryHistory",
]);
lazyModule(() => require("./supplierReturns"), [
  "recordSupplierReturn",
  "recordSupplierReturnBatch",
  "recordCreditedPurchasePayment",
]);
lazyModule(() => require("./authClaims"), [
  "syncUserAuthClaims",
  "syncCompanyAuthClaims",
]);
