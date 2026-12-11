// Supabase Edge Function "wine-ai".
// The only place the Claude API key is used. The browser never sees it.
//
// Actions (POST JSON body):
//   { action: "read_labels", image_base64, media_type } -> { wines: [...] }
//       1. Claude reads every label in the photo.
//       2. For each bottle (in parallel) Claude searches the web for everything
//          the label doesn't show: grapes, region, style, drinking window.
//       3. A clean bottle photo is fetched from the wine's product page and stored.
//       Only the vintage is ever left for you to fill in.
//   { action: "research", wine: {...}, want_photo } -> { wine: {...} }   (same lookup for one saved wine)
//   { action: "pick", occasion, bottles: [...], taste } -> { picks: [{ id, reason }] }
//   { action: "taste", taste: [...] } -> { portrait, keeps_loving, lately, change, try_next }
//   { action: "wine_list", images: [base64...], text, occasion, taste } -> { choice, picks: [{ wine, price, kind, why, price_note }] }

import Anthropic from "npm:@anthropic-ai/sdk@1.19.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

// Models per job. Yuli's target (2026-12-10): about 2 cents per bottle.
// Sonnet reads labels (once per photo) and picks bottles; Haiku does the
// per-bottle research and photo check, with a single web search per bottle.
const MODEL = "claude-sonnet-5-5";
const RESEARCH_MODEL = "claude-haiku-5-5";
const PHOTO_MODEL = "claude-haiku-5-5";
const YEAR = new Date().getFullYear();

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

const anthropic = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });

// ---------- schemas (anyOf for nullable: it is in the documented structured-output subset) ----------

const str = { anyOf: [{ type: "string" }, { type: "null" }] };
const int = { anyOf: [{ type: "integer" }, { type: "null" }] };
const color = { anyOf: [{ type: "string", enum: ["red", "white", "rose", "orange", "sparkling", "sweet"] }, { type: "null" }] };

const level = { type: "string", enum: ["everyday", "discovery", "special", "collector"] };
const priceTier = { type: "integer", enum: [1, 2, 3, 4] };

const labelsSchema = {
  type: "object",
  additionalProperties: false,
  required: ["bottles"],
  properties: {
    bottles: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["position", "label_text", "producer", "wine_name", "vintage", "region", "box"],
        properties: {
          position: { type: "string" },
          box: {
            type: "object",
            additionalProperties: false,
            required: ["x", "y", "width", "height"],
            properties: { x: { type: "integer" }, y: { type: "integer" }, width: { type: "integer" }, height: { type: "integer" } },
          },
          label_text: { type: "string" },
          producer: str,
          wine_name: str,
          vintage: int,
          region: str,
        },
      },
    },
  },
};

const detailsSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "producer", "wine_name", "color", "region", "appellation", "country", "grapes", "description",
    "window_from", "window_to", "peak_from", "peak_to", "window_basis", "window_note", "window_source", "product_pages",
    "level", "price_tier", "level_note",
  ],
  properties: {
    producer: str,
    wine_name: str,
    color,
    region: str,
    appellation: str,
    country: str,
    grapes: { type: "array", items: { type: "string" } },
    description: str,
    window_from: int,
    window_to: int,
    peak_from: int,
    peak_to: int,
    window_basis: { type: "string", enum: ["sourced", "estimate"] },
    window_note: str,
    window_source: str,
    product_pages: { type: "array", items: { type: "string" } },
    level,
    price_tier: priceTier,
    level_note: str,
  },
};

const rateSchema = {
  type: "object",
  additionalProperties: false,
  required: ["ratings"],
  properties: {
    ratings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "level", "price_tier", "level_note"],
        properties: { id: { type: "string" }, level, price_tier: priceTier, level_note: str },
      },
    },
  },
};

const pickSchema = {
  type: "object",
  additionalProperties: false,
  required: ["picks"],
  properties: {
    picks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "reason"],
        properties: { id: { type: "string" }, reason: { type: "string" } },
      },
    },
  },
};

// ---------- prompts ----------

