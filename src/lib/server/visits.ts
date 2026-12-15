import { createServerFn } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { authMiddleware } from "@/lib/auth/middleware";
import type { Scores, Verdict } from "@/lib/ledger";

export type VisitRow = {
  id: string;
  reporterId: string;
  reporterName: string;
  alias: string;
  aliasKey: string;
  phone: string;
  phoneKey: string;
  city: string;
  seenOn: string;
  verdict: Verdict;
  scores: Scores;
  flags: string[];
  note: string;
  createdAt: string;
  updatedAt: string;
  mine: boolean;
};

export type ClientSummary = {
  alias: string;
  aliasKey: string;
  phone: string;
  phoneKey: string;
  visitCount: number;
  cities: string[];
  lastSeen: string;
  avgSafety: number;
  avgPayment: number;
  avgRespect: number;
  avgPunctual: number;
  avgBoundaries: number;
  avgOverall: number;
  avoidCount: number;
  cautionCount: number;
  againCount: number;
  overallVerdict: Verdict;
};

function normalizeAliasKey(alias: string): string {
  return alias.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizePhoneKey(phone: string): string {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

function mapRow(
  row: {
    id: string;
    reporter_id: string;
    reporter_name: string;
    alias: string;
    alias_key: string;
    phone?: string;
    phone_key?: string;
    city: string;
    seen_on: string;
    verdict: string;
    safety: number;
    payment: number;
    respect: number;
    punctual: number;
    boundaries: number;
    flags: string[] | null;
    note: string;
    created_at: string | Date;
    updated_at: string | Date;
  },
  userId: string,
): VisitRow {
  return {
    id: row.id,
    reporterId: row.reporter_id,
    reporterName: row.reporter_name || "Provider",
    alias: row.alias,
    aliasKey: row.alias_key,
    phone: row.phone ?? "",
    phoneKey: row.phone_key ?? "",
    city: row.city,
    seenOn: typeof row.seen_on === "string" ? row.seen_on : String(row.seen_on),
    verdict: row.verdict as Verdict,
    scores: {
      safety: Number(row.safety),
      payment: Number(row.payment),
      respect: Number(row.respect),
      punctual: Number(row.punctual),
      boundaries: Number(row.boundaries),
    },
    flags: Array.isArray(row.flags) ? row.flags : [],
    note: row.note ?? "",
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    mine: row.reporter_id === userId,
  };
}

function overallFromCounts(avoid: number, caution: number, again: number, avg: number): Verdict {
  if (avoid >= again && avoid > 0) return "avoid";
  if (avg < 2.5 || avoid > again) return "avoid";
  if (avg < 3.5 || caution > again) return "caution";
  return "again";
}

export const listClientSummaries = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: { query?: string; filter?: "all" | "again" | "caution" | "avoid"; sort?: "recent" | "risk" | "name" } = {}) => input)
  .handler(async ({ data, context }) => {
    const sql = await getSql();
    const needle = (data.query ?? "").trim().toLowerCase();
    const rows = await sql<{
      alias: string;
      alias_key: string;
      phone: string | null;
      phone_key: string | null;
      visit_count: number;
      cities: string[];
      last_seen: string;
      avg_safety: number;
      avg_payment: number;
      avg_respect: number;
      avg_punctual: number;
      avg_boundaries: number;
      avoid_count: number;
      caution_count: number;
      again_count: number;
    }>`
      select
        min(alias) as alias,
        alias_key,
        max(phone) filter (where phone <> '') as phone,
        max(phone_key) filter (where phone_key <> '') as phone_key,
        count(*)::int as visit_count,
        array_agg(distinct city) filter (where city <> '') as cities,
        max(seen_on)::text as last_seen,
        avg(safety)::float as avg_safety,
        avg(payment)::float as avg_payment,
        avg(respect)::float as avg_respect,
        avg(punctual)::float as avg_punctual,
        avg(boundaries)::float as avg_boundaries,
        count(*) filter (where verdict = 'avoid')::int as avoid_count,
        count(*) filter (where verdict = 'caution')::int as caution_count,
        count(*) filter (where verdict = 'again')::int as again_count
      from visits
      group by alias_key
      order by max(seen_on) desc
    `;

    void context.userId; // authenticated; list is shared

    let list: ClientSummary[] = rows.map((r) => {
      const avgOverall =
        Math.round(
          ((Number(r.avg_safety) +
            Number(r.avg_payment) +
            Number(r.avg_respect) +
            Number(r.avg_punctual) +
            Number(r.avg_boundaries)) /
            5) *
            10,
        ) / 10;
      return {
        alias: r.alias,
        aliasKey: r.alias_key,
        phone: r.phone ?? "",
        phoneKey: r.phone_key ?? "",
        visitCount: Number(r.visit_count),
        cities: (r.cities ?? []).filter(Boolean),
        lastSeen: r.last_seen,
        avgSafety: Math.round(Number(r.avg_safety) * 10) / 10,
        avgPayment: Math.round(Number(r.avg_payment) * 10) / 10,
        avgRespect: Math.round(Number(r.avg_respect) * 10) / 10,
        avgPunctual: Math.round(Number(r.avg_punctual) * 10) / 10,
        avgBoundaries: Math.round(Number(r.avg_boundaries) * 10) / 10,
        avgOverall,
        avoidCount: Number(r.avoid_count),
        cautionCount: Number(r.caution_count),
        againCount: Number(r.again_count),
        overallVerdict: overallFromCounts(
          Number(r.avoid_count),
          Number(r.caution_count),
          Number(r.again_count),
          avgOverall,
        ),
      };
    });

    if (needle) {
      const phoneNeedle = needle.replace(/\D/g, "");
      list = list.filter(
        (c) =>
          c.alias.toLowerCase().includes(needle) ||
          c.aliasKey.includes(needle) ||
          (phoneNeedle && c.phoneKey.includes(phoneNeedle)) ||
          c.phone.toLowerCase().includes(needle) ||
          c.cities.some((city) => city.toLowerCase().includes(needle)),
      );
    }
    if (data.filter && data.filter !== "all") {
      list = list.filter((c) => c.overallVerdict === data.filter);
    }
    if (data.sort === "name") {
      list.sort((a, b) => a.alias.localeCompare(b.alias));
    } else if (data.sort === "risk") {
      const rank = { avoid: 0, caution: 1, again: 2 };
      list.sort(
        (a, b) =>
          rank[a.overallVerdict] - rank[b.overallVerdict] || a.avgOverall - b.avgOverall,
      );
    } else {
      list.sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
    }
    return list;
  });

