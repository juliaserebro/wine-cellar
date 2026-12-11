# WINOW — Product Spec

*Living document. Update it in the same change as any feature change (see "How to keep this spec current" at the end).*
*Last updated: 11 Dec 2026.*

## 1. Purpose

A personal iPhone web app (PWA) for one person's wine, kept in two fridges:

- **Short-term fridge**: bottles to drink in the coming months.
- **Long-term fridge**: bottles to keep and age.

It answers four questions:
1. What should I open soon, before it fades? (home screen, the top priority)
2. What do I have, and where? (Cellar)
3. What should I open for this occasion? (Pick)
4. What have I drunk, and how was it? (Log)

**User:** one owner, not a wine professional. They live in Israel and buy wine both in Israel and abroad. All wording in the app must be plain and say what to do. A newcomer opening the app should understand every label.

**Name:** WINOW, from "wine" and "now" (and it hides "window", the drinking window). The wordmark is WI in ink and NOW in wine red, with the O drawn as a wine-glass stain ring. The app icon is the stain ring as a clock face on white, with a waiter's corkscrew (cork still on the worm) as the hands at about 10 past 10: it's time to open one.

**Live app:** https://juliaserebro.github.io/wine-cellar/ (sign-in required; sign-ups are closed).

## 2. Screens

The WINOW wordmark sits centred at the top of every screen, with a thin line under it. It stays in place while scrolling.

The bottom tab bar has five tabs: **Now**, **Cellar**, **Add** (a gold + button that pulses while an add is running), **Pick** and **Mine** (its icon is a W, for wine, above the word Mine: my wines). The tab bar always sits above the content.

### 2.1 Now (home)
- A **"Your next bottle"** card shows the number 1 bottle with its photo, deadline, level and serving temperature. **Open it** opens the bottle. **Another** steps to the next bottle in the list.
- Shows bottles from both fridges that need attention, grouped by stage in this order: **Past peak**, **Drink soon**, **At peak**.
- Bottles are **numbered 1, 2, 3…** in the order to open them. The order is: stage first, then the deadline, then the end of the peak.
  - For Drink soon and Past peak, the deadline is the drink-by year.
  - For At peak, the deadline is the end of the best years.
- Each row shows a deadline line:
  - Drink soon: "Drink by end of 2027 · 1 year left"
  - At peak: "At its best until end of 2027 · drink by 2029"
  - Past peak: "Window ended in 2025 · open it now"
- A **Needs info** group lists bottles with no drinking window, usually because the vintage is missing.
- "What do the stages mean?" opens a legend.

### 2.2 Cellar
- A switch: All / Short / Long / **Archive**, with counts. Archive holds every bottle drunk and every wine tasted somewhere, newest first, with a verdict filter (Wow, Loved, Okay, Not me) instead of the stage filter. Search also covers the place, the note and the tapped words.
- A **search box** for name, producer, grape, region or year.
- Filters: color, country, stage, level and price. Every option shows how many bottles it has, given the other filters, for example "White (4)". When anything is filtered or searched, a line says how many bottles match.
  - Country comes first, with its flag, for example "🇮🇱 Israel (6)". Once a country is picked, a region filter appears with that country's regions (only when it has more than one).
- Rows are sorted by urgency, in the same order as home.

### 2.3 Bottle row (used everywhere)
- Left: the bottle photo, "Producer, Wine", then "vintage · color · flag + region", then the level in bold with its mark, then the $ range in grey.
- Right: the stage badge, then the window in short years ("2024–28"), then the best years ("best 2025–27"). Years are shortened when both are in the same century.
- Archive rows show the verdict, "Drank" or "Tasted", and the date on the right instead of the stage.
- **Swipe left** reveals Delete. A long swipe deletes at once.
  - Every delete shows an **Undo** toast for 5 seconds before it is final.

### 2.4 Bottle detail (tap a row)
- **Photo**: a clean bottle photo found online and verified to be this cuvée. If none is found, the owner's own photo, cropped to this bottle, is used. A small label thumbnail is also shown.
- **Information shown**:
  - Name, vintage, color, grapes, and region with a flag.
  - Stage badge, window line, a plain-words meaning of the stage, and a window note with its source link when one exists.
  - Level badge and why it got that level.
  - Price: either "You paid ₪X" or "About ₪X in Israel (Israeli shop price / price abroad + 40% import estimate / estimate)", with a source link.
  - Description, fridge, price paid and where bought.
  - **How to serve** (fold-out): temperature, whether to decant, and which glass. These are rules of thumb from the color and age, not a lookup. Older reds (12+ years): stand upright, pour gently or decant just before. Young reds (6 years or less): 30–60 minutes of air. It assumes both fridges keep wine cool and the room is warm.
  - For archived wines: the verdict, date, place, who with, the tapped words and the note. An archived wine without a verdict shows "Add how it was".