const LABELS_SYSTEM = `You read wine labels from a photo for a personal cellar app.
The photo may show one bottle or a whole fridge shelf. Return one entry per bottle whose label you can see, left to right (or top to bottom), with "position" like "2nd from left".
Copy only what is printed: producer, wine name, region, and vintage. vintage must be null unless the year is clearly printed on this bottle's label or neck. Never guess the vintage.
"label_text" = the main words you can read on the label, verbatim.
"box" = the whole bottle (neck to base, including the full label) in absolute pixel coordinates of this image: x,y of the top-left corner, then width and height.`;

const RESEARCH_SYSTEM = `You are a wine researcher filling in a cellar record for one bottle. You may run ONE web search (and read one page) to confirm the exact wine (producer + cuvée) and find what the label does not show; use your own knowledge for the rest.
Find and report:
- producer, wine name, color/style, region, appellation, country
- grapes: the actual varieties for this cuvée (from the producer, importer or a retailer tech sheet). If only the appellation rules are known, give the typical varieties and say so.
- a 1-2 sentence description of the style
- drinking window for this vintage: look for the producer's, an importer's, a retailer's or a critic's drinking recommendation. If you find one, quote the years and give the exact URL. If you find none, give your own estimate from producer, appellation, vintage and style, and say clearly it is an estimate.
- how the wine is regarded: the producer's standing, the appellation or classification (e.g. Grand Cru, DOCG, Gran Reserva), critic recognition, rarity (small production, single vineyard), and its typical retail price in US dollars.
- product pages: 3-5 URLs of pages about this exact cuvée that show a bottle photo: online wine shops and the producer's page for this specific wine (not the producer's home page).
If a color is given, research the wine of that color (a producer may use the same name for a red and a white).
Rules: never invent sources, URLs, scores or quotes; only give URLs that appeared in your search results. Do not change the vintage you are given; if it is unknown, research the wine in general and give no window.
Current year: ${YEAR}. Be concise.`;

const LEVEL_RULES = `Level = how the wine is regarded, judged from producer reputation, appellation/classification, critic recognition, rarity and typical price together (price is only one input; a cult small-production wine can be "special" even if affordable):
- "everyday": honest, easy wine for any night (including good wines from big or well-known producers' regular ranges).
- "discovery": small or unusual producers, a rare grape or place, limited production; not famous, but a story worth telling.
- "special": renowned producer, top appellation or cru, strong critic acclaim, or very rare; wine lovers will notice.
- "collector": iconic or cult wines, top classified growths, prestige cuvées; the most sought-after names, built to age for decades.
Each wine gets exactly one level. Being small, rare or unique always counts in a wine's favour, even if it is little known; an acclaimed small producer is "special" and its note mentions the small production.
price_tier = what this bottle (this vintage, at its current age) costs when bought in Israel, converted to US dollars (3.6 ILS per USD): 1 = under $15, 2 = $15-40, 3 = $40-100, 4 = over $100. Imported wines cost more in Israel than abroad. Premium age-worthy wines gain value as they mature, so an older vintage can sit one tier above its release price.
level_note = one short sentence on why it has this level, from facts you are confident of (e.g. "Top Barolo cru from a benchmark producer."); null for "everyday".`;

const STRUCTURE_SYSTEM = `Turn the research notes into the cellar record.
- window_basis = "sourced" only when the notes quote a drinking window from a named source with a URL; then window_source = that URL. Otherwise "estimate" and window_source = null.
- If the vintage is unknown, all window years are null and window_note = "Needs vintage".
- window_from = first year it is pleasant to drink; window_to = drink-by year (after this it starts to fade).
- peak_from/peak_to = its BEST years: always give them, and keep them short, 2 to 4 years (a wine changes a lot over a decade). For wines made to drink young, the peak starts at window_from. For age-worthy wines, the peak usually starts a good way into the window.
- window_note: one short sentence on where the window comes from (e.g. "Producer recommends drinking 2024-2030." or "Estimate for young Loire Chenin.").
- color: use "rose" for rosé; "sweet" only for dessert wines. If the known details give a color, keep it: the producer may make a red and a white with the same name, so describe the wine of that color (its grapes, style and window).
- product_pages: only URLs that appear in the notes.
${LEVEL_RULES}
Current year: ${YEAR}.`;

const RATE_SYSTEM = `Rate each wine from the user's cellar from your own knowledge (no web search). Use the exact "id" given.
${LEVEL_RULES}`;