export const getClientVisits = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: { aliasKey: string }) => {
    if (!input?.aliasKey?.trim()) throw new Error("aliasKey required");
    return { aliasKey: input.aliasKey.trim() };
  })
  .handler(async ({ data, context }) => {
    const sql = await getSql();
    const rows = await sql`
      select * from visits
      where alias_key = ${data.aliasKey}
      order by seen_on desc, updated_at desc
    `;
    return rows.map((row) => mapRow(row as Parameters<typeof mapRow>[0], context.userId));
  });

type VisitInput = {
  id?: string;
  alias: string;
  phone?: string;
  city: string;
  seenOn: string;
  verdict: Verdict;
  scores: Scores;
  flags: string[];
  note: string;
};

export const upsertVisit = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: VisitInput) => {
    if (!input?.alias || input.alias.trim().length < 2) throw new Error("alias required");
    if (!input.city?.trim()) throw new Error("city required");
    if (!input.seenOn) throw new Error("seenOn required");
    for (const k of ["safety", "payment", "respect", "punctual", "boundaries"] as const) {
      const v = input.scores?.[k];
      if (typeof v !== "number" || v < 1 || v > 5) throw new Error("scores required");
    }
    if (!["again", "caution", "avoid"].includes(input.verdict)) throw new Error("verdict");
    const phone = (input.phone ?? "").trim().slice(0, 24);
    const phoneKey = normalizePhoneKey(phone);
    return {
      ...input,
      alias: input.alias.trim().slice(0, 48),
      phone,
      phoneKey,
      city: input.city.trim().slice(0, 40),
      flags: (input.flags ?? []).slice(0, 20),
      note: (input.note ?? "").trim().slice(0, 600),
    };
  })
  .handler(async ({ data, context }) => {
    const sql = await getSql();
    const id = data.id ?? crypto.randomUUID();
    const aliasKey = normalizeAliasKey(data.alias);
    const phone = data.phone ?? "";
    const phoneKey = data.phoneKey ?? normalizePhoneKey(phone);
    const reporterName = "Provider";

    await sql`
      insert into visits (
        id, reporter_id, reporter_name, alias, alias_key, phone, phone_key, city, seen_on, verdict,
        safety, payment, respect, punctual, boundaries, flags, note, updated_at
      ) values (
        ${id},
        ${context.userId},
        ${reporterName},
        ${data.alias.trim()},
        ${aliasKey},
        ${phone},
        ${phoneKey},
        ${data.city.trim()},
        ${data.seenOn},
        ${data.verdict},
        ${data.scores.safety},
        ${data.scores.payment},
        ${data.scores.respect},
        ${data.scores.punctual},
        ${data.scores.boundaries},
        ${data.flags},
        ${data.note.trim()},
        now()
      )
      on conflict (id) do update set
        alias = excluded.alias,
        alias_key = excluded.alias_key,
        phone = excluded.phone,
        phone_key = excluded.phone_key,
        city = excluded.city,
        seen_on = excluded.seen_on,
        verdict = excluded.verdict,
        safety = excluded.safety,
        payment = excluded.payment,
        respect = excluded.respect,
        punctual = excluded.punctual,
        boundaries = excluded.boundaries,
        flags = excluded.flags,
        note = excluded.note,
        updated_at = now()
      where visits.reporter_id = ${context.userId}
    `;

    const rows = await sql`select * from visits where id = ${id}`;
    return mapRow(rows[0] as Parameters<typeof mapRow>[0], context.userId);
  });