- **Actions**:
  - **Drank it**: rate it (see 2.8). The bottle then moves to the Archive.
  - **Move to short-term / long-term**: one tap.
  - **Edit**: change any field.
  - **Look up again**: runs a fresh web lookup that never reuses saved data. It keeps the vintage, fridge, notes, a window the owner set, a price they typed and the color they chose.
  - **Delete**.
- **Edit rules**:
  - Changing producer, wine name or color re-looks up the wine from scratch, because a producer can make a red and a white with the same name.
  - Changing or adding the vintage looks up the drinking window for that vintage.
  - Typing drinking years makes the window "your setting", and lookups won't overwrite it.
  - Typing a price paid (₪) sets the $ badge.
  - What you type always wins: a re-lookup only fills fields you didn't change, and never renames the wine.
  - Archived wines skip the drinking window; a re-lookup there only fills facts like grapes and region.
  - While a lookup runs, Save shows "Updating… (can take up to a minute)".

### 2.5 Add
1. Take or choose a photo. One bottle or a whole fridge shelf both work.
2. Claude reads every label. For each bottle it web-searches what the label doesn't show: grapes, region, style, drinking window, a bottle photo, level and price in Israel.
3. A confirm screen lists each bottle. **The only question it ever asks is the vintage**, when the year isn't visible. Grapes are never required.
4. Choose which fridge the bottles go in, then save.

**Tasted somewhere**: the switch at the top of Add logs a wine had outside the fridges (restaurant, winery, a friend's). Same photo and lookup, then the rating (see 2.8) with where. It goes straight to the Archive.

Archived wines show **Add how it was** (no verdict yet) or **Change rating** in their detail. Rating later keeps the original date and place.

Adding keeps running if you switch tabs. A banner shows progress, and the Add button pulses. If a vintage is typed on the confirm screen, the drinking window is found in the background after saving.

### 2.6 Pick
A switch at the top: **My fridges** / **Restaurant**.

**My fridges** (occasion picker)
- Quick chips: Rainy day, Friday lunch, Dinner at a friend's, Something impressive, Drink-soon bottle. You can also type a free-text occasion.
- Claude picks up to 3 bottles from the fridges, each with a one-line reason.
  - It prefers bottles that are Drink soon or Past peak when they suit the occasion.
  - It avoids "Best to wait" bottles.
  - For special occasions it favours Special and Collector bottles. For casual ones it favours Everyday and Discovery.
  - It also gets the taste profile (every rated wine, newest first) and leans towards what the owner loves.

**Restaurant** (sommelier)
- Photos of the wine list (up to 4 pages) and/or a few typed wines, plus an optional "What are you eating?".
- Claude picks 3 or 4 wines from that list by the taste profile, recent ratings counting more. Each pick has a kind: **For you**, **Rare chance** (special, hard to find, a chance to try something unique), **Good value** or **Worth the splurge**, with a short why and the price as printed. Best first, under one decisive line naming the wine to order. With only 2-4 wines typed, it compares them all and still names one.
- A price note compares the list price with the usual shop price, as an estimate (restaurants usually charge about 2.5-3.5x).

### 2.7 Mine
- The title's M is the logo's W turned upside down, in wine red: wine becomes mine.
- The owner's own corner. Today: counts per verdict, "What you love in a wine" (the words tapped most on Wow and Loved wines), and **Your wines**: every rated wine, newest first (20, then "Show all"), filtered by tapping a verdict count and searchable by wine, grape, place, year and words. Order: Your taste, What you love in a wine, Your wines. Sign out is at the bottom.
- **Your taste** (from 10 rated wines): a colour bar of the Wow and Loved wines, the grapes and countries that come up most, and **Describe my taste**: Claude's short portrait with **Always** (styles loved in every period), **Lately** (what's being tried more in the last ~2 years, framed as exploring, not as loving older styles less), **How it changed** (only with real evidence that older favourites dropped) and **Try next** (3 suggestions). Claude reads style (acidity, body, oak, aromatics) from grape and region, and knows that travel shapes what gets drunk. The portrait is kept on the phone and offers "Update" once more wines are rated.
- The full taste profile (phase 3) will live here.
- **Update the share copy** (a small link at the bottom): publishes a copy of the cellar to a public file (storage bucket `share`, file `tour.json`). Prices paid, where bought and who with are left out, and photos are embedded small so they show without signing in. The copy also updates by itself: a few seconds after the wines change, the signed-in app republishes it quietly. The show-around link itself is kept outside the app: https://juliaserebro.github.io/wine-cellar/?tour

