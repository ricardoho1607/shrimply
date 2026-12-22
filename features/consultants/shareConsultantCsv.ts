import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

export async function shareConsultantCsv(csv: string, date: string) {
  if (!(await Sharing.isAvailableAsync()))
    throw new Error("File sharing is unavailable on this device.");
  const suffix = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? "-" + date : "";
  const uri =
    FileSystem.cacheDirectory +
    "shrimply-consultant-sampling" +
    suffix +
    ".csv";
  try {
    await FileSystem.writeAsStringAsync(uri, csv);
    await Sharing.shareAsync(uri, {
      mimeType: "text/csv",
      UTI: "public.comma-separated-values-text",
    });
  } finally {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  }
}
