-- Davne Tempranillo: no vintage on the bottle; Yuli paid about 30 shekels (~$8). Treat as a drink-now wine.
update public.wines set window_from = 2025, window_to = 2027, peak_from = 2025, peak_to = 2026,
  window_basis = 'estimate', window_note = 'No vintage on the bottle; an easy wine to drink in the next year or so (estimate).',
  price_tier = 1, price_paid = coalesce(price_paid, 30)
  where producer = 'Davne' and wine_name = 'Tempranillo' and vintage is null and window_to is null;
-- Where you've typed what you paid (in shekels), the $ badge follows it (about 3.6 shekels to the dollar).
update public.wines set price_tier = case
    when price_paid / 3.6 < 15 then 1 when price_paid / 3.6 <= 40 then 2 when price_paid / 3.6 <= 100 then 3 else 4 end
  where price_paid > 0;
