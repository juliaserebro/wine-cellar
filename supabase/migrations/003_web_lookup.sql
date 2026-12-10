-- Adds a clean bottle photo (found online) and the source of the drinking window.
alter table public.wines add column if not exists stock_photo_path text;
alter table public.wines add column if not exists window_source text;
alter table public.wines drop constraint if exists wines_window_basis_check;
alter table public.wines add constraint wines_window_basis_check
  check (window_basis in ('sourced', 'estimate', 'manual'));
