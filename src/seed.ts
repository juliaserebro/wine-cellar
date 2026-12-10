import type { NewWine } from "./types";
import { emptyWine } from "./types";

// The 5 bottles from the label test (10 Dec 2026). Windows are Claude's estimates.
export const SEED: NewWine[] = [
  {
    ...emptyWine(), producer: "Kleinood", wine_name: "Tamboerskloof Syrah", vintage: 2018, color: "red", level: "special", price_tier: 3,
    region: "Stellenbosch", country: "South Africa", grapes: ["Syrah"],
    description: "Cool-climate style Syrah: dark fruit, pepper and spice, with fine tannins.",
    window_from: 2022, window_to: 2030, peak_from: 2027, peak_to: 2029,
    window_note: "Estimate for a structured Stellenbosch Syrah.", status: "long_term",
  },
  {
    ...emptyWine(), producer: "Vincent Denis", wine_name: "Terres Nobles", vintage: 2020, color: "white", level: "crowd_pleaser", price_tier: 2,
    region: "Loire", country: "France", grapes: ["Chardonnay", "Chenin Blanc"],
    description: "Fresh Loire white blend with orchard fruit and a lightly textured finish.",
    window_from: 2022, window_to: 2027, window_note: "Estimate; drink by 2027.", status: "short_term",
  },
  {
    ...emptyWine(), producer: "Torrevento", wine_name: "Purezza Organic", vintage: null, color: "red",
    region: "Puglia", appellation: "Puglia IGP", country: "Italy", grapes: ["Nero di Troia", "Primitivo"],
    description: "Organic southern Italian red, ripe dark fruit and soft tannins.",
    window_note: "Needs vintage", status: "short_term",
  },
  {
    ...emptyWine(), producer: "Léon Vatan", wine_name: "Fleurs Sauvages", vintage: 2025, color: "white",
    region: "Val de Loire", country: "France", grapes: ["Chenin Blanc"],
    description: "Young, bright Chenin Blanc with citrus and white flowers.",
    window_from: 2026, window_to: 2028, window_note: "Estimate for young Loire Chenin.", status: "short_term",
  },
  {
    ...emptyWine(), producer: "Alona Winery", wine_name: "Ruby", vintage: 2019, color: "red", level: "everyday", price_tier: 1,
    country: "Israel", grapes: ["Cabernet Franc", "Merlot", "Shiraz"],
    description: "Medium-bodied Israeli red blend with red berries and herbs.",
    window_from: 2021, window_to: 2027, window_note: "Estimate; drink by 2027.", status: "short_term",
  },
];
