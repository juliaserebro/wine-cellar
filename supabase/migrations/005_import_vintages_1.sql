-- Vintages Yuli read off the bottles (batch 1), with estimated drinking windows.
update public.wines set vintage = 2024, window_from = 2025, window_to = 2028, peak_from = 2026, peak_to = 2027,
  window_note = 'Estimate by Claude from producer, region, vintage and style.'
  where producer = 'Cantine Angelinetta' and wine_name = 'Le Calderine' and vintage is null;
update public.wines set vintage = 2022, window_from = 2024, window_to = 2030, peak_from = 2026, peak_to = 2028,
  window_note = 'Estimate by Claude from producer, appellation, vintage and style.'
  where producer = 'Terre Rosse Vallania' and wine_name = 'E.V. Cabernet Sauvignon' and vintage is null;
update public.wines set vintage = 2021, window_from = 2025, window_to = 2036, peak_from = 2028, peak_to = 2033,
  window_note = 'Estimate by Claude: age-worthy Stellenbosch Bordeaux blend.'
  where producer = 'Morgenster Estate' and wine_name = 'The Reserve' and vintage is null;
update public.wines set vintage = 2024, window_from = 2025, window_to = 2027, peak_from = 2025, peak_to = 2026,
  window_note = 'Estimate by Claude: Provence rosé, best young.'
  where producer = 'Domaine Les Terres Promises' and wine_name = 'Apostrophe' and vintage is null;
update public.wines set vintage = 2022, window_from = 2024, window_to = 2028, peak_from = 2025, peak_to = 2027,
  window_note = 'Estimate by Claude: Riesling Sekt, fresh and fruity.'
  where producer = 'Hauck' and wine_name = 'Riesling Brut' and vintage is null;