### 2.9 Show-around link (`?tour`)
- The app address plus `?tour`, with no login. It loads the share copy and works like demo mode: visitors can tap and try everything, and their changes stay on their own phone until a newer copy is shared.
- Claude is off: label reading, Pick and look-ups show a short note instead. Nothing reaches the owner's data or costs anything.

### 2.8 Rating: verdict plus optional words
- **The verdict is required**, one tap. It says only how the wine felt:
  - **Wow**: it stopped me mid-sip.
  - **Loved**: really good, I'd happily have it again.
  - **Okay**: fine, but I won't remember it.
  - **Not me**: I didn't enjoy it.
- **Words are optional**, tap any number, like a symptom tracker. First shown: the group that fits the verdict ("Why it stood out" after Wow or Loved, "What put me off" after Okay or Not me) plus "Value and expectations". "More words" opens Body and feel, Flavours, Finish and Next time.
  - Value and expectations: Great value, Fair price, Overpriced, Better than expected, Disappointing.
- Also optional: where (defaults to Home for bottles from the fridge), who with, and a line to remember it by. The date is saved automatically.
- Old 1–5 star ratings were converted: 5 Wow, 4 Loved, 3 Okay, 1–2 Not me.

## 3. Drinking stages

Every bottle has:
- **Drinkable from**: the first year it is pleasant.
- **Drink by**: after this year it starts to fade.
- **Best years**: a short peak of 2–4 years inside that window. A wine changes a lot over a decade, so a "peak" is never 15 years.

| Stage | Meaning | What to do |
|---|---|---|
| ⏸ **Best to wait** | Drinkable, but it will clearly get better | Keep it |
| ⭐ **At peak** | In its best 2–4 years | Open it, ideally for something good |
| ⏳ **Drink soon** | Best years are over but it's still good (also the final year of any window) | Open before the drink-by year |
| 🥀 **Past peak** | Past the drink-by year, may be fading | Open now, or accept it may disappoint |
| **Needs info** | No window yet, usually because the vintage is missing | Add the vintage |

