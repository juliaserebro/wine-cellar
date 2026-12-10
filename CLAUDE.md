# Notes for Claude

- `SPEC.md` is the product spec. Any change that adds, removes or changes a feature must update SPEC.md in the same commit (the relevant section, a changelog line, and the "Last updated" date).
- The repo is public: never commit secrets, API keys or personal details.
- Keep all React hooks in `src/App.tsx` above the auth early returns (a hook below them blanked the app for signed-in users).
- Pushes to `main` deploy automatically (Pages, Edge Function, database migrations). New database changes go in a new numbered file in `supabase/migrations/`.