const PRICE_SYSTEM = `You estimate what one bottle of a wine costs when bought in Israel, in Israeli shekels (ILS).
Run ONE web search for this exact wine at Israeli wine shops (search in English and/or Hebrew, e.g. the producer and wine name plus "יין" or "מחיר"); you may read one page.
- If an Israeli shop sells it (or the same wine in a nearby vintage), report that shelf price in ILS and the page URL.
- Otherwise report a typical international shop price with its currency and URL, and say it is not sold in Israel.
- If you find no price at all, give your best estimate and say so.
Never invent prices or URLs. Be brief.`;

const PRICE_STRUCTURE_SYSTEM = `Turn the price notes into a record.
- price_basis = "israel" when the notes give an Israeli shop price; price_ils = that price, price_source = its URL.
- price_basis = "import_estimate" when only an international price was found: convert it to ILS (1 USD = 3.6 ILS, 1 EUR = 3.9 ILS, 1 GBP = 4.6 ILS, 1 ZAR = 0.2 ILS) and add 40% for import costs and taxes; price_source = the international URL.
- price_basis = "estimate" when no price was found; price_ils = your best estimate of the Israeli shelf price; price_source = null.
price_ils is a whole number of shekels for one 750 ml bottle.`;

const priceSchema = {
  type: "object",
  additionalProperties: false,
  required: ["price_ils", "price_basis", "price_source"],
  properties: {
    price_ils: int,
    price_basis: { type: "string", enum: ["israel", "import_estimate", "estimate"] },
    price_source: str,
  },
};

/** $ tier from an Israeli shekel price (about 3.6 ILS per USD): under $15, $15-40, $40-100, over $100. */
function tierFromIls(ils: number | null) {
  if (ils == null || !(ils > 0)) return null;
  const usd = ils / 3.6;
  return usd < 15 ? 1 : usd <= 40 ? 2 : usd <= 100 ? 3 : 4;
}

/** What the bottle costs in Israel: a dedicated search (about 1 cent), then a small structuring call. */
async function priceInIsrael(known: Wine) {
  const intro = `Wine: ${JSON.stringify({ producer: known.producer, wine_name: known.wine_name, vintage: known.vintage, region: known.region, country: known.country })}`;
  let notes = "";
  try {
    notes = await research([{ type: "text", text: intro }], PRICE_SYSTEM);
  } catch (e) {
    notes = `Search failed (${e instanceof Error ? e.message : e}). Estimate from your own knowledge.`;
  }
  const p = await askJSON(PRICE_STRUCTURE_SYSTEM, [{ type: "text", text: `${intro}\n\nNotes:\n${notes}` }], priceSchema, "low", RESEARCH_MODEL);
  return { price_estimate_ils: p.price_ils ?? null, price_basis: p.price_basis, price_source: p.price_source ?? null, price_tier: tierFromIls(p.price_ils) };
}

const PICK_SYSTEM = `You pick wines from the user's own two fridges for an occasion.
Pick up to 3 bottles, only from the list given, using their exact "id". For each, write one short line (max ~20 words) on why it fits.
Prefer bottles whose window stage is "drink_soon" or "past_peak" when they suit the occasion reasonably well, and say so ("and it's at the end of its window").
Never pick a "wait" bottle (it will clearly improve) unless nothing else fits; prefer "at_peak" for special occasions.
Each bottle has a "level" (everyday, discovery, special, collector) and a "price_tier" (1-4, $ to $$$$). For occasions where people will appreciate something special or impressive, favour "special" and "collector"; for casual occasions favour "everyday" and "discovery" and keep the special bottles for later. If fewer than 3 fit, return fewer.
When a taste profile is given (wines the user rated, newest first; Wow and Loved = loves, Not me = dislikes), lean towards bottles that match what they love and say so briefly.
Current year: ${YEAR}.`;

const KINDS = ["for_you", "rare_chance", "good_value", "worth_the_splurge"];
const wineListSchema = {
  type: "object",
  additionalProperties: false,
  required: ["choice", "picks"],
  properties: {
    choice: { type: "string" },
    picks: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["wine", "price", "kind", "why", "price_note"],
        properties: {
          wine: { type: "string" },
          price: str,
          kind: { type: "string", enum: KINDS },
          why: { type: "string" },
          price_note: str,
        },
      },
    },
  },
};