- Wines made to drink young start their best years at "drinkable from", so they never show Best to wait.
- If a bottle has no stored best years, the app uses a 3-year stretch about a third of the way into its window.
- Stages are worked out per calendar year.
- Windows are marked **sourced** (a producer, shop or critic window with a link), **estimate** (Claude's own), or **your setting**.

## 4. Level and price badges

How they look: the level is bold, with a small drawn mark: none for Everyday, a compass for Discovery, a sparkle for Special and a diamond for Collector. Special and Collector are gold. The $ range is quiet grey.

### 4.1 Level: how the wine is regarded (one per bottle)

| Level | Meaning |
|---|---|
| 🍷 **Everyday** | Honest, easy wine for any night |
| 💡 **Discovery** | Small or unusual producer, rare grape or place, limited production. Not famous, but a story worth telling |
| ✨ **Special** | Renowned producer, top appellation or cru, strong critic acclaim, or very rare. People will notice |
| 💎 **Collector** | Iconic or cult wine, among the most sought-after, built to age for decades |

- Claude judges the level from five things together: producer reputation, appellation or classification, critic recognition, rarity, and price.
- Being small, rare or unique always counts in a wine's favour. The word "cheap" is never used.
- Every level above Everyday has a one-line "why" in the bottle detail.
- Levels are Claude's judgement and can be changed in Edit.

### 4.2 Price ($ to $$$$)
- The bands are in US dollars: $ under $15, $$ $15–40, $$$ $40–100, $$$$ over $100.
- The price behind the badge is **what the bottle costs in Israel**, converted at about **3.6 ₪ per $**. This rate is approximate and hard-coded.
- Where the price comes from, in order:
  1. **Price paid**, if the owner typed one (in shekels). This always wins.
  2. **Israeli shop price**, from a dedicated web search per bottle.
  3. **Price abroad plus 40%** for import costs and taxes. The 40% is an unverified estimate.
  4. Claude's own estimate.
- An age-worthy premium wine can sit one tier higher as it matures.

## 4b. Look and feel (design C, "wine label")

- Paper background (#f3eee5), ink text (#1d1a17), wine red accent (#7b1e34), gold for Special and Collector (#a77b1f).
- Wine names and headings in Fraunces (serif). Body text in Inter. The wordmark in Outfit. Fonts load from Google Fonts.
- Thin ink lines instead of boxes. Square buttons, solid ink for the main action, outlined for the rest.
- Stage colours: red means open it (Past peak deep red, Drink soon red), green means go, it is at its best (At peak), orange means not yet (Best to wait). Needs info is grey. Stage badges are light tinted pills with coloured text.

## 5. Data model (Supabase table `wines`, one row per bottle)

| Group | Fields |
|---|---|
| Identity | producer, wine_name, vintage, color (red, white, rose, orange, sparkling, sweet), region, appellation, country, grapes[], description |
| Window | window_from, window_to, peak_from, peak_to, window_basis (sourced, estimate, manual), window_note, window_source |
| Level and price | level, level_note, price_tier (1–4), price_estimate_ils, price_basis (israel, import_estimate, estimate), price_source, price_paid (₪), where_bought |
| Status | status (short_term, long_term, drunk, tasted), added_date, consumed_date, consumed_where, verdict (wow, loved, okay, not_me), words[], with_whom, note, rating (old 1–5 stars, no longer used) |
| Photos | photo_path (own label photo, a storage path or a small embedded image), stock_photo_path (verified online bottle photo) |

- **Security:** row-level security means each row is visible only to its owner. Photos are in a private storage bucket, in per-user folders.
- **Login:** email and password, with sign-ups turned off.

## 6. AI pipeline (Supabase Edge Function `wine-ai`)

The Claude API key exists only as a Supabase secret, never in the app.

| Step | Model | What it does |
|---|---|---|
| Read labels | Claude Sonnet 5.5 (low effort) | Reads every label in the photo: producer, name, vintage (only if printed) and a box around each bottle for cropping |
| Research | Claude Haiku 5.5 | 1 web search plus 1 page read: grapes, style, window, level, product pages |
| Structure | Claude Haiku 5.5 | Turns the notes into the record, with short best years and a sourced or estimate window |
| Israel price | Claude Haiku 5.5 | 1 dedicated web search at Israeli shops, else a price abroad plus 40% |
| Bottle photo | Claude Haiku 5.5 | Picks, from product-page images, the one that really shows this cuvée |
| Pick | Claude Sonnet 5.5 | Chooses up to 3 bottles for an occasion |
| Taste portrait | Claude Sonnet 5.5 | Describes the owner's taste over the years from every rated wine |
| Restaurant | Claude Sonnet 5.5 | Reads the wine list photos and picks 3-4 by taste and price (no web search) |
| Rate | Claude Haiku 5.5 | Gives a level and $ to bottles that have none, in one batch, without search |

- **Free reuse:** if the owner already has the same producer, name, vintage and color with a window, its data is reused. "Look up again" always skips this.
- **Cost target:** about 3 cents per new bottle. This was about 2 cents before the dedicated price search was added. The figures are estimates, not measured, and the Anthropic console Usage page is the real source.
- **Bulk loading** of the initial cellar was done from photos sent in chat, as database migrations, at no API cost.

## 7. Technology and deployment

- **Frontend:** React 19, TypeScript and Vite, built as a PWA with a manifest and a network-first service worker. It is hosted on GitHub Pages and deploys automatically on every push to `main`.
- **Backend:** Supabase for the database, storage, login and the Edge Function.
  - A GitHub Action deploys the function and applies new database migrations automatically on every push that touches `supabase/`.
  - It uses two repository secrets: an access token and the database password.
- **Demo mode:** without Supabase settings, the app keeps data in the browser and AI is off.
- **Repo:** public.
  - Keep secrets, keys and personal details out of it.
  - The publishable key is public by design, because row-level security protects the data.

## 8. Known limitations

- Drinking windows, best years, levels and prices are mostly **Claude estimates**. Windows only count as "sourced" when a link is found.
- The shekel/dollar rate (3.6) and the 40% import markup are fixed estimates.
- Bottles loaded from chat got their levels and windows from Claude's knowledge without a web search. Their Israeli prices are filled in by a background lookup when the app is opened.
- How to serve uses general rules by color and age, not the specific wine.
- Quantity isn't tracked: two identical bottles are two rows.

## 9. Open items and ideas

- Suggestions for moving bottles between fridges, such as long-term bottles that are now Drink soon.
- A quantity field for duplicate bottles.
- Letting the owner edit the best years directly.

## 10. Changelog

- **11 Dec 2026**
  - Cellar: the region filter became a country filter; regions appear after picking a country.
  - Show-around fixed: the copy had grown past what a browser lets a site store, so visitors saw an empty app. It now falls back to memory, photos are embedded smaller, and the copy updates by itself whenever the wines change.
  - Background shop-price lookups only run for bottles in the fridges, not archived wines.
  - Mine reordered: Your taste and the portrait first, then What you love in a wine, then **Your wines**: the Wow/Loved/Okay/Not me counts filter the list (tap again for all), with a search over wine, grape, place, year and words.
  - Colours: Past peak is a solid red pill (Drink soon stays light red); Wow is gold, Loved wine red.
  - Edit: your typed changes are never overwritten by the re-lookup; archived wines save without a window lookup; button says "Updating…".
  - Mine: **Your taste** section with colours, grapes, countries and Claude's portrait (Always, Lately, How it changed, Try next).
  - Mine: Wow and Loved shows the newest 20 with a "Show all" link (before, it silently stopped at 20).
  - Pick: new Restaurant switch. Photograph the wine list and Claude picks by your taste, flagging rare chances, good value and fair or steep markups. Fridge picks now use the taste profile too.
  - Imported 63 wines from old phone photos as tasted wines in the Archive (migration 016), with a bottle crop, city and date, all as Loved. 8 Vivino wines that also appeared in the photos got the photo instead of a duplicate.
  - 38 more Vivino wines got their bottle photo from the Vivino screen recording (migration 017).
  - Archived wines can change their rating; rating later keeps the original date and note.

- **10 Dec 2026 (late night)**
  - Imported 48 Vivino ratings as tasted wines (migration 015). Vivino stars became verdicts: 4.5+ Wow, 4.0–4.4 Loved, 3.7–3.9 Okay, lower Not me; the Vivino score is kept in the note.
  - Mine: the share section is now just an "Update the share copy" link, with no explanation or link in the app.
  - Icon links use the full address, so the home-screen icon loads whichever address the app was opened from.
  - Icon files renamed (winow-icon-*.png) so iPhone fetches the new icon instead of a cached or missing one.
  - Show-around link for friends and recruiters, with an "Update the share copy" button in Mine (migration 014 adds the public `share` bucket).
  - The logo bar starts lower, clear of the phone's status bar.
  - Ratings: a required verdict (Wow, Loved, Okay, Not me) plus optional words, where and who with, instead of stars. Old stars converted.
  - Log became the **Archive**, inside Cellar, with a verdict filter.
  - "Tasted somewhere" entry in Add now uses the new rating.
  - How to serve on each bottle, and the serving temperature on the next-bottle card.
  - New **Mine** tab (replaces Log): verdict counts, words you love, Wow and Loved wines.
- **10 Dec 2026 (night)**
  - New app icon: the stain-ring clock with corkscrew hands, on white.
- **10 Dec 2026 (evening)**
  - New name WINOW, with the two-tone wordmark and the stain-ring O.
  - New look (design C, "wine label"): paper, ink, serif wine names, thin lines.
  - The home tab is now **Now**, with a "Your next bottle" card.
  - New bottle rows: what the wine is on the left, the stage and short years on the right.
  - Bold levels with drawn marks, gold for Special and Collector.
  - Stage colours: Past peak and Drink soon red, At peak green, Best to wait orange.
  - The wordmark moved to a centred bar at the top of every screen that stays put while scrolling.
  - Cellar search, counts on every filter option, and a "N bottles match" line.
- **10 Dec 2026**
  - MVP went live: home, Cellar, Add from label photos, Pick, Log, sign-in.
  - Dark "wine bar" design.
  - The web lookup fills everything except the vintage, with verified bottle photos and cropped own photos.
  - Flags before regions, and plain-words stages.
  - Swipe to delete with Undo, and adding survives tab switches.
  - Automatic deploys for the app, function and database.
  - Cost cut to about 2c per bottle (Haiku research, 1 search, reuse).
  - Loaded the young fridge (22 bottles) and long-term fridge batch 1 (15 bottles) from chat photos.
  - Drink-soon order is numbered, with drink-by deadlines.
  - Added level badges (Everyday, Discovery, Special, Collector, each with a why line) and $ to $$$$ price badges.
  - Fixed the tab bar being hidden behind rows. Added the price filter and country codes in the region filter.
  - Replaced the stages with Best to wait / At peak (2–4 years) / Drink soon / Past peak, and re-dated all bottles.
  - The price is based on buying in Israel (dedicated search, import markup), and Price paid (₪) overrides it.
  - Fixed: changing the color re-looks up the right wine, and "Look up again" no longer reuses stale data.
  - Added this spec.

## How to keep this spec current

Every change that adds, removes or changes a feature updates this file in the same commit:
- the relevant section
- a changelog line
- the "Last updated" date
