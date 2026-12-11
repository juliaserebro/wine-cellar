import type { Wine } from "./types";

const isRated = (w: Wine) => (w.status === "drunk" || w.status === "tasted") && !!w.verdict;
const isLoved = (w: Wine) => w.verdict === "wow" || w.verdict === "loved";

/** The owner's rated wines, newest first, as a compact taste profile for Claude. */
export function tasteProfile(wines: Wine[], max = 150) {
  return wines
    .filter(isRated)
    .sort((a, b) => (b.consumed_date ?? "").localeCompare(a.consumed_date ?? ""))
    .slice(0, max)
    .map((w) => ({
      wine: [w.producer, w.wine_name, w.vintage].filter(Boolean).join(" "),
      color: w.color, grapes: w.grapes, region: [w.region, w.country].filter(Boolean).join(", "),
      verdict: w.verdict, words: w.words?.length ? w.words : undefined, year: w.consumed_date?.slice(0, 4),
    }));
}

function top(values: (string | null | undefined)[], n: number, min = 2) {
  const m = new Map<string, number>();
  for (const v of values) if (v) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].filter(([, c]) => c >= min).sort((a, b) => b[1] - a[1]).slice(0, n);
}

const COLOR_NAME: Record<string, string> = { white: "White", red: "Red", rose: "Rosé", sparkling: "Sparkling", orange: "Orange", sweet: "Sweet" };

/** Simple counts from the wines rated Wow or Loved: colours, grapes and countries. */
export function tasteStats(wines: Wine[]) {
  const loved = wines.filter((w) => isRated(w) && isLoved(w));
  const colors = top(loved.map((w) => w.color), 6, 1).map(([c, n]) => ({ label: COLOR_NAME[c] ?? c, key: c, n, pct: Math.round((n / loved.length) * 100) }));
  const grapes = top(loved.flatMap((w) => w.grapes ?? []), 8);
  const places = top(loved.map((w) => w.country), 6);
  return { loved: loved.length, colors, grapes, places };
}
