-- Gives the signed-in app access to the wines table through Supabase's Data API.
-- (Row level security from 001 still limits every row to its owner.)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.wines to authenticated;
