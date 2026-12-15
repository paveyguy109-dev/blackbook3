import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Frame, TopBar } from "@/components/chrome";
import { FileForm } from "@/components/file-form";
import { useLedger } from "@/components/ledger-context";
import { SignedIn, SignedOut, SignInGate } from "@/lib/auth/gates";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/log")({
  head: () => ({ meta: [{ title: "Log a visit · Blackbook" }] }),
  validateSearch: (search: Record<string, unknown>) => ({
    alias: typeof search.alias === "string" ? search.alias : "",
  }),
  component: LogPage,
});

function LogPage() {
  const { saveVisit } = useLedger();
  const navigate = useNavigate();
  const { alias } = Route.useSearch();

  return (
    <Frame>
      <TopBar />
      <SignedOut>
        <SignInGate>
          <p className="text-sm text-muted">Sign in to log a visit to the shared ledger.</p>
          <Button asChild className="mt-4">
            <Link to="/login">Sign in</Link>
          </Button>
        </SignInGate>
      </SignedOut>
      <SignedIn>
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted no-underline hover:text-fg">
          <ArrowLeft className="size-4" />
          Back to the book
        </Link>
        <h1 className="mb-2 font-display text-4xl italic text-fg">Log a visit</h1>
        <p className="mb-8 max-w-prose text-sm leading-normal text-muted">
          Use the handle and phone number they gave you. Your report rolls into the shared rating
          other logged-in providers see for that same number or handle.
        </p>
        <FileForm
          initial={
            alias
              ? ({
                  id: "new",
                  alias,
                  city: "",
                  seenOn: new Date().toISOString().slice(0, 10),
                  verdict: "caution",
                  scores: { safety: 0, payment: 0, respect: 0, punctual: 0, boundaries: 0 },
                  flags: [],
                  note: "",
                  sample: false,
                  updatedAt: "",
                } as const)
              : undefined
          }
          submitLabel="Publish visit"
          onSave={async (file) => {
            const row = await saveVisit({
              alias: file.alias,
              phone: file.phone,
              city: file.city,
              seenOn: file.seenOn,
              verdict: file.verdict,
              scores: file.scores,
              flags: file.flags,
              note: file.note,
            });
            void navigate({ to: "/client/$key", params: { key: encodeURIComponent(row.aliasKey) } });
          }}
        />
      </SignedIn>
    </Frame>
  );
}
