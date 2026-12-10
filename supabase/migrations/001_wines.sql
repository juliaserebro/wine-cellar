-- Wine Cellar: database setup.
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- Safe to run once on a fresh project.

create table if not exists public.wines (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at    timestamptz not null default now(),

  -- What the wine is (from the label, editable)
  producer      text,
  wine_name     text,
  vintage       int,                 -- null = non-vintage or not known yet
  color         text check (color in ('red','white','rose','orange','sparkling','sweet')),
  region        text,
  appellation   text,
  country       text,
  grapes        text[] not null default '{}',
  description   text,                -- short summary written by Claude

  -- Drinking window (years). Estimated by Claude unless you override it.
  window_from   int,
  window_to     int,
  peak_from     int,
  peak_to       int,
  window_basis  text not null default 'estimate' check (window_basis in ('sourced','estimate','manual')),
  window_source text,                -- URL when the window comes from a published source
  window_note   text,

  -- Where it is
  status        text not null default 'short_term'
                check (status in ('short_term','long_term','drunk','tasted')),

  photo_path    text,                -- your label photo, inside the "labels" storage bucket
  stock_photo_path text,             -- clean bottle photo found online, same bucket
  added_date    date not null default current_date,
  price_paid    numeric,
  where_bought  text,

  -- Filled in when you drink or taste it
  rating        int check (rating between 1 and 5),
  note          text,
  consumed_date date,
  consumed_where text
);

create index if not exists wines_user_status on public.wines (user_id, status);

-- Row level security: each signed-in user only ever sees their own wines.
alter table public.wines enable row level security;

drop policy if exists "own wines" on public.wines;
create policy "own wines" on public.wines
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Let the signed-in app reach the table (rows are still limited by the policy above).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.wines to authenticated;

-- Private bucket for label photos. Files live under <user id>/<file name>.
insert into storage.buckets (id, name, public)
values ('labels', 'labels', false)
on conflict (id) do nothing;

drop policy if exists "own label photos" on storage.objects;
create policy "own label photos" on storage.objects
  for all to authenticated
  using (bucket_id = 'labels' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'labels' and (storage.foldername(name))[1] = auth.uid()::text);
