# Wine Cellar

A personal iPhone web app for the wines in two fridges: what needs drinking soon, what's in each fridge, what to open tonight, and what you drank.

- **Frontend:** React + Vite PWA, hosted on GitHub Pages (deploys automatically on every push to `main`).
- **Data and photos:** Supabase (table `wines`, private storage bucket `labels`, email + password login).
- **AI:** Claude (`claude-opus-5-5`) via the Supabase Edge Function `wine-ai`. The API key lives only in Supabase secrets.

Without Supabase settings the app runs in **demo mode**: data is kept in the browser and AI features are off.

## Files

| Path | What it is |
| --- | --- |
| `SPEC.md` | Product spec (kept up to date with every feature change) |
| `src/` | The app |
| `src/windows.ts` | Drinking stages (Best to wait … Past peak) |
| `src/seed.ts` | The 5 sample bottles |
| `supabase/migrations/001_wines.sql` | Database table, security rules, photo bucket |
| `supabase/functions/wine-ai/index.ts` | Edge Function: label reading, window estimates, bottle picks |
| `.github/workflows/deploy.yml` | Builds and publishes to GitHub Pages |

## Settings

GitHub repo > Settings > Secrets and variables > Actions > **Variables**:

- `VITE_SUPABASE_URL` — Supabase Project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase publishable (anon) key. Safe to expose: row level security limits every row to its owner.

Supabase > Edge Functions > Secrets:

- `ANTHROPIC_API_KEY` — Claude API key

## Local development

```bash
npm install
npm run dev
```
