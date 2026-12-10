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
//   { action: "pick", occasion, bottles: [...] } -> { picks: [{ id, reason }] }

import Anthropic from "npm:@anthropic-ai/sdk@1.19.0";
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.120.0";

const MODEL = "claude-opus-5-5";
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
        required: ["position", "label_text", "producer", "wine_name", "vintage", "region"],
        properties: {
          position: { type: "string" },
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
"label_text" = the main words you can read on the label, verbatim.`;

const RESEARCH_SYSTEM = `You are a wine researcher filling in a cellar record for one bottle. Use web search to identify the exact wine (producer + cuvée) and find what the label does not show.
Find and report:
- producer, wine name, color/style, region, appellation, country
- grapes: the actual varieties for this cuvée (from the producer, importer or a retailer tech sheet). If only the appellation rules are known, give the typical varieties and say so.
- a 1-2 sentence description of the style
- drinking window for this vintage: look for the producer's, an importer's, a retailer's or a critic's drinking recommendation. If you find one, quote the years and give the exact URL. If you find none, give your own estimate from producer, appellation, vintage and style, and say clearly it is an estimate.
- product pages: 1-3 URLs of pages about this exact wine (producer site first, then retailers) that are likely to show a clean bottle photo.
Rules: never invent sources, URLs, scores or quotes; only give URLs that appeared in your search results. Do not change the vintage you are given; if it is unknown, research the wine in general and give no window.
Current year: ${YEAR}. Be concise.`;

const STRUCTURE_SYSTEM = `Turn the research notes into the cellar record.
- window_basis = "sourced" only when the notes quote a drinking window from a named source with a URL; then window_source = that URL. Otherwise "estimate" and window_source = null.
- If the vintage is unknown, all window years are null and window_note = "Needs vintage".
- window_note: one short sentence on where the window comes from (e.g. "Producer recommends drinking 2024-2030." or "Estimate for young Loire Chenin.").
- color: use "rose" for rosé; "sweet" only for dessert wines.
- product_pages: only URLs that appear in the notes.
Current year: ${YEAR}.`;

const PICK_SYSTEM = `You pick wines from the user's own two fridges for an occasion.
Pick up to 3 bottles, only from the list given, using their exact "id". For each, write one short line (max ~20 words) on why it fits.
Prefer bottles whose window stage is "drink_soon" or "past_peak" when they suit the occasion reasonably well, and say so ("and it's at the end of its window").
Never pick a "too_young" bottle unless nothing else fits. If fewer than 3 fit, return fewer.
Current year: ${YEAR}.`;

// ---------- Claude calls ----------

type Block = Anthropic.Beta.BetaContentBlockParam;

/** Structured JSON answer (no tools). */
async function askJSON(system: string, content: Block[], schema: Record<string, unknown>, effort: "low" | "medium" = "medium") {
  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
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
async function research(content: Block[]): Promise<string> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content }];
  let notes = "";
  for (let i = 0; i < 4; i++) {
    const response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: RESEARCH_SYSTEM,
      output_config: { effort: "low" },
      tools: [
        { type: "web_search_20260318", name: "web_search", max_uses: 5 },
        { type: "web_fetch_20260318", name: "web_fetch", max_uses: 3 },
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
async function lookUp(known: Wine, image?: { data: string; media_type: string }, sb?: SupabaseClient, userId?: string) {
  const intro = `Known from the label:\n${JSON.stringify(known, null, 2)}\nVintage: ${known.vintage ?? "unknown (do not guess)"}`;
  const content: Block[] = image
    ? [
        { type: "image", source: { type: "base64", media_type: image.media_type as "image/jpeg", data: image.data } },
        { type: "text", text: `${intro}\n(The photo may show several bottles; this is the one described above.)` },
      ]
    : [{ type: "text", text: intro }];

  let notes = "";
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
  );

  if (known.vintage == null) {
    Object.assign(details, {
      window_from: null, window_to: null, peak_from: null, peak_to: null,
      window_note: "Needs vintage", window_basis: "estimate", window_source: null,
    });
  }

  let stock_photo_path: string | null = null;
  if (sb && userId) stock_photo_path = await saveBottlePhoto(details.product_pages ?? [], sb, userId);
  delete details.product_pages;

  return { ...details, vintage: known.vintage ?? null, stock_photo_path };
}

// ---------- bottle photo from a product page ----------

async function saveBottlePhoto(pages: string[], sb: SupabaseClient, userId: string): Promise<string | null> {
  for (const page of pages.slice(0, 3)) {
    try {
      const res = await fetch(page, { headers: { "User-Agent": "Mozilla/5.0 (cellar app)" }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) continue;
      const html = (await res.text()).slice(0, 400_000);
      const m =
        html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
        html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
      if (!m) continue;
      const imgUrl = new URL(m[1].replace(/&amp;/g, "&"), page).toString();
      const img = await fetch(imgUrl, { signal: AbortSignal.timeout(8000) });
      const type = img.headers.get("content-type") ?? "";
      if (!img.ok || !type.startsWith("image/")) continue;
      const bytes = new Uint8Array(await img.arrayBuffer());
      if (bytes.length < 3000 || bytes.length > 5_000_000) continue;
      const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
      const path = `${userId}/bottle-${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from("labels").upload(path, bytes, { contentType: type });
      if (!error) return path;
      console.error("upload failed", error);
    } catch (e) {
      console.error("bottle photo failed for", page, e);
    }
  }
  return null;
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
      const { bottles } = await askJSON(
        LABELS_SYSTEM,
        [
          { type: "image", source: { type: "base64", media_type, data: image.data } },
          { type: "text", text: "Read every wine label in this photo." },
        ],
        labelsSchema,
        "low",
      );
      const wines = await Promise.all(
        (bottles as Wine[]).slice(0, 8).map(async (b) => {
          const { position, label_text, ...known } = b;
          const details = await lookUp(known, image, sb, userId);
          return { ...details, position, label_text, missing: known.vintage == null ? ["vintage"] : [] };
        }),
      );
      return json({ wines });
    }

    if (body.action === "research") {
      const w = body.wine ?? {};
      const known: Wine = {
        producer: w.producer ?? null, wine_name: w.wine_name ?? null, vintage: w.vintage ?? null,
        region: w.region ?? null, appellation: w.appellation ?? null, country: w.country ?? null,
      };
      return json({ wine: await lookUp(known, undefined, body.want_photo ? sb : undefined, userId) });
    }

    if (body.action === "pick") {
      const bottles = (body.bottles ?? []).slice(0, 300);
      if (bottles.length === 0) return json({ picks: [] });
      const result = await askJSON(
        PICK_SYSTEM,
        [{ type: "text", text: `Occasion: ${String(body.occasion ?? "").slice(0, 300)}\n\nBottles in my fridges:\n${JSON.stringify(bottles)}` }],
        pickSchema,
      );
      const ids = new Set(bottles.map((b: { id: string }) => b.id));
      return json({ picks: (result.picks ?? []).filter((p: { id: string }) => ids.has(p.id)).slice(0, 3) });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
