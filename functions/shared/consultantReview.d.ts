import type { ConsultantAlert, ConsultantPond } from "../../shared/consultants";
export function consultantIssues(pond: ConsultantPond): string[];
export function overdueReadings(pond: ConsultantPond): string[];
export function consultantAlerts(pond: ConsultantPond): ConsultantAlert[];
export function recordGaps(pond: ConsultantPond): string[];
