import type { Wine } from "./types";

export type Stage = "too_young" | "approaching" | "ready" | "at_peak" | "drink_soon" | "past_peak" | "unknown";

export const STAGE_INFO: Record<Stage, { label: string; color: string; urgency: number; meaning: string }> = {
  past_peak:   { label: "Past peak",   color: "#b3261e", urgency: 0, meaning: "Beyond its window. Probably fading, so open it now and enjoy what's left." },
  drink_soon:  { label: "Drink soon",  color: "#e8710a", urgency: 1, meaning: "Last year or so of its window. Still good, but open it soon." },
  at_peak:     { label: "At peak",     color: "#2e7d32", urgency: 2, meaning: "The best time to drink it. It won't get better from here." },
  ready:       { label: "Ready",       color: "#1565c0", urgency: 3, meaning: "Good to drink now, but it should still improve if you wait." },
  approaching: { label: "Approaching", color: "#7b5ea7", urgency: 4, meaning: "Its window opens next year. Better to wait a little." },
  too_young:   { label: "Too young",   color: "#757575", urgency: 5, meaning: "Not ready yet. Leave it in the long-term fridge." },
  unknown:     { label: "Needs info",  color: "#9e9e9e", urgency: 6, meaning: "No drinking window yet, usually because the vintage is missing." },
};

export const STAGE_ORDER: Stage[] = ["too_young", "approaching", "ready", "at_peak", "drink_soon", "past_peak"];

/** Stages shown on the home screen, most urgent first. */
export const HOME_STAGES: Stage[] = ["past_peak", "drink_soon", "at_peak"];

/**
 * Where a wine is in its drinking window this calendar year.
 * - Past peak: after window_to
 * - Drink soon: final year of the window (final two years when the window is 4+ years long)
 * - At peak: inside peak_from..peak_to (or, without a peak, the later middle of the window)
 * - Ready: inside the window but not at peak yet
 * - Approaching: the year before the window opens
 * - Too young: earlier than that
 */
export function stageOf(w: Pick<Wine, "window_from" | "window_to" | "peak_from" | "peak_to" | "vintage">, year = new Date().getFullYear()): Stage {
  const to = w.window_to;
  if (to == null) return "unknown";
  const from = w.window_from ?? w.vintage ?? to - 3;
  const span = to - from;
  if (year > to) return "past_peak";
  if (to - year <= (span >= 4 ? 1 : 0)) return "drink_soon";
  if (year < from - 1) return "too_young";
  if (year === from - 1) return "approaching";
  if (w.peak_from != null && w.peak_to != null) {
    return year >= w.peak_from && year <= w.peak_to ? "at_peak" : "ready";
  }
  return year >= from + Math.ceil(span * 0.4) ? "at_peak" : "ready";
}

export function windowText(w: Pick<Wine, "window_from" | "window_to" | "window_basis">) {
  const basis = w.window_basis === "manual" ? "your setting" : w.window_basis === "sourced" ? "sourced" : "estimate";
  if (w.window_to == null && w.window_from == null) return "No window yet";
  const range = w.window_from ? `${w.window_from}–${w.window_to ?? "?"}` : `until ${w.window_to}`;
  return `${range} · ${basis}`;
}

/** Most urgent first: stage, then the window that ends soonest, then the peak that ends soonest. */
export function byUrgency(a: Wine, b: Wine) {
  const far = 9999;
  return (
    STAGE_INFO[stageOf(a)].urgency - STAGE_INFO[stageOf(b)].urgency ||
    (a.window_to ?? far) - (b.window_to ?? far) ||
    (a.peak_to ?? a.window_to ?? far) - (b.peak_to ?? b.window_to ?? far) ||
    (a.window_from ?? far) - (b.window_from ?? far)
  );
}

/** Plain-words deadline, e.g. "Drink by end of 2026 · this year". */
export function drinkByText(w: Pick<Wine, "window_to">, year = new Date().getFullYear()) {
  const to = w.window_to;
  if (to == null) return null;
  if (year > to) return `Window ended in ${to} · open it now`;
  const left = to - year;
  return `Drink by end of ${to} · ${left === 0 ? "this year" : left === 1 ? "1 year left" : `${left} years left`}`;
}
