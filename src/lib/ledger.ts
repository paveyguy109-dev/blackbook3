export const FLAGS = [
  "Paid in full",
  "Deposit kept",
  "Tried to renegotiate",
  "No-show",
  "Late",
  "On time",
  "Respectful",
  "Rude",
  "Boundary push",
  "Refused screening",
  "Aggressive tone",
  "Intoxicated",
  "Time waster",
  "Repeat client",
] as const;

export type Flag = (typeof FLAGS)[number];

export const SCORE_KEYS = [
  ["safety", "Safety"],
  ["payment", "Payment"],
  ["respect", "Respect"],
  ["punctual", "Punctuality"],
  ["boundaries", "Boundaries"],
] as const;

export type ScoreKey = (typeof SCORE_KEYS)[number][0];
export type Scores = Record<ScoreKey, number>;

export type Verdict = "again" | "caution" | "avoid";

export type ClientFile = {
  id: string;
  alias: string;
  phone?: string;
  city: string;
  seenOn: string;
  verdict: Verdict;
  scores: Scores;
  flags: string[];
  note: string;
  sample: boolean;
  updatedAt: string;
};

/** Digits-only normalized key for matching phone numbers across providers. */
export function normalizePhoneKey(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  // Keep last 10 digits for US-style numbers; otherwise keep all digits
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function formatPhoneDisplay(phone: string): string {
  const key = normalizePhoneKey(phone);
  if (key.length === 10) {
    return `(${key.slice(0, 3)}) ${key.slice(3, 6)}-${key.slice(6)}`;
  }
  return phone.trim();
}

export const VERDICTS: Record<Verdict, { label: string; hint: string }> = {
  again: { label: "See again", hint: "Worth another booking" },
  caution: { label: "Caution", hint: "Only with extra limits" },
  avoid: { label: "Do not see", hint: "Do not book again" },
};

const STORAGE_KEY = "blackbook.v1";

function file(
  partial: Omit<ClientFile, "sample" | "updatedAt"> & { updatedAt?: string },
): ClientFile {
  return {
    ...partial,
    sample: true,
    updatedAt: partial.updatedAt ?? `${partial.seenOn}T18:00:00.000Z`,
  };
}

export const SEED: ClientFile[] = [
  file({
    id: "sample-marcus",
    alias: "Marcus T.",
    city: "New Orleans",
    seenOn: "2026-11-28",
    verdict: "again",
    scores: { safety: 5, payment: 5, respect: 5, punctual: 5, boundaries: 5 },
    flags: ["Paid in full", "On time", "Respectful", "Repeat client"],
    note: "Arrived when he said he would, paid the agreed rate in full up front, and left when the time ended.",
  }),
  file({
    id: "sample-canal",
    alias: "Canal St. hotel",
    city: "New Orleans",
    seenOn: "2026-12-02",
    verdict: "avoid",
    scores: { safety: 1, payment: 2, respect: 1, punctual: 2, boundaries: 1 },
    flags: ["Tried to renegotiate", "Boundary push", "Intoxicated", "Aggressive tone"],
    note: "Changed the rate at the door and would not accept a boundary already agreed in messages. Raised his voice. I left.",
  }),
  file({
    id: "sample-andre",
    alias: "Andre P.",
    city: "Atlanta",
    seenOn: "2026-10-14",
    verdict: "caution",
    scores: { safety: 3, payment: 4, respect: 3, punctual: 4, boundaries: 2 },
    flags: ["Paid in full", "Refused screening"],
    note: "Polite and paid. Asked to skip screening. I held the line and he agreed, but I would not see him without the usual checks.",
  }),
  file({
    id: "sample-james",
    alias: "James, River North",
    city: "Chicago",
    seenOn: "2026-09-03",
    verdict: "again",
    scores: { safety: 5, payment: 5, respect: 4, punctual: 5, boundaries: 5 },
    flags: ["Paid in full", "On time", "Respectful", "Deposit kept"],
    note: "Deposit landed the day before. Quiet, on time, no pressure to extend.",
  }),
  file({
    id: "sample-rideshare",
    alias: "Rideshare, no name",
    city: "Miami",
    seenOn: "2026-08-19",
    verdict: "avoid",
    scores: { safety: 2, payment: 1, respect: 2, punctual: 1, boundaries: 3 },
    flags: ["No-show", "Time waster", "Tried to renegotiate"],
    note: "No-showed twice after confirming. The third time he arrived and tried to cut the rate in half.",
  }),
  file({
    id: "sample-chris",
    alias: "Chris L.",
    city: "Houston",
    seenOn: "2026-07-22",
    verdict: "caution",
    scores: { safety: 3, payment: 2, respect: 2, punctual: 3, boundaries: 3 },
    flags: ["Late", "Rude"],
    note: "Forty minutes late with no message, then short about the wait. Paid only after asking for a discount.",
  }),
  file({
    id: "sample-eli",
    alias: "Eli",
    city: "Portland",
    seenOn: "2026-11-02",
    verdict: "again",
    scores: { safety: 5, payment: 5, respect: 5, punctual: 4, boundaries: 5 },
    flags: ["Paid in full", "Respectful", "Repeat client"],
    note: "Regular. Confirms the time, pays in full, and does not push. Ten minutes late once, otherwise reliable.",
  }),
  file({
    id: "sample-blue",
    alias: "BlueCoat",
    city: "Dallas",
    seenOn: "2026-06-11",
    verdict: "avoid",
    scores: { safety: 1, payment: 1, respect: 2, punctual: 3, boundaries: 1 },
    flags: ["Refused screening", "Aggressive tone", "Boundary push"],
    note: "Would not give a screening name, then got sharp when asked. I did not meet him. Logged so I remember the handle.",
  }),
];

export function blankScores(): Scores {
  return { safety: 0, payment: 0, respect: 0, punctual: 0, boundaries: 0 };
}

export function isClientFile(value: unknown): value is ClientFile {
  if (!value || typeof value !== "object") return false;
  const row = value as ClientFile;
  return (
    typeof row.id === "string" &&
    typeof row.alias === "string" &&
    typeof row.city === "string" &&
    typeof row.seenOn === "string" &&
    (row.verdict === "again" || row.verdict === "caution" || row.verdict === "avoid") &&
    !!row.scores &&
    typeof row.scores.safety === "number" &&
    typeof row.scores.payment === "number" &&
    typeof row.scores.respect === "number" &&
    typeof row.scores.punctual === "number" &&
    typeof row.scores.boundaries === "number" &&
    Array.isArray(row.flags) &&
    typeof row.note === "string"
  );
}

export function readStoredLedger(): ClientFile[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED));
      return SEED;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED;
    return parsed.filter(isClientFile).map((row) => ({
      ...row,
      sample: Boolean(row.sample),
      updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : row.seenOn,
    }));
  } catch {
    return SEED;
  }
}

export function writeStoredLedger(files: ClientFile[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
}

export function averageScore(scores: Scores): number {
  const values = SCORE_KEYS.map(([key]) => scores[key]);
  const total = values.reduce((sum, value) => sum + value, 0);
  return Math.round((total / values.length) * 10) / 10;
}

export function formatSeen(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `f-${Date.now()}`;
}
