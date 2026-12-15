import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import {
  deleteVisit,
  getClientVisits,
  listClientSummaries,
  seedDemoVisits,
  upsertVisit,
  type ClientSummary,
  type VisitRow,
} from "@/lib/server/visits";
import type { Scores, Verdict } from "@/lib/ledger";

type LedgerApi = {
  summaries: ClientSummary[];
  hydrated: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  loadVisits: (aliasKey: string) => Promise<VisitRow[]>;
  saveVisit: (input: {
    id?: string;
    alias: string;
    phone?: string;
    city: string;
    seenOn: string;
    verdict: Verdict;
    scores: Scores;
    flags: string[];
    note: string;
  }) => Promise<VisitRow>;
  removeVisit: (id: string) => Promise<void>;
  seedIfEmpty: () => Promise<void>;
};

const LedgerContext = createContext<LedgerApi | null>(null);

export function LedgerProvider({ children }: { children: ReactNode }) {
  const { user, isPending } = useCurrentUserState();
  const [summaries, setSummaries] = useState<ClientSummary[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setSummaries([]);
      setHydrated(true);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await listClientSummaries({ data: { sort: "recent" } });
      setSummaries(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load";
      if (msg === "Unauthorized") setError("Sign in to view the shared ledger.");
      else setError(msg);
      setSummaries([]);
    } finally {
      setLoading(false);
      setHydrated(true);
    }
  }, [user]);

  useEffect(() => {
    if (isPending) return;
    void refresh();
  }, [isPending, refresh]);

  async function loadVisits(aliasKey: string) {
    return getClientVisits({ data: { aliasKey } });
  }

  async function saveVisit(input: {
    id?: string;
    alias: string;
    phone?: string;
    city: string;
    seenOn: string;
    verdict: Verdict;
    scores: Scores;
    flags: string[];
    note: string;
  }) {
    const row = await upsertVisit({ data: input });
    await refresh();
    return row;
  }

  async function removeVisit(id: string) {
    await deleteVisit({ data: { id } });
    await refresh();
  }

  async function seedIfEmpty() {
    await seedDemoVisits();
    await refresh();
  }

  return (
    <LedgerContext.Provider
      value={{
        summaries,
        hydrated,
        loading,
        error,
        refresh,
        loadVisits,
        saveVisit,
        removeVisit,
        seedIfEmpty,
      }}
    >
      {children}
    </LedgerContext.Provider>
  );
}

export function useLedger() {
  const value = useContext(LedgerContext);
  if (!value) throw new Error("useLedger must be used inside LedgerProvider");
  return value;
}
