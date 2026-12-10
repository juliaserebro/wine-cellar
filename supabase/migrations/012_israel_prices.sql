-- Price as bought in Israel (Yuli, 2026-12-10): estimate in shekels, where it came from, and a source link.
alter table public.wines add column if not exists price_estimate_ils integer;
alter table public.wines add column if not exists price_basis text check (price_basis in ('israel','import_estimate','estimate'));
alter table public.wines add column if not exists price_source text;
