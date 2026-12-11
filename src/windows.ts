import type { Wine } from "./types";

export type Stage = "wait" | "at_peak" | "drink_soon" | "past_peak" | "unknown";

// Colours follow urgency: red = open it (Past peak, Drink soon), green = go, at its best (At peak), orange = not yet (Best to wait). `tint` is the pill background; Past peak is a solid red pill so it stands apart from Drink soon.
export const STAGE_INFO: Record<Stage, { label: string; color: string; tint: string; text?: string; urgency: number; meaning: string }> = {
  past_peak:  { label: "Past peak",    color: "#8e1b12", tint: "#8e1b12", text: "#ffffff", urgency: 0, meaning: "Past its drink-by year and may be fading. Open it now, or accept it may disappoint." },
  drink_soon: { label: "Drink soon",   color: "#b42318", tint: "#fbe1df", urgency: 1, meaning: "Its best years are over but it's still good. Open it before the drink-by year." },
  at_peak:    { label: "At peak",      color: "#2e6b34", tint: "#e3efe2", urgency: 2, meaning: "In its best few years. Open it, ideally for something good." },
  wait:       { label: "Best to wait", color: "#b25e09", tint: "#fdebd3", urgency: 3, meaning: "You can drink it, but it will clearly get better. Keep it." },
  unknown:    { label: "Needs info",   color: "#6f675f", tint: "#e8e2d8", urgency: 4, meaning: "No drinking window yet, usually because the vintage is missing." },
};

export const STAGE_ORDER: Stage[] = ["wait", "at_peak", "drink_soon", "past_peak"];

/** Stages shown on the home screen, most urgent first. */
export const HOME_STAGES: Stage[] = ["past_peak", "drink_soon", "at_peak"];

/** The wine's best years. Without a stored peak: a 3-year stretch about a third into the window. */
export function peakOf(w: Pick<Wine, "window_from" | "window_to" | "peak_from" | "peak_to" | "vintage">) {
  if (w.peak_from != null && w.peak_to != null) return { from: w.peak_from, to: w.peak_to };
  const to = w.window_to ?? 0;
  const from = w.window_from ?? w.vintage ?? to - 3;
  const pf = from + Math.round((to - from) * 0.3);
  return { from: pf, to: Math.min(pf + 2, to) };
}

/**
 * Where a wine is this calendar year:
 * - Best to wait: before its best years
 * - At peak: in its best years (2-4 years)
 * - Drink soon: best years over (or the last year of the window), still good until the drink-by year
 * - Past peak: after the drink-by year
 */
export function stageOf(w: Pick<Wine, "window_from" | "window_to" | "peak_from" | "peak_to" | "vintage">, year = new Date().getFullYear()): Stage {
  const to = w.window_to;
  if (to == null) return "unknown";
  if (year > to) return "past_peak";
  const peak = peakOf(w);
  if (year < peak.from) return "wait";
  if (year <= peak.to && year < to) return "at_peak";
  return "drink_soon";
}

export function windowText(w: Pick<Wine, "window_from" | "window_to" | "window_basis" | "peak_from" | "peak_to" | "vintage">) {
  const basis = w.window_basis === "manual" ? "your setting" : w.window_basis === "sourced" ? "sourced" : "estimate";
  if (w.window_to == null && w.window_from == null) return "No window yet";
  const range = w.window_from ? `${w.window_from}–${w.window_to ?? "?"}` : `until ${w.window_to}`;
  if (w.window_to == null) return `${range} · ${basis}`;
  const p = peakOf(w);
  const best = p.from === p.to ? `best ${p.from}` : `best ${p.from}–${p.to}`;
  return `${range} · ${best} · ${basis}`;
}

/** Short year range: 2024–28 (same century), else 1998–2005. */
export function yearRange(from: number | null, to: number | null) {
  if (to == null) return from != null ? `from ${from}` : "";
  if (from == null) return `until ${to}`;
  if (from === to) return `${from}`;
  return Math.floor(from / 100) === Math.floor(to / 100) ? `${from}–${String(to).slice(2)}` : `${from}–${to}`;
}

/** Right-hand column of a row: the window and the best years, in short years. */
export function windowLines(w: Pick<Wine, "window_from" | "window_to" | "peak_from" | "peak_to" | "vintage">) {
  if (w.window_to == null && w.window_from == null) return null;
  const p = peakOf(w);
  return { window: yearRange(w.window_from, w.window_to), best: w.window_to == null ? null : `best ${yearRange(p.from, p.to)}` };
}

/** At peak: when its best years end; otherwise the drink-by year. */
function deadline(w: Wine) {
  if (w.window_to == null) return 9999;
  return stageOf(w) === "at_peak" ? peakOf(w).to : w.window_to;
}

/** Most urgent first: stage, then the window that ends soonest, then the peak that ends soonest. */
export function byUrgency(a: Wine, b: Wine) {
  const far = 9999;
  return (
    STAGE_INFO[stageOf(a)].urgency - STAGE_INFO[stageOf(b)].urgency ||
    deadline(a) - deadline(b) ||
    (a.peak_to ?? a.window_to ?? far) - (b.peak_to ?? b.window_to ?? far) ||
    (a.window_from ?? far) - (b.window_from ?? far)
  );
}

/** Plain-words deadline, e.g. "Drink by end of 2026 · this year" (or "At its best until 2028" at peak). */
export function drinkByText(w: Pick<Wine, "window_from" | "window_to" | "peak_from" | "peak_to" | "vintage">, year = new Date().getFullYear()) {
  const to = w.window_to;
  if (to == null) return null;
  if (stageOf(w, year) === "at_peak") {
    const p = peakOf(w).to;
    return `At its best until end of ${p} · drink by ${to}`;
  }
  if (year > to) return `Window ended in ${to} · open it now`;
  const left = to - year;
  return `Drink by end of ${to} · ${left === 0 ? "this year" : left === 1 ? "1 year left" : `${left} years left`}`;
}
