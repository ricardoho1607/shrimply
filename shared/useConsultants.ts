import { useCallback, useEffect, useRef, useState } from "react";
import type { ConsultantLabPage } from "./consultantLabs";
import type {
  ConsultantSamplingReport,
  ConsultantWorkspace,
  ConsultantAction,
  ConsultantDetail,
  ConsultantManagement,
  ConsultantNote,
} from "./consultants";

const INITIAL_READINGS = 5;
const ADDITIONAL_READINGS = 10;

export type ConsultantCall = <T>(
  action: string,
  data?: Record<string, unknown>,
) => Promise<T>;
export function useConsultants(
  uid: string | undefined,
  call: ConsultantCall,
  isActive: () => boolean,
  language?: string,
) {
  const [workspace, setWorkspace] = useState<{
    uid: string;
    value: ConsultantWorkspace;
  } | null>(null);
  const [detail, setDetail] = useState<{
    uid: string;
    companyId: string;
    value: ConsultantDetail;
  } | null>(null);
  const [management, setManagement] = useState<{
    uid: string;
    value: ConsultantManagement;
  } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [historyLimit, setHistoryLimit] = useState(INITIAL_READINGS);
  const [detailLoading, setDetailLoading] = useState(false);
  const [labLoading, setLabLoading] = useState(false);
  const [labHistory, setLabs] = useState<
    (ConsultantLabPage & { scope: string }) | null
  >(null);
  const pond = detail?.uid === uid ? detail?.value.pond : null;
  const labScope = pond
    ? JSON.stringify([
        uid,
        pond.companyId,
        pond.id,
        pond.cycleId,
        pond.docStart,
      ])
    : null;
  const labs = labHistory && labHistory.scope === labScope ? labHistory : null;
  const [answer, setAnswer] = useState("");
  const session = useRef(uid);

  const [paged, setPaged] = useState(false);
  const cursor = useRef<string | undefined>(undefined);
  const selection = useRef<{ companyId: string; pondId: string } | null>(null);
  const managerCompany = useRef<string | null>(null);
  const generation = useRef(0);
  const locked = useRef(false);
  const alive = useRef(true);
  const valid = useCallback(
    (captured: string | undefined) =>
      alive.current && !!captured && session.current === captured,
    [],
  );
  const message = (e: unknown) =>
    e instanceof Error
      ? e.message.replace(/^Firebase: /, "")
      : "Could not load the consultant workspace. Please retry.";
  const refresh = useCallback(
    async (nextCursor?: string, navigate = false) => {
      if (!uid) return;
      const run = ++generation.current;
      if (navigate) {
        cursor.current = nextCursor;
        setPaged(!!nextCursor);
        selection.current = null;
        setDetail(null);
        setAnswer("");
      }
      setLoading(true);
      try {
        const value = await call<ConsultantWorkspace>("list", {
          ...(cursor.current ? { cursor: cursor.current } : {}),
        });
        if (!valid(uid) || run !== generation.current) return;
        setWorkspace({ uid, value });
        setError("");
        const selected = selection.current;
        if (selected) {
          const client = value.clients.find(
            (c) => c.companyId === selected.companyId,
          );
          if (
            !client ||
            client.error ||
            !client.ponds.some((p) => p.id === selected.pondId)
          ) {
            selection.current = null;
            setDetail(null);
            setAnswer("");
          } else {
            try {
              const fresh = await call<ConsultantDetail>("detail", selected);
              if (
                valid(uid) &&
                run === generation.current &&
                selection.current === selected
              )
                setDetail({ uid, companyId: selected.companyId, value: fresh });
            } catch (e) {
              if (valid(uid)) {
                setDetail(null);
                setAnswer("");
                setError(message(e));
              }
            }
          }
        }
        if (managerCompany.current) {
          try {
            const managed = await call<ConsultantManagement>("manage", {
              companyId: managerCompany.current,
            });
            if (valid(uid) && run === generation.current)
              setManagement({ uid, value: managed });
          } catch (e) {
            if (valid(uid)) {
              setManagement(null);
              setError(message(e));
            }
          }
        }
      } catch (e) {
        if (valid(uid) && run === generation.current) {
          setWorkspace(null);
          setDetail(null);
          setManagement(null);
          setAnswer("");
          setError(message(e));
        }
      } finally {
        if (valid(uid) && run === generation.current) setLoading(false);
      }
    },
    [call, uid, valid],
  );
  useEffect(() => {
    alive.current = true;
    session.current = uid;
    cursor.current = undefined;
    selection.current = null;
    managerCompany.current = null;
    // A UID-keyed screen starts empty. Defer subscription initialization so
    // rendering stays pure; response guards discard the previous session.
    const run = generation.current;
    void Promise.resolve().then(() => {
      if (!alive.current || run !== generation.current) return;
      setWorkspace(null);
      setDetail(null);
      setManagement(null);
      setAnswer("");
      void refresh();
    });
    const timer = setInterval(() => {
      if (isActive() && !locked.current) void refresh();
    }, 60000);
    return () => {
      alive.current = false;
      // Invalidate every in-flight request, including Strict Mode effect replays.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      generation.current++;
      clearInterval(timer);
    };
  }, [uid, refresh, isActive]);
  const perform = async <T>(operation: () => Promise<T>): Promise<T | null> => {
    if (!uid || locked.current) return null;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await operation();
      return valid(uid) ? result : null;
    } catch (e) {
      if (valid(uid)) {
        setError(message(e));
        if (
          String((e as { code?: string }).code).includes("permission-denied")
        ) {
          setDetail(null);
          setManagement(null);
          setAnswer("");
          void refresh();
        }
      }
      return null;
    } finally {
      locked.current = false;
      if (valid(uid)) setBusy(false);
    }
  };
  const openPond = async (companyId: string, pondId: string) => {
    const selected = { companyId, pondId };
    selection.current = selected;
    setLabs(null);
    setDetail(null);
    setAnswer("");
    setHistoryLimit(INITIAL_READINGS);
    setDetailLoading(true);
    await perform(async () => {
      const value = await call<ConsultantDetail>("detail", selected);
      if (valid(uid) && selection.current === selected)
        setDetail({ uid: uid!, companyId, value });
    });
    if (valid(uid)) setDetailLoading(false);
  };
  const openManagement = async (companyId: string) => {
    managerCompany.current = companyId;
    setManagement(null);
    await perform(async () => {
      const value = await call<ConsultantManagement>("manage", { companyId });
      if (valid(uid)) setManagement({ uid: uid!, value });
    });
  };
  const mutate = (action: string, data: Record<string, unknown>) =>
    perform(async () => {
      await call(action, data);
      await refresh();
      return true;
    });
  const ask = (question: string) =>
    perform(async () => {
      const selected = selection.current;
      if (!selected) return;
      setAnswer("");
      const value = await call<{ answer: string }>("insights", {
        ...selected,
        question,
        ...(language && { language }),
      });
      if (valid(uid) && selection.current === selected) setAnswer(value.answer);
    });
  const loadLabs = () =>
    perform(async () => {
      const selected = selection.current;
      if (!selected || !labScope || (labs && !labs.nextCursor)) return;
      setLabLoading(true);
      try {
        const page = await call<ConsultantLabPage>("labResults", {
          ...selected,
          ...(labs?.nextCursor ? { cursor: labs.nextCursor } : {}),
        });
        if (valid(uid) && selection.current === selected) {
          setLabs({
            ...page,
            scope: labScope,
            samples: [...(labs?.samples ?? []), ...page.samples],
          });
        }
      } finally {
        if (valid(uid)) setLabLoading(false);
      }
    });
  const currentDetail = detail && detail.uid === uid ? detail.value : null;
  const visibleHistory = currentDetail?.history.slice(0, historyLimit) ?? [];
  const hasMoreHistory =
    !!currentDetail &&
    (visibleHistory.length < currentDetail.history.length ||
      currentDetail.nextOffset !== null);
  const moreHistory = async () => {
    const selected = selection.current;
    if (!selected || !currentDetail || !hasMoreHistory) return;
    const limit = visibleHistory.length + ADDITIONAL_READINGS;
    const offset = currentDetail.nextOffset;
    // A ten-reading step can straddle the server's 90-record pages.
    if (limit <= currentDetail.history.length || offset === null) {
      setHistoryLimit(limit);
      return;
    }
    await perform(async () => {
      const page = await call<ConsultantDetail>("detail", {
        ...selected,
        offset,
      });
      if (!valid(uid) || selection.current !== selected) return;
      setDetail({
        uid: uid!,
        companyId: selected.companyId,
        value: {
          ...page,
          history: [...currentDetail.history, ...page.history],
        },
      });
      setHistoryLimit(limit);
    });
  };
  const exportSampling = (
    companyId: string,
    pondIds: string[],
    from: string,
    to: string,
    save: (ponds: ConsultantSamplingReport["ponds"]) => Promise<void>,
  ) =>
    perform(async () => {
      const ponds: ConsultantSamplingReport["ponds"] = [];
      const batchSize = 20;
      for (let i = 0; i < pondIds.length; i += batchSize) {
        if (!valid(uid)) return false;
        const page = await call<Pick<ConsultantSamplingReport, "ponds">>(
          "samplingReport",
          {
            companyId,
            pondIds: pondIds.slice(i, i + batchSize),
            from,
            to,
          },
        );
        ponds.push(...page.ponds);
      }
      if (pondIds.length > batchSize) {
        await call("samplingReport", {
          companyId,
          pondIds,
          from,
          to,
          checkOnly: true,
        });
      }
      if (!valid(uid)) return false;
      await save(ponds);
      return true;
    });
  return {
    blockRecap: (companyId: string, blockKey: string) =>
      perform(() =>
        call<{ answer: string; actions: ConsultantAction[] }>("insights", {
          companyId,
          blockKey,
          ...(language && { language }),
        }),
      ),
    paged,
    workspace: workspace && workspace.uid === uid ? workspace.value : null,
    detail: currentDetail,
    visibleHistory,
    hasMoreHistory,
    management: management && management.uid === uid ? management.value : null,
    error,
    busy,
    loading,
    detailLoading,
    answer,
    refresh,
    openPond,
    openManagement,
    mutate,
    ask,
    labs,
    labLoading,
    loadLabs,
    closeLabs: () => setLabs(null),
    moreHistory,
    clearError: () => setError(""),
    exportSampling,
    call,
    closeDetail: () => {
      selection.current = null;
      setLabs(null);
      setDetail(null);
      setAnswer("");
    },
    saveNote: (note: Partial<ConsultantNote> & { companyId: string }) =>
      mutate("note", { ...note, ...(note.id ? { noteId: note.id } : {}) }),
    closeManagement: () => {
      managerCompany.current = null;
      setManagement(null);
    },
  };
}
