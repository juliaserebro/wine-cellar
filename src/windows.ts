import type { Wine } from "./types";

export type Stage = "too_young" | "approaching" | "ready" | "at_peak" | "drink_soon" | "past_peak" | "unknown";

export const STAGE_INFO: Record<Stage, { label: string; color: string; urgency: number }> = {
  past_peak:   { label: "Past peak",   color: "#b3261e", urgency: 0 },
  drink_soon:  { label: "Drink soon",  color: "#e8710a", urgency: 1 },
  at_peak:     { label: "At peak",     color: "#2e7d32", urgency: 2 },
  ready:       { label: "Ready",       color: "#1565c0", urgency: 3 },
  approaching: { label: "Approaching", color: "#7b5ea7", urgency: 4 },
  too_young:   { label: "Too young",   color: "#757575", urgency: 5 },
  unknown:     { label: "Needs info",  color: "#9e9e9e", urgency: 6 },
};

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
