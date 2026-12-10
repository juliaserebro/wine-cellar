-- Wine level (how it is regarded; names still being decided) and typical price tier ($-$$$$).
alter table public.wines add column if not exists level text check (level in ('everyday','crowd_pleaser','special','collector'));
alter table public.wines add column if not exists price_tier smallint check (price_tier between 1 and 4);
alter table public.wines add column if not exists level_note text;

update public.wines set price_tier=2 where producer='Domaine Saint Prix' and wine_name='Chablis' and price_tier is null;
update public.wines set price_tier=2 where producer='Pelter' and wine_name='Cabernet Shiraz' and price_tier is null;
update public.wines set price_tier=2 where producer='Claudie Peguet' and wine_name='Morgon' and price_tier is null;
update public.wines set price_tier=2 where producer='Cantine Angelinetta' and wine_name='Le Calderine' and price_tier is null;
update public.wines set price_tier=2 where producer='Château de Chaintres' and wine_name='Les Ellettes' and price_tier is null;
update public.wines set price_tier=2 where producer='Terre Rosse Vallania' and wine_name='E.V. Cabernet Sauvignon' and price_tier is null;
update public.wines set price_tier=1 where producer='Kanonkop' and wine_name='Kadette Pinotage' and price_tier is null;
update public.wines set price_tier=3 where producer='Morgenster Estate' and wine_name='The Reserve' and price_tier is null;
update public.wines set price_tier=2 where producer='Hauck' and wine_name='Riesling Brut' and price_tier is null;
update public.wines set price_tier=1 where producer='La Capilla' and wine_name='Rueda' and price_tier is null;
update public.wines set price_tier=2 where producer='Barkan' and wine_name='Altitude +720 Cabernet Sauvignon' and price_tier is null;
update public.wines set price_tier=3 where producer='Château de Bellet' and wine_name='Bellet Rosé' and price_tier is null;
update public.wines set price_tier=1 where producer='Domaine Les Terres Promises' and wine_name='Apostrophe' and price_tier is null;
update public.wines set price_tier=1 where producer='Boschendal' and wine_name='Chardonnay Pinot Noir' and price_tier is null;
update public.wines set price_tier=2 where producer='Schenkfontein' and wine_name='Truida Méthode Cap Classique' and price_tier is null;
update public.wines set price_tier=3 where producer='Louis Roederer' and wine_name='Brut Premier' and price_tier is null;
update public.wines set price_tier=2 where producer='Boschendal' and wine_name='Appellation Series Elgin Chardonnay' and price_tier is null;
update public.wines set price_tier=2 where producer='Amphorae Wines' and wine_name='INNA' and price_tier is null;
update public.wines set price_tier=2 where producer='Pico Maccario' and wine_name='Tre Roveri' and price_tier is null;
update public.wines set price_tier=2 where producer='Davne' and wine_name='Tempranillo' and price_tier is null;
update public.wines set price_tier=2 where producer='RAAR' and wine_name='Grenache Noir' and price_tier is null;
update public.wines set price_tier=2 where producer='M. Chapoutier' and wine_name='Les Meysonniers' and price_tier is null;