export const deleteVisit = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: string }) => {
    if (!input?.id) throw new Error("id required");
    return input;
  })
  .handler(async ({ data, context }) => {
    const sql = await getSql();
    await sql`
      delete from visits
      where id = ${data.id} and reporter_id = ${context.userId}
    `;
    return { ok: true };
  });

export const seedDemoVisits = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    const existing = await sql`select count(*)::int as c from visits`;
    if (Number(existing[0]?.c) > 0) return { seeded: false };

    const samples = [
      {
        id: "seed-marcus-1",
        alias: "Marcus T.",
        city: "New Orleans",
        seen_on: "2026-11-28",
        verdict: "again",
        scores: [5, 5, 5, 5, 5],
        flags: ["Paid in full", "On time", "Respectful", "Repeat client"],
        note: "Arrived when he said he would, paid the agreed rate in full up front, and left when the time ended.",
        name: "Provider A",
      },
      {
        id: "seed-canal-1",
        alias: "Canal St. hotel",
        city: "New Orleans",
        seen_on: "2026-12-02",
        verdict: "avoid",
        scores: [1, 2, 1, 2, 1],
        flags: ["Refused screening", "Aggressive tone", "Boundary push"],
        note: "Would not give a screening name, then got sharp when asked. I did not meet him.",
        name: "Provider B",
      },
      {
        id: "seed-marcus-2",
        alias: "Marcus T.",
        city: "Baton Rouge",
        seen_on: "2026-12-05",
        verdict: "again",
        scores: [5, 5, 4, 5, 5],
        flags: ["Paid in full", "Respectful"],
        note: "Second report — same handle, different city. Solid.",
        name: "Provider C",
      },
    ];

    for (const s of samples) {
      await sql`
        insert into visits (
          id, reporter_id, reporter_name, alias, alias_key, city, seen_on, verdict,
          safety, payment, respect, punctual, boundaries, flags, note
        ) values (
          ${s.id},
          ${context.userId},
          ${s.name},
          ${s.alias},
          ${normalizeAliasKey(s.alias)},
          ${s.city},
          ${s.seen_on},
          ${s.verdict},
          ${s.scores[0]},
          ${s.scores[1]},
          ${s.scores[2]},
          ${s.scores[3]},
          ${s.scores[4]},
          ${s.flags},
          ${s.note}
        )
        on conflict (id) do nothing
      `;
    }
    return { seeded: true };
  });