const WINE_LIST_SYSTEM = `You are the user's personal sommelier at a restaurant. You get photos of the wine list and/or a few wine names, and the user's taste: wines they rated (Wow and Loved = what they love, Okay = fine, Not me = dislike), newest first. Recent ratings count more, because taste changes over the years.
Choose 3 or 4 wines that are ON THIS LIST, written as on the list (producer, wine, vintage if shown). Give each a "kind":
- for_you: the safest match to their taste.
- rare_chance: something special or unusual that is hard to find in shops, from a famous or tiny producer, an old vintage, a rare grape or place. An opportunity to try something unique. Include one whenever the list has such a wine, even if it costs more.
- good_value: a low restaurant markup or a wine that drinks above its price.
- worth_the_splurge: expensive, but genuinely worth it for this user.
"why": 1-2 short sentences in plain words, linked to wines they loved when you can ("like the Mosse Chenin you loved"). If something rare is on the list, say what makes it rare.
"price": the price as printed (with currency, bottle or glass). null if not shown.
"price_note": compare with the typical shop price as an estimate, e.g. "About 3x its shop price (~₪90), a usual markup" or "Only ~2x shop price, a fair deal". Restaurants usually charge 2.5-3.5x. Say "about"; never invent exact figures. null if you cannot judge.
Order the picks best first. "choice": one decisive sentence naming the single wine you would order and why, e.g. "Order the Mosse: closest to what you love, and fairly priced." Always commit to one.
If only a few wines are given (for example 2-4 typed names), compare all of them and still name one.
The user lives in Israel and pays in shekels at home; follow the currency on the list. If there is food or an occasion, respect it. Never pick something not on the list.`;

const tasteSchema = {
  type: "object",
  additionalProperties: false,
  required: ["portrait", "keeps_loving", "lately", "change", "try_next"],
  properties: {
    portrait: { type: "string" },
    keeps_loving: { type: "array", items: { type: "string" } },
    lately: str,
    change: str,
    try_next: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["wine", "why"],
        properties: { wine: { type: "string" }, why: { type: "string" } },
      },
    },
  },
};

const TASTE_SYSTEM = `You are an experienced sommelier describing one person's wine taste from the wines they rated (Wow and Loved = loves, Okay = fine, Not me = dislike). Each wine has the year they had it. Write warmly and plainly, no jargon without a word of explanation, and be brief.
How to read the data, like a good sommelier:
- Look at style, not just labels: acidity (crisp/fresh vs soft), body (light vs full), oak (none, some, a lot), aromatic vs neutral, fruit vs earth/mineral, tannin for reds, bubbles. Infer these from grape, region and producer.
- What someone drinks follows where they travelled and what was on offer. A year full of South African wines can mean a trip, not a new love. Say so when it looks like that.
- Many ratings are imported and almost all are positive, so dislikes are thin. Don't invent dislikes; mention one only if the Okay/Not me wines share a clear trait.
- Time: compare the last ~2 years with earlier years.
  - "keeps_loving": 2-4 short lines on styles they love in BOTH periods (their core).
  - "lately": one or two sentences on what they've been trying more of recently. Default to "exploring" or "trying more": trying new things doesn't mean they love the old things less.
  - "change": only when the evidence is real (older favourite styles now rated lower or clearly dropped AND new styles rated higher, across several wines). Otherwise null. Never conclude that taste developed from volume alone.
- "portrait": 2-3 sentences, the person's taste in a nutshell.
- "try_next": 3 specific suggestions (a style, grape+region, or a producer's wine), each with a one-line why linked to wines they loved. Mix one safe bet and at least one discovery.
Use the wine names they rated when it helps ("like the Mosse La Joute").`;

// ---------- Claude calls ----------

type Block = Anthropic.Beta.BetaContentBlockParam;

