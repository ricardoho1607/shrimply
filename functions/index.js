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
lazyModule(() => require("./pondRouter"), [
  "onPondDocumentWritten",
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
lazyModule(() => require("./webEfficiency"), [
  "getWebPondOverview",
  "getWebPondOverviewSingapore",
  "getWebFinanceView",
  "getWebFinanceViewSingapore",
  "onWebExpenseChange",
  "onWebRevenueChange",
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
