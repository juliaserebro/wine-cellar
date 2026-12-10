export type Color = "red" | "white" | "rose" | "orange" | "sparkling" | "sweet";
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
    peak_to: null, window_basis: "estimate", window_note: null, window_source: null, status: "short_term", photo_path: null, stock_photo_path: null,
    added_date: new Date().toISOString().slice(0, 10), price_paid: null, where_bought: null, rating: null,
    note: null, consumed_date: null, consumed_where: null,
  };
}

export function wineTitle(w: Pick<Wine, "producer" | "wine_name">) {
  return [w.producer, w.wine_name].filter(Boolean).join(", ") || "Unnamed wine";
}
