// Supabase Edge Function "wine-ai".
// The only place the Claude API key is used. The browser never sees it.
//
// Actions (POST JSON body):
//   { action: "read_labels", image_base64, media_type }   -> { wines: [...] }
//   { action: "estimate", wine: {...} }                    -> { wine: {...} }
//   { action: "pick", occasion, bottles: [...] }           -> { picks: [{ id, reason }] }

import Anthropic from "npm:@anthropic-ai/sdk@1.19.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const MODEL = "claude-opus-5-5";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

const anthropic = new Anthropic({ apiKey: Deno.env.get("ANTHROPIC_API_KEY") });

// ---------- JSON schemas for structured output ----------

// anyOf (not type arrays) for nullable fields: anyOf is in the documented
// structured-output schema subset.
const nullableString = { anyOf: [{ type: "string" }, { type: "null" }] };
const nullableInt = { anyOf: [{ type: "integer" }, { type: "null" }] };

const wineDetailsProps = {
  producer: nullableString,
  wine_name: nullableString,
  vintage: nullableInt,
  color: { anyOf: [{ type: "string", enum: ["red", "white", "rose", "orange", "sparkling", "sweet"] }, { type: "null" }] },
  region: nullableString,
  appellation: nullableString,
  country: nullableString,
  grapes: { type: "array", items: { type: "string" } },
  description: nullableString,
  window_from: nullableInt,
  window_to: nullableInt,
  peak_from: nullableInt,
  peak_to: nullableInt,
  window_note: nullableString,
};
const wineDetailsRequired = Object.keys(wineDetailsProps);

const readLabelsSchema = {
  type: "object",
  additionalProperties: false,
  required: ["wines"],
  properties: {
    wines: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [...wineDetailsRequired, "position", "missing", "label_text"],
        properties: {
          ...wineDetailsProps,
          position: { type: "string" },
          missing: { type: "array", items: { type: "string", enum: ["producer", "wine_name", "vintage", "color", "grapes", "region"] } },
          label_text: { type: "string" },
        },
      },
    },
  },
};

const estimateSchema = {
  type: "object",
  additionalProperties: false,
  required: wineDetailsRequired,
  properties: wineDetailsProps,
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

// ---------- Prompts ----------

const WINDOW_RULES = `Drinking window rules:
- window_from / window_to are calendar years when the wine is enjoyable; peak_from / peak_to is the best stretch inside it.
- Base them on producer, appellation, vintage, grape and style. These are estimates: say in window_note (one short sentence) what they are based on, e.g. "Typical for young Loire Chenin; estimate."
- Do not invent critic scores, sources or quotes. If you are unsure, give a wider window and say so in window_note.
- If the vintage is unknown, set all four window years to null and window_note to "Needs vintage".
- description: 1-2 sentences on style and what to expect in the glass. No marketing language.`;

const READ_SYSTEM = `You read wine labels from photos for a personal cellar app.
The photo may show one bottle or a whole fridge shelf with several bottles. Return one entry per distinct bottle you can see a label on, in order left to right (or top to bottom), and describe where it is in "position" (e.g. "2nd from left").

Hard rule: never guess a field that is not readable on the label or certain from the producer's well-known single-wine identity. If the vintage is not visible, vintage = null and add "vintage" to "missing". If grapes are not printed and the wine is a blend or an appellation that allows several grapes, leave grapes empty and add "grapes" to "missing". Same for producer, wine_name, color, region.
"label_text" = the main words you can actually read on the label, verbatim.
Color: use "rose" for rosé. Use "sweet" only for dessert wines.

${WINDOW_RULES}

Current year: ${new Date().getFullYear()}.`;

const ESTIMATE_SYSTEM = `You fill in a drinking window and a short description for one wine in a personal cellar app. Keep every identifying field exactly as given (producer, wine_name, vintage, color, region, appellation, country, grapes) unless it is null and you are certain of the value; otherwise leave it as given.

${WINDOW_RULES}

Current year: ${new Date().getFullYear()}.`;

const PICK_SYSTEM = `You pick wines from the user's own two fridges for an occasion.
Pick up to 3 bottles, only from the list given, using their exact "id". For each, write one short line (max ~20 words) on why it fits the occasion.
Prefer bottles whose window stage is "drink_soon" or "past_peak" when they suit the occasion reasonably well, and say so in the reason ("and it's at the end of its window").
Never pick a bottle marked "too_young" unless nothing else fits. If fewer than 3 fit, return fewer.
Current year: ${new Date().getFullYear()}.`;

// ---------- Claude call ----------

async function ask(system: string, content: Anthropic.Beta.BetaContentBlockParam[], schema: Record<string, unknown>) {
  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: { effort: "medium", format: { type: "json_schema", schema } },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined this request.");
  if (response.stop_reason === "max_tokens") throw new Error("Claude's answer was cut off. Try again.");
  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No answer from Claude.");
  return JSON.parse(text.text);
}

// ---------- Handler ----------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  // Only the signed-in owner may use this function.
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "Please sign in again." }, 401);

  try {
    const body = await req.json();

    if (body.action === "read_labels") {
      const mediaType = ["image/jpeg", "image/png", "image/webp"].includes(body.media_type) ? body.media_type : "image/jpeg";
      const result = await ask(
        READ_SYSTEM,
        [
          { type: "image", source: { type: "base64", media_type: mediaType, data: body.image_base64 } },
          { type: "text", text: "Identify every wine bottle in this photo." },
        ],
        readLabelsSchema,
      );
      return json(result);
    }

    if (body.action === "estimate") {
      const result = await ask(
        ESTIMATE_SYSTEM,
        [{ type: "text", text: `Wine:\n${JSON.stringify(body.wine, null, 2)}` }],
        estimateSchema,
      );
      return json({ wine: result });
    }

    if (body.action === "pick") {
      const bottles = (body.bottles ?? []).slice(0, 300);
      if (bottles.length === 0) return json({ picks: [] });
      const result = await ask(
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
