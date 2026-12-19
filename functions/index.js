const admin = require("./firebaseAdmin");
const { assertCompanyMemberForCallable } = require("./shared/companyAccess");

admin.initializeApp();

Object.assign(exports, require("./testerRequests"));
Object.assign(exports, require("./verificationEmail"));
Object.assign(exports, require("./teamAccess"));
const { consultantWorkspace, refreshConsultantPond } = require("./consultants");
Object.assign(exports, { consultantWorkspace, refreshConsultantPond });
Object.assign(exports, require("./orson"));
Object.assign(exports, require("./adminMetrics"));
Object.assign(exports, require("./orsonLearning")({
  admin,
  assertCompanyMemberForCallable,
}));
Object.assign(exports, require("./adminIntelligence")({ admin }));
Object.assign(exports, require("./operationalNotifications")({ admin, assertCompanyMemberForCallable }));
exports.onPondInboxChange = require("./pondInbox").onPondInboxChange;
Object.assign(exports, require("./billing"));
Object.assign(exports, require("./referrals"));

Object.assign(exports, require('./diseasePrivacy'));

Object.assign(exports, require('./orsonAgent'));

const { readOnlyApi } = require('./readOnlyApi');
exports.readOnlyApi = readOnlyApi;
exports.founderDashboardApi = require('./founderDashboard').founderDashboardApi;
exports.reconcileFounderAccess = require('./founderDashboard').reconcileFounderAccess;

Object.assign(exports, require("./sop"));
Object.assign(exports, require('./webEfficiency'));
exports.updateInventoryHistory = require('./inventoryHistory').updateInventoryHistory;
exports.recordSupplierReturn = require('./supplierReturns').recordSupplierReturn;
exports.recordSupplierReturnBatch = require('./supplierReturns').recordSupplierReturnBatch;
exports.recordCreditedPurchasePayment = require('./supplierReturns').recordCreditedPurchasePayment;
