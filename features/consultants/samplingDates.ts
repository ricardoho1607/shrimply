import type { ConsultantCall } from "../../shared/useConsultants";

export type SamplingDay = { date: string; pondIds: string[] };
export type SamplingMonth = { month: string; data: SamplingDay[] };

export async function listSamplingDates(
  call: ConsultantCall,
  companyId: string,
  pondIds: string[],
  signal?: AbortSignal,
): Promise<SamplingMonth[]> {
  const byDate = new Map<string, Set<string>>();
  const batchSize = 20;
  for (let offset = 0; offset < pondIds.length; offset += batchSize) {
    if (signal?.aborted) return [];
    const batch = pondIds.slice(offset, offset + batchSize);
    const { dates } = await call<{
      dates: { pondId: string; days: string[] }[];
    }>("samplingDates", { companyId, pondIds: batch });
    for (const { pondId, days } of dates) {
      if (!batch.includes(pondId)) continue;
      for (const date of days) {
        const ids = byDate.get(date) ?? new Set<string>();
        ids.add(pondId);
        byDate.set(date, ids);
      }
    }
  }
  if (signal?.aborted) return [];
  if (pondIds.length > batchSize) {
    await call("samplingDates", { companyId, pondIds, checkOnly: true });
  }
  const sections: SamplingMonth[] = [];
  for (const date of [...byDate.keys()].sort().reverse()) {
    const month = date.slice(0, 7);
    if (sections[sections.length - 1]?.month !== month)
      sections.push({ month, data: [] });
    sections[sections.length - 1].data.push({
      date,
      pondIds: [...byDate.get(date)!],
    });
  }
  return sections;
}
