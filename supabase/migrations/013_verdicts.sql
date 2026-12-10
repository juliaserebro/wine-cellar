-- Phase 2: rating words instead of stars.
-- verdict: how the wine felt (required when you log a drink or a tasting).
-- words: optional extras you tapped (taste words, value, why it stood out...).
-- with_whom: optional, who you shared it with.
alter table public.wines add column if not exists verdict text
  check (verdict in ('wow','loved','okay','not_me'));
alter table public.wines add column if not exists words text[] not null default '{}';
alter table public.wines add column if not exists with_whom text;

-- Existing star ratings become verdicts (5 = Wow, 4 = Loved, 3 = Okay, 1-2 = Not me).
update public.wines set verdict = case
  when rating >= 5 then 'wow'
  when rating = 4 then 'loved'
  when rating = 3 then 'okay'
  else 'not_me' end
where rating is not null and verdict is null;
