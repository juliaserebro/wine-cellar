-- Show-around link: a public bucket holding one file, share/tour.json,
-- a copy of the cellar without private details. Anyone with the link can read it;
-- only a signed-in user can write it (sign-ups are off, so only the owner).
insert into storage.buckets (id, name, public)
values ('share', 'share', true)
on conflict (id) do update set public = true;

drop policy if exists "owner writes share copy" on storage.objects;
create policy "owner writes share copy" on storage.objects
  for all to authenticated
  using (bucket_id = 'share' and name = 'tour.json')
  with check (bucket_id = 'share' and name = 'tour.json');
