export type Color = "red" | "white" | "rose" | "orange" | "sparkling" | "sweet";
/** Turn off to hide levels (the $ badge stays). */
export const SHOW_LEVELS = true;

export type Level = "everyday" | "discovery" | "special" | "collector";

/** How a wine is regarded, from everyday to collector. Never "cheap". */
export const LEVEL_INFO: Record<Level, { label: string; icon: string; meaning: string }> = {
  everyday: { label: "Everyday", icon: "🍷", meaning: "Honest, easy wine for any night." },
  discovery: { label: "Discovery", icon: "💡", meaning: "Small, unusual or limited; not famous, but a story worth telling." },
  special: { label: "Special", icon: "✨", meaning: "Renowned producer, top appellation or critic acclaim, or very rare; people will notice." },
  collector: { label: "Collector", icon: "💎", meaning: "Iconic or cult wine, among the most sought-after, built to age." },
};
export const LEVEL_ORDER: Level[] = ["everyday", "discovery", "special", "collector"];

/** Typical shop price: 1 = under $15, 2 = $15-40, 3 = $40-100, 4 = over $100. */
export const PRICE_TIER_LABEL: Record<number, string> = { 1: "under $15", 2: "$15–40", 3: "$40–100", 4: "over $100" };
/** Prices you type are in Israeli shekels; about 3.6 shekels to the dollar (approximate). */
export const SHEKELS_PER_DOLLAR = 3.6;
/** $ tier from the price you paid, in shekels. */
export function tierFromPaid(shekels: number | null): number | null {
  if (shekels == null || !(shekels > 0)) return null;
  const usd = shekels / SHEKELS_PER_DOLLAR;
  return usd < 15 ? 1 : usd <= 40 ? 2 : usd <= 100 ? 3 : 4;
}
/** Price fields from a lookup; your own Price paid always sets the $ badge. */
export function pricePatch(w: Pick<Wine, "price_paid">, est: Partial<Wine>): Partial<Wine> {
  if (est.price_basis == null && est.price_tier == null) return {};
  return {
    price_estimate_ils: est.price_estimate_ils ?? null, price_basis: est.price_basis ?? null, price_source: est.price_source ?? null,
    price_tier: tierFromPaid(w.price_paid) ?? est.price_tier ?? null,
  };
}
export const dollars = (t: number | null | undefined) => (t ? "$".repeat(t) : null);

export type Status = "short_term" | "long_term" | "drunk" | "tasted";

export interface Wine {
  id: string;
  created_at?: string;
  producer: string | null;
  wine_name: string | null;
  vintage: number | null;
  color: Color | null;
  region: string | null;
  appellation: string | null;
  country: string | null;
  grapes: string[];
  description: string | null;
  window_from: number | null;
  window_to: number | null;
  peak_from: number | null;
  peak_to: number | null;
  window_basis: "sourced" | "estimate" | "manual";
  window_note: string | null;
  window_source: string | null;
  level: Level | null;
  price_tier: number | null;
  level_note: string | null;
  price_estimate_ils: number | null;
  price_basis: "israel" | "import_estimate" | "estimate" | null;
  price_source: string | null;
  status: Status;
  photo_path: string | null;
  stock_photo_path: string | null;
  added_date: string | null;
  price_paid: number | null;
  where_bought: string | null;
  rating: number | null;
  note: string | null;
  consumed_date: string | null;
  consumed_where: string | null;
}

export type NewWine = Omit<Wine, "id">;

/** What Claude returns for each bottle it finds in a photo. */
export interface LabelResult {
  producer: string | null;
  wine_name: string | null;
  vintage: number | null;
  color: Color | null;
  region: string | null;
  appellation: string | null;
  country: string | null;
  grapes: string[];
  description: string | null;
  window_from: number | null;
  window_to: number | null;
  peak_from: number | null;
  peak_to: number | null;
  window_basis: "sourced" | "estimate";
  window_note: string | null;
  window_source: string | null;
  stock_photo_path: string | null;
  level?: Level | null;
  price_tier?: number | null;
  level_note?: string | null;
  price_estimate_ils?: number | null;
  price_basis?: Wine["price_basis"];
  price_source?: string | null;
  position: string;
  box: { x: number; y: number; width: number; height: number } | null;
  missing: string[];
  label_text: string;
}

export const COLOR_LABEL: Record<Color, string> = {
  red: "Red",
  white: "White",
  rose: "Rosé",
  orange: "Orange",
  sparkling: "Sparkling",
  sweet: "Sweet",
};

export const STATUS_LABEL: Record<Status, string> = {
  short_term: "Short-term fridge",
  long_term: "Long-term fridge",
  drunk: "Drunk",
  tasted: "Tasted elsewhere",
};

export function emptyWine(): NewWine {
  return {
    producer: null, wine_name: null, vintage: null, color: null, region: null, appellation: null,
    country: null, grapes: [], description: null, window_from: null, window_to: null, peak_from: null,
    peak_to: null, window_basis: "estimate", window_note: null, window_source: null, level: null, price_tier: null, level_note: null, price_estimate_ils: null, price_basis: null, price_source: null, status: "short_term", photo_path: null, stock_photo_path: null,
    added_date: new Date().toISOString().slice(0, 10), price_paid: null, where_bought: null, rating: null,
    note: null, consumed_date: null, consumed_where: null,
  };
}

export function wineTitle(w: Pick<Wine, "producer" | "wine_name">) {
  return [w.producer, w.wine_name].filter(Boolean).join(", ") || "Unnamed wine";
}