/** Structured JSON answer (no tools). */
async function askJSON(
  system: string, content: Block[], schema: Record<string, unknown>, effort: "low" | "medium" = "medium", model = MODEL,
) {
  // Haiku has no server-side fallback, so only the Sonnet calls ask for one.
  const fallback = model.includes("haiku") ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };
  const response = await anthropic.beta.messages.create({
    model,
    max_tokens: 16000,
    ...fallback,
    system,
    output_config: { effort, format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined this request.");
  if (response.stop_reason === "max_tokens") throw new Error("Claude's answer was cut off. Try again.");
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No answer from Claude.");
  return JSON.parse(text.text);
}

/** Free-text research with web search + web fetch. Returns the notes as plain text. */
async function research(content: Block[], system = RESEARCH_SYSTEM): Promise<string> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content }];
  let notes = "";
  for (let i = 0; i < 4; i++) {
    const response = await anthropic.beta.messages.create({
      model: RESEARCH_MODEL,
      max_tokens: 16000,
      system,
      output_config: { effort: "low" },
      tools: [
        // One search per bottle: each search costs about 1 cent, the biggest part of the bill.
        { type: "web_search_20250305", name: "web_search", max_uses: 1 },
        { type: "web_fetch_20250910", name: "web_fetch", max_uses: 1, max_content_tokens: 4000 },
      ],
      messages,
    });
    for (const b of response.content) if (b.type === "text") notes += b.text;
    if (response.stop_reason === "refusal") throw new Error("Claude declined this request.");
    if (response.stop_reason !== "pause_turn") break;
    // Server-side search loop paused: send the response back unchanged to resume.
    messages.push({ role: "assistant", content: response.content as unknown as Block[] });
  }
  return notes;
}

type Wine = Record<string, unknown> & { vintage?: number | null };

/** Research one wine on the web and return full details (vintage is never changed). */
async function lookUp(known: Wine, image?: { data: string; media_type: string }, sb?: SupabaseClient, userId?: string, fresh = false) {
  // Free shortcut: you already have this exact wine, color and vintage, so reuse what was found then.
  // Skipped when you ask to look a wine up again.
  if (!fresh && sb && known.producer && known.wine_name && known.vintage != null) {
    const { data } = await sb.from("wines")
      .select("producer, wine_name, color, region, appellation, country, grapes, description, window_from, window_to, peak_from, peak_to, window_basis, window_note, window_source, stock_photo_path, level, price_tier, level_note, price_estimate_ils, price_basis, price_source")
      .ilike("producer", String(known.producer)).ilike("wine_name", String(known.wine_name)).eq("vintage", known.vintage)
      .not("window_to", "is", null).limit(5);
    const same = (data ?? []).find((d) => !known.color || d.color === known.color);
    if (same) return { ...same, vintage: known.vintage };
  }

  const intro = `Known from the label:\n${JSON.stringify(known, null, 2)}\nVintage: ${known.vintage ?? "unknown (do not guess)"}`;
  const content: Block[] = image
    ? [
        { type: "image", source: { type: "base64", media_type: image.media_type as "image/jpeg", data: image.data } },
        { type: "text", text: `${intro}\n(The photo may show several bottles; this is the one described above.)` },
      ]
    : [{ type: "text", text: intro }];

  let notes = "";
  const pricePromise = priceInIsrael(known).catch((e) => { console.error("price failed", e); return null; });
  try {
    notes = await research(content);
  } catch (e) {
    console.error("research failed", e);
    notes = `Web research was not available (${e instanceof Error ? e.message : e}). Fill in from your own knowledge and mark the window as an estimate.`;
  }

  const details = await askJSON(
    STRUCTURE_SYSTEM,
    [{ type: "text", text: `${intro}\n\nResearch notes:\n${notes}` }],
    detailsSchema,
    "low",
    RESEARCH_MODEL,
  );

  if (known.vintage == null) {
    Object.assign(details, {
      window_from: null, window_to: null, peak_from: null, peak_to: null,
      window_note: "Needs vintage", window_basis: "estimate", window_source: null,
    });
  }

  let stock_photo_path: string | null = null;
  if (sb && userId) stock_photo_path = await saveBottlePhoto(details.product_pages ?? [], details, sb, userId);
  delete details.product_pages;

  const price = await pricePromise;
  if (price) Object.assign(details, price);
  return { ...details, vintage: known.vintage ?? null, stock_photo_path };
}

// ---------- bottle photo from product pages ----------

const pickPhotoSchema = {
  type: "object",
  additionalProperties: false,
  required: ["best", "reason"],
  properties: { best: { anyOf: [{ type: "integer" }, { type: "null" }] }, reason: { type: "string" } },
};

