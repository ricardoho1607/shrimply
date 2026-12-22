import * as FileSystem from "expo-file-system/legacy";
import { exportSamplingReportPDF } from "../../app/services/samplingReportExportService";
import type { ConsultantSamplingReport } from "../../shared/consultants";
import type { PdfLanguage } from "../../shared/pdfReportI18n";
import { consultantSamplingCsv } from "../../shared/consultantExport";
import { consultantText } from "../../shared/consultantCopy";

// Android's share sheet may have no receiver for CSV. Let the user choose
// a destination for either file type, without requesting device-wide access.
export async function saveAndroidSamplingDay(
  report: ConsultantSamplingReport,
  format: "PDF" | "CSV",
  language: PdfLanguage,
) {
  const storage = FileSystem.StorageAccessFramework;
  const permission = await storage.requestDirectoryPermissionsAsync(
    storage.getUriForDirectoryInRoot("Documents"),
  );
  if (!permission.granted) return false;
  const farm = report.farmName
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .trim()
    .slice(0, 65);
  const name = ["Sampling", report.reportPeriod, farm]
    .filter(Boolean)
    .join("_");
  const pdf = format === "PDF";
  const temp = pdf
    ? await exportSamplingReportPDF(report, language, "temporary")
    : null;
  try {
    const body = temp
      ? await FileSystem.readAsStringAsync(temp, {
          encoding: FileSystem.EncodingType.Base64,
        })
      : consultantSamplingCsv(report, (key) => consultantText(key, language));
    const file = await storage.createFileAsync(
      permission.directoryUri,
      name,
      pdf ? "application/pdf" : "text/csv",
    );
    try {
      await storage.writeAsStringAsync(file, body, {
        encoding: pdf
          ? FileSystem.EncodingType.Base64
          : FileSystem.EncodingType.UTF8,
      });
    } catch (error) {
      await storage.deleteAsync(file, { idempotent: true }).catch(() => {});
      throw error;
    }
    return true;
  } finally {
    if (temp)
      await FileSystem.deleteAsync(temp, { idempotent: true }).catch(() => {});
  }
}
