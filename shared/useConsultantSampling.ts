import { useState } from "react";
import type {
  ConsultantClient,
  ConsultantPond,
  ConsultantSamplingReport,
} from "./consultants";
import type { useConsultants } from "./useConsultants";
import { consultantText } from "./consultantCopy";
import { createNumericNameComparator } from "./pondNameSort";

export function useConsultantSampling(
  model: ReturnType<typeof useConsultants>,
  currentFarm: ConsultantClient | undefined,
  language: string,
  name: string | undefined,
  save: (report: ConsultantSamplingReport) => Promise<unknown>,
) {
  const [companyId, setCompanyId] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const tr = (key: string, values?: Record<string, string | number>) =>
    consultantText(key, language, values);
  const farm =
    currentFarm ??
    model.workspace?.clients.find((client) => client.companyId === companyId);
  const compareNames = createNumericNameComparator();
  const ponds = (farm?.ponds || [])
    .filter((p) => p.active)
    .sort(
      (a, b) =>
        (a.blockName || "").localeCompare(b.blockName || "") ||
        compareNames(a.name, b.name),
    );
  const selected = new Set(ids);
  const chosen = ponds.filter((p) => selected.has(p.id));
  const today = ponds[0]?.farmDate;
  const invalid = !to || from > to || to > today;
  const openFor = (client: ConsultantClient) => {
    const active = client.ponds.filter((pond) => pond.active);
    if (!client.permissions.exportReports || !active.length) return;
    setCompanyId(client.companyId);
    setIds(active.map((p) => p.id));
    setFrom(active.map((p) => p.docStart || "").sort()[0]);
    setTo(active[0].farmDate);
    model.clearError();
  };
  const close = () => setCompanyId("");
  const generate = async (
    client: ConsultantClient,
    list: ConsultantPond[],
    start: string,
    end: string,
    output = save,
  ) => {
    if (!client.permissions.exportReports || !list.length) return;
    const success = await model.exportSampling(
      client.companyId,
      list.map((p) => p.id),
      start,
      end,
      async (rows) => {
        const included = list.filter((_, i) => rows[i].samplingHistory.length);
        if (!included.length)
          throw new Error("No weight samples for these dates.");
        const blocks = [
          ...new Set(included.map((p) => p.blockName).filter(Boolean)),
        ];
        await output({
          farmName: client.companyName,
          companyName: client.companyName,
          preparedByConsultant: true,
          technician: name || tr("Consultant"),
          block: blocks.join(", ") || tr("Selected ponds"),
          reportDate: new Date().toISOString(),
          reportPeriod:
            start === end ? end : (start || tr("Cycle start")) + " – " + end,
          ponds: rows.filter((p) => p.samplingHistory.length),
        });
      },
    );
    if (success && currentFarm) close();
  };
  return {
    tr,
    farm,
    openFor,
    open: () => currentFarm && openFor(currentFarm),
    close,
    ponds,
    selected,
    from,
    to,
    setFrom,
    setTo,
    today,
    invalid,
    visible:
      !!farm?.permissions.exportReports &&
      farm.companyId === companyId &&
      !!ponds.length,
    count: chosen.length,
    all: chosen.length === ponds.length,
    toggleAll: () =>
      setIds(chosen.length === ponds.length ? [] : ponds.map((p) => p.id)),
    toggle: (id: string) =>
      setIds((prev) =>
        prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id],
      ),
    submit: (output = save) =>
      farm && !invalid && generate(farm, chosen, from, to, output),
    downloadDay: (date: string, pondIds: string[], output = save) => {
      const ids = new Set(pondIds);
      const sampled = ponds.filter((pond) => ids.has(pond.id));
      if (farm && sampled.length === ids.size)
        return generate(farm, sampled, date, date, output);
    },
  };
}
