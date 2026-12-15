# Phone-first Blackbook — patch files

These files add **preferred phone number** support so logged-in providers can look up shared reviews by phone.

## What changed

- Log form: phone field (preferred, not required)
- Numbers normalized to digits (last 10 for US-style) for matching
- Search finds by phone, alias, or city
- Client detail page shows phone under the name
- Migration `0003_phone.sql` adds `phone` + `phone_key` columns

## How to apply

1. Start from your full Blackbook export (or the original zip).
2. Copy these files over the matching paths:
   - `README.md`
   - `package.json` (optional, same as export)
   - `migrations/0002_visits.sql`
   - `migrations/0003_phone.sql`  ← new
   - `src/lib/ledger.ts`
   - `src/lib/server/visits.ts`
   - `src/components/file-form.tsx`
   - `src/components/ledger-context.tsx`
   - `src/routes/log.tsx`
   - `src/routes/client.$key.tsx`
3. Run migrations / `npm run db:migrate` (or your usual migrate step).
4. `npm install && npm run dev`

Only logged-in providers can view or write the shared ledger.
