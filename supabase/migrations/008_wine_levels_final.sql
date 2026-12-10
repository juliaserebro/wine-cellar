-- Final level names (Yuli, 2026-12-10): everyday, discovery, special, collector. One level per wine.
alter table public.wines drop constraint if exists wines_level_check;
update public.wines set level = null, level_note = null;
alter table public.wines add constraint wines_level_check check (level in ('everyday','discovery','special','collector'));

update public.wines set level='everyday', level_note=null where producer='Domaine Saint Prix' and wine_name='Chablis';
update public.wines set level='discovery', level_note='Boutique Golan Heights winery with a strong local following.' where producer='Pelter' and wine_name='Cabernet Shiraz';
update public.wines set level='discovery', level_note='Small grower in Morgon, one of Beaujolais'' top crus.' where producer='Claudie Peguet' and wine_name='Morgon';
update public.wines set level='discovery', level_note='A rare wine from Lake Como, a place few people know makes wine.' where producer='Cantine Angelinetta' and wine_name='Le Calderine';
update public.wines set level='everyday', level_note=null where producer='Château de Chaintres' and wine_name='Les Ellettes';
update public.wines set level='discovery', level_note='Small family estate in the little-known Colli Bolognesi hills.' where producer='Terre Rosse Vallania' and wine_name='E.V. Cabernet Sauvignon';
update public.wines set level='everyday', level_note=null where producer='Kanonkop' and wine_name='Kadette Pinotage';
update public.wines set level='special', level_note='Flagship Bordeaux-style blend of a top Stellenbosch estate.' where producer='Morgenster Estate' and wine_name='The Reserve';
update public.wines set level='everyday', level_note=null where producer='Hauck' and wine_name='Riesling Brut';
update public.wines set level='everyday', level_note=null where producer='La Capilla' and wine_name='Rueda';
update public.wines set level='everyday', level_note=null where producer='Barkan' and wine_name='Altitude +720 Cabernet Sauvignon';
update public.wines set level='special', level_note='Historic estate in Bellet, a tiny appellation above Nice that is rarely seen outside France.' where producer='Château de Bellet' and wine_name='Bellet Rosé';
update public.wines set level='everyday', level_note=null where producer='Domaine Les Terres Promises' and wine_name='Apostrophe';
update public.wines set level='everyday', level_note=null where producer='Boschendal' and wine_name='Chardonnay Pinot Noir';
update public.wines set level='discovery', level_note='Small-production Cape sparkling made the Champagne way.' where producer='Schenkfontein' and wine_name='Truida Méthode Cap Classique';
update public.wines set level='special', level_note='House Champagne of one of the great family-owned Champagne houses.' where producer='Louis Roederer' and wine_name='Brut Premier';
update public.wines set level='everyday', level_note=null where producer='Boschendal' and wine_name='Appellation Series Elgin Chardonnay';
update public.wines set level='discovery', level_note='Unusual fortified sweet wine from a small Israeli boutique winery.' where producer='Amphorae Wines' and wine_name='INNA';
update public.wines set level='everyday', level_note=null where producer='Pico Maccario' and wine_name='Tre Roveri';
update public.wines set level='discovery', level_note='Little-known small producer; a bottle few people will have tried.' where producer='Davne' and wine_name='Tempranillo';
update public.wines set level='discovery', level_note='Small-batch Grenache from Swartland, South Africa''s most exciting new region.' where producer='RAAR' and wine_name='Grenache Noir';
update public.wines set level='everyday', level_note=null where producer='M. Chapoutier' and wine_name='Les Meysonniers';
