# Blackbook

A shared ledger where providers rate clients on safety, payment, respect, punctuality, and boundaries.

- **Phone-first** — enter a phone number when logging a visit; other logged-in providers can look it up and see shared reviews.
- **Alias still works** — handle/name grouping remains; phone is preferred for matching.
- **Logged-in only** — viewing and writing the shared ledger requires sign-in.
- **Mobile-friendly** — works on phone and desktop.

## Try it

```bash
npm install
npm run dev
```

Open http://localhost:8080

## Publish anywhere

See **[DEPLOY.md](./DEPLOY.md)** for Vercel, Netlify, Cloudflare, Docker, VPS, and plain static hosting.

Quick path (Vercel):

```bash
npm run build
npx vercel
```

## What you can do

- Log a client with alias, city, date, scores, flags, and notes
- Filter by verdict (See again / Caution / Do not see)
- Search and sort
- Clear sample data when you're ready for real entries

Built with TanStack Start, React 19, Tailwind.
