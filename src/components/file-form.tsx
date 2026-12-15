import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  FLAGS,
  SCORE_KEYS,
  VERDICTS,
  blankScores,
  newId,
  type ClientFile,
  type ScoreKey,
  type Scores,
  type Verdict,
} from "@/lib/ledger";
import { cn } from "@/lib/utils";

const VERDICT_ORDER: Verdict[] = ["again", "caution", "avoid"];
const NOTE_LIMIT = 500;

function todayISO() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function FileForm({
  initial,
  submitLabel,
  onSave,
}: {
  initial?: ClientFile;
  submitLabel: string;
  onSave: (file: Omit<ClientFile, "sample" | "updatedAt"> & { sample?: boolean; updatedAt?: string }) => void;
}) {
  const [alias, setAlias] = useState(initial?.alias ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [seenOn, setSeenOn] = useState(initial?.seenOn ?? "");
  const [verdict, setVerdict] = useState<Verdict>(initial?.verdict ?? "caution");
  const [scores, setScores] = useState<Scores>(initial?.scores ?? blankScores());
  const [flags, setFlags] = useState<string[]>(initial?.flags ?? []);
  const [note, setNote] = useState(initial?.note ?? "");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initial && !seenOn) setSeenOn(todayISO());
  }, [initial, seenOn]);

  function setScore(key: ScoreKey, value: number) {
    setScores((current) => ({ ...current, [key]: value }));
  }

  function toggleFlag(flag: string) {
    setFlags((current) =>
      current.includes(flag) ? current.filter((item) => item !== flag) : [...current, flag],
    );
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const cleanAlias = alias.trim();
    const cleanPhone = phone.trim();
    const cleanCity = city.trim();
    const missingScore = SCORE_KEYS.some(([key]) => scores[key] < 1);
    if (cleanAlias.length < 2 || cleanCity.length < 2 || !seenOn || missingScore) {
      setError("Add an alias, a city, the date, and all five scores.");
      return;
    }
    setError(null);
    onSave({
      id: initial?.id ?? newId(),
      alias: cleanAlias.slice(0, 48),
      phone: cleanPhone.slice(0, 24),
      city: cleanCity.slice(0, 40),
      seenOn,
      verdict,
      scores,
      flags,
      note: note.trim().slice(0, NOTE_LIMIT),
      sample: initial?.sample ?? false,
      updatedAt: new Date().toISOString(),
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      {error ? (
        <p role="alert" className="rounded-sm border border-risk/40 bg-risk/10 px-3 py-3 text-sm text-risk">
          {error}
        </p>
      ) : null}

      <div>
        <Label htmlFor="alias">Alias</Label>
        <Input
          id="alias"
          name="alias"
          autoComplete="off"
          maxLength={48}
          placeholder="Name or handle they use"
          value={alias}
          onChange={(event) => setAlias(event.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="phone">Phone number (preferred)</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="off"
          maxLength={24}
          placeholder="e.g. 504-555-0199"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <p className="mt-1.5 text-xs text-muted">
          Other providers can look up this number and see shared reviews.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            name="city"
            autoComplete="off"
            maxLength={40}
            placeholder="City"
            value={city}
            onChange={(event) => setCity(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="seen">Date seen</Label>
          <Input
            id="seen"
            name="seen"
            type="date"
            value={seenOn}
            onChange={(event) => setSeenOn(event.target.value)}
          />
        </div>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-fg">Verdict</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {VERDICT_ORDER.map((key) => {
            const selected = verdict === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => setVerdict(key)}
                className={cn(
                  "h-14 rounded-sm border px-3 text-left transition-[background-color,border-color] duration-[var(--motion-fast)]",
                  selected ? "border-fg bg-fg text-bg" : "border-line bg-surface-2 text-fg hover:border-muted",
                )}
              >
                <span className="block text-sm font-medium">{VERDICTS[key].label}</span>
                <span className={cn("block text-sm", selected ? "text-bg/70" : "text-muted")}>
                  {VERDICTS[key].hint}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="text-sm font-medium text-fg">Scores</legend>
        {SCORE_KEYS.map(([key, label]) => (
          <div key={key}>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-sm text-muted">{label}</span>
              <span className="text-sm tabular-nums text-fg">{scores[key] || "—"}</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((value) => {
                const selected = scores[key] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${label} ${value} of 5`}
                    aria-pressed={selected}
                    onClick={() => setScore(key, value)}
                    className={cn(
                      "h-11 rounded-sm border text-sm tabular-nums transition-[background-color,border-color] duration-[var(--motion-fast)]",
                      selected
                        ? "border-fg bg-fg text-bg"
                        : "border-line bg-surface-2 text-fg hover:border-muted",
                    )}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-fg">Flags</legend>
        <div className="flex flex-wrap gap-2">
          {FLAGS.map((flag) => {
            const selected = flags.includes(flag);
            return (
              <button
                key={flag}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleFlag(flag)}
                className={cn(
                  "h-11 rounded-sm border px-3 text-sm transition-[background-color,border-color] duration-[var(--motion-fast)]",
                  selected ? "border-fg bg-fg text-bg" : "border-line bg-transparent text-muted hover:text-fg",
                )}
              >
                {flag}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <Label htmlFor="note">Note</Label>
        <Textarea
          id="note"
          name="note"
          maxLength={NOTE_LIMIT}
          placeholder="Behavior only. Payment, time, respect, safety. No explicit details."
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
        <p className="mt-2 text-sm tabular-nums text-faint">
          {note.length}/{NOTE_LIMIT}
        </p>
      </div>

      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
