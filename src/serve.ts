import type { Wine } from "./types";

/**
 * How to serve a bottle: general rules of thumb from its color and age, not a lookup.
 * Assumes both fridges keep wine cool (around cellar temperature) and the room is warm.
 */
export function serveTips(w: Pick<Wine, "color" | "vintage" | "level">, year = new Date().getFullYear()) {
  const age = w.vintage ? year - w.vintage : null;
  const tips: { label: string; text: string }[] = [];
  switch (w.color) {
    case "sparkling":
      tips.push({ label: "Temperature", text: "Well chilled, 6–8°C. Straight from the fridge, then an ice bucket." });
      tips.push({ label: "Glass", text: "A white wine glass shows the aromas better than a flute." });
      break;
    case "sweet":
      tips.push({ label: "Temperature", text: "Chilled, 8–10°C. Serve small glasses." });
      break;
    case "rose":
      tips.push({ label: "Temperature", text: "Chilled, 8–10°C. Straight from the fridge." });
      tips.push({ label: "Glass", text: "A white wine glass." });
      break;
    case "white":
      tips.push(age != null && age >= 8
        ? { label: "Temperature", text: "Cool, 10–13°C. An older white shows more when not too cold." }
        : { label: "Temperature", text: "Chilled, 8–12°C. Straight from the fridge." });
      tips.push({ label: "Glass", text: "A white wine glass." });
      break;
    case "orange":
      tips.push({ label: "Temperature", text: "Cool, 12–14°C. Out of the fridge about 10 minutes before." });
      tips.push({ label: "Glass", text: "A wide red wine glass." });
      break;
    case "red":
      tips.push({ label: "Temperature", text: "Cool room temperature, 15–18°C. Out of the fridge about 20 minutes before. On a hot day, keep it cooler." });
      if (age != null && age >= 12) {
        tips.push({ label: "Decant", text: "Older red: stand it upright for a day so the sediment settles. Pour slowly, or decant just before serving and stop when the sediment reaches the neck. Don't leave it to air for long." });
      } else if (age != null && age <= 6) {
        tips.push({ label: "Decant", text: "Young red: 30–60 minutes in a decanter, or swirl it in a big glass, helps it open up." });
      } else {
        tips.push({ label: "Decant", text: "Taste first. If it seems closed, give it 20–30 minutes in the glass or a decanter." });
      }
      tips.push({ label: "Glass", text: "A big red wine glass." });
      break;
    default:
      return [];
  }
  return tips;
}