function toBase64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Image URLs on a product page: og/twitter image first, then likely product images. */
function imageCandidates(html: string, page: string): string[] {
  const out: string[] = [];
  const add = (u?: string) => {
    if (!u || u.startsWith("data:")) return;
    try { out.push(new URL(u.replace(/&amp;/g, "&"), page).toString()); } catch { /* bad URL */ }
  };
  for (const re of [
    /<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url)?|twitter:image)["'][^>]+content=["']([^"']+)["']/gi,
    /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/gi,
  ]) for (const m of html.matchAll(re)) add(m[1]);
  for (const m of html.matchAll(/<img[^>]+(?:data-src|src)=["']([^"']+\.(?:jpe?g|png|webp)[^"']*)["'][^>]*>/gi)) {
    if (/product|bottle|wine|vin|packshot|catalog|media/i.test(m[0]) && !/logo|icon|sprite|banner|flag/i.test(m[0])) add(m[1]);
  }
  return [...new Set(out)].slice(0, 4);
}

/** Finds candidate bottle images, lets Claude pick the one that really shows this wine's bottle, stores it. */
async function saveBottlePhoto(pages: string[], wine: Record<string, unknown>, sb: SupabaseClient, userId: string): Promise<string | null> {
  const images: { bytes: Uint8Array; type: string }[] = [];
  const seen = new Set<string>();
  await Promise.all(pages.slice(0, 5).map(async (page) => {
    try {
      const res = await fetch(page, { headers: { "User-Agent": "Mozilla/5.0 (cellar app)" }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) return;
      const html = (await res.text()).slice(0, 600_000);
      for (const url of imageCandidates(html, page)) {
        if (seen.has(url) || images.length >= 5) continue;
        seen.add(url);
        try {
          const img = await fetch(url, { signal: AbortSignal.timeout(8000) });
          const type = (img.headers.get("content-type") ?? "").split(";")[0];
          if (!img.ok || !["image/jpeg", "image/png", "image/webp"].includes(type)) continue;
          const bytes = new Uint8Array(await img.arrayBuffer());
          if (bytes.length < 8000 || bytes.length > 4_000_000) continue;
          images.push({ bytes, type });
        } catch { /* skip image */ }
      }
    } catch (e) {
      console.error("page failed", page, e);
    }
  }));
  if (images.length === 0) return null;

  const content: Block[] = [];
  images.forEach((im, i) => {
    content.push({ type: "text", text: `Image ${i}:` });
    content.push({ type: "image", source: { type: "base64", media_type: im.type as "image/jpeg", data: toBase64(im.bytes) } });
  });
  content.push({
    type: "text",
    text: `Wine: ${JSON.stringify({ producer: wine.producer, wine_name: wine.wine_name, color: wine.color })}
Which image is a clear product photo of a bottle of THIS wine (same producer and cuvée, label visible)? A different vintage is fine. Reject logos, estate or vineyard photos, people, several different wines, and other cuvées from the same producer. Answer with its number, or null if none qualifies.`,
  });
  let best: number | null = null;
  try {
    const r = await askJSON("You check product photos for a wine cellar app. Be strict.", content, pickPhotoSchema, "low", PHOTO_MODEL);
    best = typeof r.best === "number" && r.best >= 0 && r.best < images.length ? r.best : null;
    console.log("photo pick", r);
  } catch (e) {
    console.error("photo check failed", e);
  }
  if (best == null) return null;

  const im = images[best];
  const ext = im.type === "image/png" ? "png" : im.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/bottle-${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from("labels").upload(path, im.bytes, { contentType: im.type });
  if (error) { console.error("upload failed", error); return null; }
  return path;
}

// ---------- handler ----------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!Deno.env.get("ANTHROPIC_API_KEY")) {
    return json({ error: "ANTHROPIC_API_KEY secret is missing in Supabase Edge Functions > Secrets." }, 500);
  }

  // Only the signed-in owner may use this function. The client carries the user's
  // token, so storage uploads are checked by the same security rules as the app.
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userError } = await sb.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "Please sign in again." }, 401);
  const userId = userData.user.id;

  try {
    const body = await req.json();

    if (body.action === "read_labels") {
      const media_type = ["image/jpeg", "image/png", "image/webp"].includes(body.media_type) ? body.media_type : "image/jpeg";
      const image = { data: String(body.image_base64), media_type };
      const size = body.width && body.height ? `This image is ${body.width} x ${body.height} pixels. ` : "";
      const { bottles } = await askJSON(
        LABELS_SYSTEM,
        [
          { type: "image", source: { type: "base64", media_type, data: image.data } },
          { type: "text", text: `${size}Read every wine label in this photo.` },
        ],
        labelsSchema,
        "low",
      );
      const wines = await Promise.all(
        (bottles as Wine[]).slice(0, 8).map(async (b) => {
          const { position, label_text, box, ...known } = b;
          const details = await lookUp(known, image, sb, userId);
          return { ...details, position, label_text, box, missing: known.vintage == null ? ["vintage"] : [] };
        }),
      );
      return json({ wines });
    }

    if (body.action === "research") {
      const w = body.wine ?? {};
      const known: Wine = {
        producer: w.producer ?? null, wine_name: w.wine_name ?? null, vintage: w.vintage ?? null,
        region: w.region ?? null, appellation: w.appellation ?? null, country: w.country ?? null,
        color: w.color ?? null,
      };
      return json({ wine: await lookUp(known, undefined, body.want_photo ? sb : undefined, userId, !!body.fresh) });
    }

    if (body.action === "price") {
      const w = body.wine ?? {};
      return json({ price: await priceInIsrael({ producer: w.producer ?? null, wine_name: w.wine_name ?? null, vintage: w.vintage ?? null, region: w.region ?? null, country: w.country ?? null }) });
    }

    if (body.action === "rate") {
      const bottles = (body.bottles ?? []).slice(0, 60);
      if (bottles.length === 0) return json({ ratings: [] });
      const result = await askJSON(
        RATE_SYSTEM,
        [{ type: "text", text: JSON.stringify(bottles) }],
        rateSchema,
        "low",
        RESEARCH_MODEL,
      );
      const ids = new Set(bottles.map((b: { id: string }) => b.id));
      return json({ ratings: (result.ratings ?? []).filter((r: { id: string }) => ids.has(r.id)) });
    }

    if (body.action === "pick") {
      const bottles = (body.bottles ?? []).slice(0, 300);
      if (bottles.length === 0) return json({ picks: [] });
      const result = await askJSON(
        PICK_SYSTEM,
        [{ type: "text", text: `Occasion: ${String(body.occasion ?? "").slice(0, 300)}\n\nBottles in my fridges:\n${JSON.stringify(bottles)}${body.taste ? `\n\nMy taste (rated wines, newest first):\n${JSON.stringify(body.taste).slice(0, 12000)}` : ""}` }],
        pickSchema,
      );
      const ids = new Set(bottles.map((b: { id: string }) => b.id));
      return json({ picks: (result.picks ?? []).filter((p: { id: string }) => ids.has(p.id)).slice(0, 3) });
    }

    if (body.action === "taste") {
      const taste = (body.taste ?? []).slice(0, 250);
      if (taste.length < 5) return json({ error: "Rate a few more wines first." }, 400);
      const result = await askJSON(TASTE_SYSTEM, [{ type: "text", text: `Current year: ${YEAR}.\nMy rated wines, newest first:\n${JSON.stringify(taste).slice(0, 30000)}` }], tasteSchema, "low");
      return json(result);
    }

    if (body.action === "wine_list") {
      const images: string[] = (body.images ?? []).slice(0, 4).map(String);
      const text = String(body.text ?? "").slice(0, 2000);
      if (images.length === 0 && !text.trim()) return json({ picks: [] });
      const content: Block[] = [];
      images.forEach((data, i) => {
        content.push({ type: "text", text: `Wine list photo ${i + 1}:` });
        content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } });
      });
      content.push({
        type: "text",
        text: `${text.trim() ? `Wines on the list (typed):\n${text}\n\n` : ""}${body.occasion ? `Food or occasion: ${String(body.occasion).slice(0, 300)}\n\n` : ""}My taste (rated wines, newest first):\n${JSON.stringify(body.taste ?? []).slice(0, 12000)}\n\nCurrent year: ${YEAR}.`,
      });
      const result = await askJSON(WINE_LIST_SYSTEM, content, wineListSchema, "low");
      return json({ choice: result.choice ?? null, picks: (result.picks ?? []).slice(0, 4) });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
