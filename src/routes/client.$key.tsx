import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Footnote, Frame, TopBar, VerdictPill } from "@/components/chrome";
import { useLedger } from "@/components/ledger-context";
import { Button } from "@/components/ui/button";
import { SCORE_KEYS, formatSeen } from "@/lib/ledger";
import type { VisitRow } from "@/lib/server/visits";
import { SignedIn, SignedOut, SignInGate } from "@/lib/auth/gates";

export const Route = createFileRoute("/client/$key")({
  head: () => ({ meta: [{ title: "Client history · Blackbook" }] }),
  component: ClientHistoryPage,
});

function ClientHistoryPage() {
  const { key } = Route.useParams();
  const aliasKey = decodeURIComponent(key);

  return (
    <Frame>
      <TopBar />
      <SignedOut>
        <SignInGate>
          <p className="text-sm text-muted">Sign in to read shared visit history.</p>
          <Button asChild className="mt-4">
            <Link to="/login">Sign in</Link>
          </Button>
        </SignInGate>
      </SignedOut>
      <SignedIn>
        <ClientHistory aliasKey={aliasKey} />
      </SignedIn>
      <Footnote />
    </Frame>
  );
}

function ClientHistory({ aliasKey }: { aliasKey: string }) {
  const { loadVisits, summaries, removeVisit } = useLedger();
  const [visits, setVisits] = useState<VisitRow[]>([]);
  const [loading, setLoading] = useState(true);

  const summary = summaries.find((s) => s.aliasKey === aliasKey);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadVisits(aliasKey)
      .then((rows) => {
        if (!cancelled) setVisits(rows);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [aliasKey, loadVisits]);

  return (
    <>
      <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted no-underline hover:text-fg">
        <ArrowLeft className="size-4" />
        Back to the book
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl italic leading-tight text-fg">
            {summary?.alias ?? visits[0]?.alias ?? aliasKey}
          </h1>
          {(summary?.phone || visits[0]?.phone) ? (
            <p className="mt-1 text-sm text-fg/80">
              {summary?.phone || visits[0]?.phone}
            </p>
          ) : null}
          {summary ? (
            <p className="mt-2 text-sm text-muted">
              {summary.visitCount} shared visit{summary.visitCount === 1 ? "" : "s"} · overall{" "}
              {summary.avgOverall}/5
            </p>
          ) : null}
        </div>
        {summary ? <VerdictPill verdict={summary.overallVerdict} /> : null}
      </div>

      {summary ? (
        <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-5">
          {SCORE_KEYS.map(([key, label]) => {
            const map = {
              safety: summary.avgSafety,
              payment: summary.avgPayment,
              respect: summary.avgRespect,
              punctual: summary.avgPunctual,
              boundaries: summary.avgBoundaries,
            } as const;
            return (
              <div key={key} className="bg-surface-1 px-3 py-3">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 text-lg font-medium text-fg">{map[key]}/5</dd>
              </div>
            );
          })}
        </dl>
      ) : null}

      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-fg">Visit history</h2>
        <Button asChild variant="ghost">
          <Link to="/log" search={{ alias: summary?.alias ?? visits[0]?.alias ?? "" }}>
            Log another visit
          </Link>
        </Button>
      </div>

      {loading ? <p className="text-sm text-muted">Loading visits…</p> : null}

      <ul className="space-y-3">
        {visits.map((v) => (
          <li key={v.id} className="rounded-xl border border-line bg-surface-2 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm text-muted">
                  {formatSeen(v.seenOn)} · {v.city || "—"} · logged by {v.reporterName}
                  {v.mine ? " (you)" : ""}
                </p>
                <p className="mt-1 text-sm text-fg">
                  Safety {v.scores.safety} · Payment {v.scores.payment} · Respect {v.scores.respect} ·
                  Punctual {v.scores.punctual} · Boundaries {v.scores.boundaries}
                </p>
              </div>
              <VerdictPill verdict={v.verdict} />
            </div>
            {v.flags.length ? (
              <p className="mt-2 text-sm text-muted">{v.flags.join(" · ")}</p>
            ) : null}
            {v.note ? <p className="mt-2 text-sm leading-normal text-fg">{v.note}</p> : null}
            {v.mine ? (
              <Button
                type="button"
                variant="ghost"
                className="mt-2 text-risk"
                onClick={() => void removeVisit(v.id).then(() => setVisits((cur) => cur.filter((x) => x.id !== v.id)))}
              >
                Remove my report
              </Button>
            ) : null}
          </li>
        ))}
      </ul>

      {!loading && visits.length === 0 ? (
        <p className="text-sm text-muted">No visits logged for this handle yet.</p>
      ) : null}
    </>
  );
}
