import { useState } from "react";
import {
  type ConsultantAction,
  attentionOrder,
  consultantBlocks,
  consultantIssues,
  consultantOverdue,
  consultantPondKey,
  reviewCount,
} from "./consultants";
import type { useConsultants } from "./useConsultants";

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
  const [farmType, setFarmType] = useState("");
  const [filter, setFilter] = useState("All");
  const [lens, setLens] = useState<"Water" | "Growth" | "Feeding">("Water");
  const [recap, setRecap] = useState<{
    scope: string;
    text: string;
    actions: ConsultantAction[];
    open: boolean;
  } | null>(null);
  const clients = model.workspace?.clients || [];
  const farm = clients.find((c) => c.companyId === farmId);
  const ponds = clients.flatMap((c) =>
    c.ponds.map((p) => ({ ...p, companyName: c.companyName })),
  );
  const active = ponds.filter((p) => p.active);
  const farmPonds = active.filter((p) => p.companyId === farmId);
  const blocks = consultantBlocks(farmPonds);
  const block =
    blocks.find((b) => b.key === blockKey) ??
    (blocks.length === 1 ? blocks[0] : undefined);
  const searchTerm = search.trim().toLowerCase();
  const types = [
    ...new Set(clients.map((c) => c.farmType).filter((t): t is string => !!t)),
  ].sort();
  const farms = clients
    .map((c) => {
      const list = c.ponds.filter((p) => p.active);
      return {
        ...c,
        active: list.length,
        review: reviewCount(list),
        overdue: list.filter(consultantOverdue).length,
        blocks: consultantBlocks(list).filter((b) => b.key).length,
      };
    })
    .filter(
      (c) =>
        (!farmType || farmType === c.farmType) &&
        [c.companyName, c.farmType].some((t) =>
          t?.toLowerCase().includes(searchTerm),
        ),
    )
    .sort(
      (a, b) =>
        b.review - a.review ||
        b.overdue - a.overdue ||
        a.companyName.localeCompare(b.companyName),
    );
  const source = farm
    ? (block?.ponds ?? farmPonds)
    : tab === "Attention" || tab === "Watchlist"
      ? active
      : [];
  const visible = source
    .filter(
      (p) =>
        `${p.companyName} ${p.blockName || ""} ${p.name}`
          .toLowerCase()
          .includes(searchTerm) &&
        (tab !== "Attention" ||
          consultantIssues(p).length ||
          consultantOverdue(p)) &&
        (tab !== "Watchlist" ||
          model.workspace?.pins.includes(
            consultantPondKey(p.companyId, p.id),
          )) &&
        (filter === "All" ||
          (filter === "Review"
            ? consultantIssues(p).length
            : consultantOverdue(p))),
    )
    .sort(attentionOrder);
  const selectBlock = (key?: string | null) => {
    setBlockKey(key);
    setSearch("");
    setFilter("All");
    if (key === undefined || key !== block?.key) setRecap(null);
  };
  const navigate = (next: FarmTab, id = "") => {
    setTab(next);
    setFarmId(id);
    selectBlock();
    setLens("Water");
    setFarmType("");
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
    types,
    farmType,
    setFarmType,
    search,
    setSearch,
    filter,
    setFilter,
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
