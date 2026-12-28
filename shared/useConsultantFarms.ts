import { useState } from "react";
import {
  type ConsultantAction,
  type ConsultantPond,
  consultantAlerts,
  consultantBlocks,
  consultantOverdue,
  consultantPondKey,
} from "./consultants";
import { createNumericNameComparator } from "./pondNameSort";
import type { useConsultants } from "./useConsultants";

type Pond = ConsultantPond & { companyName: string };
type Priority = { critical: number; issues: number; overdue: number };

export type FarmTab =
  "Farms" | "Attention" | "Watchlist" | "Follow-ups" | "Access";
export function useConsultantFarms(
  model: ReturnType<typeof useConsultants>,
  language = "en",
) {
  const [tab, setTab] = useState<FarmTab>("Farms");
  const [farmId, setFarmId] = useState("");
  const [blockKey, setBlockKey] = useState<string | null | undefined>();
  const [search, setSearch] = useState("");
  const [lens, setLens] = useState<"Water" | "Growth" | "Feeding">("Water");
  const [recap, setRecap] = useState<{
    scope: string;
    text: string;
    actions: ConsultantAction[];
    open: boolean;
  } | null>(null);
  const clients = model.workspace?.clients || [];
  const farm = clients.find((c) => c.companyId === farmId);
  const searchTerm = search.trim().toLowerCase();
  const ponds: Pond[] = [];
  // Recompute on each render so refreshed readings and farm dates take effect.
  const priorities = new Map<Pond, Priority>();
  const farms = clients
    .map((c) => {
      let active = 0;
      let review = 0;
      let overdue = 0;
      for (const p of c.ponds) {
        const pond = { ...p, companyName: c.companyName };
        ponds.push(pond);
        if (!pond.active) continue;
        active++;
        const alerts = consultantAlerts(pond);
        const late = Number(consultantOverdue(pond));
        if (alerts.length) review++;
        overdue += late;
        priorities.set(pond, {
          critical: Number(alerts[0]?.severity === "critical"),
          issues: alerts.length,
          overdue: late,
        });
      }
      return {
        ...c,
        active,
        review,
        overdue,
        blocks: consultantBlocks(c.ponds).filter((b) => b.key).length,
      };
    })
    .filter((c) => c.companyName.toLowerCase().includes(searchTerm))
    .sort(
      (a, b) =>
        b.review - a.review ||
        b.overdue - a.overdue ||
        a.companyName.localeCompare(b.companyName),
    );
  const active = [...priorities.keys()];
  const farmPonds = active.filter((p) => p.companyId === farmId);
  const blocks = consultantBlocks(farmPonds);
  const block =
    blocks.find((b) => b.key === blockKey) ??
    (blocks.length === 1 ? blocks[0] : undefined);
  const source = farm
    ? (block?.ponds ?? farmPonds)
    : tab === "Attention" || tab === "Watchlist"
      ? active
      : [];
  const compareNames = createNumericNameComparator();
  const visible = source
    .filter((p) => {
      const priority = priorities.get(p)!;
      return (
        `${p.companyName} ${p.blockName || ""} ${p.name}`
          .toLowerCase()
          .includes(searchTerm) &&
        (tab !== "Attention" || priority.issues || priority.overdue) &&
        (tab !== "Watchlist" ||
          model.workspace?.pins.includes(
            consultantPondKey(p.companyId, p.id),
          ))
      );
    })
    .sort((a, b) => {
      const left = priorities.get(a)!;
      const right = priorities.get(b)!;
      return (
        right.critical - left.critical ||
        right.issues - left.issues ||
        right.overdue - left.overdue ||
        compareNames(a.name, b.name)
      );
    });
  const selectBlock = (key?: string | null) => {
    setBlockKey(key);
    setSearch("");
    if (key === undefined || key !== block?.key) setRecap(null);
  };
  const navigate = (next: FarmTab, id = "") => {
    setTab(next);
    setFarmId(id);
    selectBlock();
    setLens("Water");
  };
  // Invalidate the answer on refreshed evidence, membership or permission changes.
  const scope =
    farm?.permissions.useOrson && block?.key
      ? JSON.stringify([
          language,
          farm.companyId,
          block.key,
          block.ponds[0].farmDate,
          block.ponds[0].targets,
          block.ponds.map((p) => [p.id, p.updatedAt]),
        ])
      : "";
  const currentRecap = scope && recap?.scope === scope ? recap : null;
  const openRecap = async () => {
    if (!scope || !farm || !block?.key) return;
    // Reopening unchanged results must not consume a second farm chat.
    if (currentRecap) {
      setRecap({ ...currentRecap, open: true });
      return;
    }
    if (model.busy) return;
    setRecap({ scope, text: "", open: true, actions: [] });
    const answer = await model.blockRecap(farm.companyId, block.key);
    setRecap((current) =>
      current?.scope === scope && answer
        ? { ...current, text: answer.answer, actions: answer.actions ?? [] }
        : null,
    );
  };
  return {
    tab,
    navigate,
    farm,
    farms,
    clients,
    ponds,
    blocks,
    block,
    visible,
    selectBlock,
    search,
    setSearch,
    lens,
    setLens,
    openRecap,
    recap: currentRecap?.open ? currentRecap.text : null,
    recapActions: currentRecap?.actions || [],
    recapLabel: currentRecap ? "View recap" : "Orson recap",
    recapDisabled: model.busy && !currentRecap,
    recapHint: !block
      ? "Select a block for an Orson recap."
      : !block.key
        ? "Recaps require a block."
        : !farm?.permissions.useOrson
          ? "The farm owner can enable Orson access."
          : currentRecap
            ? ""
            : "Uses one farm chat",
    closeRecap: () =>
      setRecap((current) => current && { ...current, open: false }),
  };
}
