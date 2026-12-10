-- New stages (Yuli, 2026-12-10): Best to wait / At peak (2-4 best years) / Drink soon / Past peak.
-- 1) Any bottle with a missing or too-wide peak (and a window you didn't set yourself) gets a 3-year peak about a third into its window.
update public.wines set
  peak_from = coalesce(window_from, vintage, window_to - 3) + round((window_to - coalesce(window_from, vintage, window_to - 3)) * 0.3)::int,
  peak_to = least(coalesce(window_from, vintage, window_to - 3) + round((window_to - coalesce(window_from, vintage, window_to - 3)) * 0.3)::int + 2, window_to)
where window_to is not null and window_basis <> 'manual'
  and (peak_from is null or peak_to is null or peak_to - peak_from > 3);
-- 2) Claude's re-dated windows for the bottles loaded from chat (estimates).
update public.wines set window_from=2022, window_to=2027, peak_from=2023, peak_to=2025 where producer='Domaine Saint Prix' and wine_name='Chablis' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2030, peak_from=2026, peak_to=2028 where producer='Pelter' and wine_name='Cabernet Shiraz' and window_basis <> 'manual';
update public.wines set window_from=2026, window_to=2031, peak_from=2027, peak_to=2029 where producer='Claudie Peguet' and wine_name='Morgon' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2028, peak_from=2026, peak_to=2027 where producer='Cantine Angelinetta' and wine_name='Le Calderine' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2031, peak_from=2026, peak_to=2028 where producer='Château de Chaintres' and wine_name='Les Ellettes' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2030, peak_from=2026, peak_to=2028 where producer='Terre Rosse Vallania' and wine_name='E.V. Cabernet Sauvignon' and window_basis <> 'manual';
update public.wines set window_from=2022, window_to=2027, peak_from=2023, peak_to=2025 where producer='Kanonkop' and wine_name='Kadette Pinotage' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2036, peak_from=2029, peak_to=2032 where producer='Morgenster Estate' and wine_name='The Reserve' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2028, peak_from=2025, peak_to=2027 where producer='Hauck' and wine_name='Riesling Brut' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2026, peak_from=2024, peak_to=2025 where producer='La Capilla' and wine_name='Rueda' and window_basis <> 'manual';
update public.wines set window_from=2022, window_to=2028, peak_from=2024, peak_to=2026 where producer='Barkan' and wine_name='Altitude +720 Cabernet Sauvignon' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2027, peak_from=2025, peak_to=2026 where producer='Château de Bellet' and wine_name='Bellet Rosé' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2027, peak_from=2025, peak_to=2026 where producer='Domaine Les Terres Promises' and wine_name='Apostrophe' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2026, peak_from=2024, peak_to=2025 where producer='Boschendal' and wine_name='Chardonnay Pinot Noir' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2029, peak_from=2025, peak_to=2027 where producer='Schenkfontein' and wine_name='Truida Méthode Cap Classique' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2029, peak_from=2025, peak_to=2027 where producer='Louis Roederer' and wine_name='Brut Premier' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2029, peak_from=2025, peak_to=2027 where producer='Boschendal' and wine_name='Appellation Series Elgin Chardonnay' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2035, peak_from=2026, peak_to=2029 where producer='Amphorae Wines' and wine_name='INNA' and window_basis <> 'manual';
update public.wines set window_from=2023, window_to=2028, peak_from=2024, peak_to=2026 where producer='RAAR' and wine_name='Grenache Noir' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2036, peak_from=2028, peak_to=2031 where producer='Nicolucci' and wine_name='Predappio di Predappio Vigna del Generale Riserva' and window_basis <> 'manual';
update public.wines set window_from=2026, window_to=2038, peak_from=2030, peak_to=2034 where producer='Ca'' Bianca' and wine_name='Barolo' and window_basis <> 'manual';
update public.wines set window_from=2023, window_to=2028, peak_from=2025, peak_to=2027 where producer='Corte Pavone' and wine_name='Rosso di Montalcino' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2039, peak_from=2029, peak_to=2033 where producer='Col d''Orcia' and wine_name='Brunello di Montalcino' and window_basis <> 'manual';
update public.wines set window_from=2024, window_to=2037, peak_from=2028, peak_to=2032 where producer='Caparzo' and wine_name='Brunello di Montalcino' and window_basis <> 'manual';
update public.wines set window_from=2019, window_to=2026, peak_from=2021, peak_to=2023 where producer='Ernie Els' and wine_name='Merlot' and window_basis <> 'manual';
update public.wines set window_from=2023, window_to=2038, peak_from=2028, peak_to=2031 where producer='Meerlust' and wine_name='Rubicon' and window_basis <> 'manual';
update public.wines set window_from=2020, window_to=2028, peak_from=2022, peak_to=2025 where producer='Vergelegen' and wine_name='Reserve Merlot' and window_basis <> 'manual';
update public.wines set window_from=2022, window_to=2040, peak_from=2027, peak_to=2031 where producer='Giuseppe Quintarelli' and wine_name='Rosso del Bepi' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2033, peak_from=2026, peak_to=2029 where producer='Marqués de Riscal' and wine_name='Reserva' and window_basis <> 'manual';
update public.wines set window_from=2025, window_to=2036, peak_from=2027, peak_to=2030 where producer='Marqués de Murrieta' and wine_name='Reserva' and window_basis <> 'manual';
update public.wines set window_from=2019, window_to=2028, peak_from=2022, peak_to=2025 where producer='Ernie Els' and wine_name='Proprietor''s Syrah' and window_basis <> 'manual';
update public.wines set window_from=2020, window_to=2026, peak_from=2021, peak_to=2023 where producer='Ernie Els' and wine_name='Major Series Merlot' and window_basis <> 'manual';
update public.wines set window_from=2020, window_to=2027, peak_from=2021, peak_to=2024 where producer='Tulip' and wine_name='Syrah Reserve' and window_basis <> 'manual';
