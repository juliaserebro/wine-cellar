import type { Color, Level, NewWine } from "./types";
import { COLOR_LABEL, LEVEL_INFO, LEVEL_ORDER, PRICE_TIER_LABEL, SHOW_LEVELS, tierFromPaid } from "./types";

const QUESTIONS: Record<string, string> = {
  vintage: "Which vintage? (leave empty if non-vintage)",
  grapes: "Which grape(s)?",
  producer: "Who is the producer?",
  wine_name: "What is the wine called?",
  color: "What color / style?",
  region: "Which region?",
};

type Props = {
  wine: NewWine;
  onChange: (w: NewWine) => void;
  missing?: string[];
  full?: boolean;
};

/** Edits a wine. With `missing`, those fields are asked first as questions. */
export function WineForm({ wine, onChange, missing = [], full = true }: Props) {
  const set = <K extends keyof NewWine>(k: K, v: NewWine[K]) => onChange({ ...wine, [k]: v });
  const num = (s: string) => (s.trim() === "" ? null : Number(s));
  const str = (s: string) => (s.trim() === "" ? null : s);

  const field = (k: string) => {
    switch (k) {
      case "producer":
        return <input value={wine.producer ?? ""} onChange={(e) => set("producer", str(e.target.value))} />;
      case "wine_name":
        return <input value={wine.wine_name ?? ""} onChange={(e) => set("wine_name", str(e.target.value))} />;
      case "vintage":
        return <input inputMode="numeric" value={wine.vintage ?? ""} onChange={(e) => set("vintage", num(e.target.value))} />;
      case "color":
        return (
          <select value={wine.color ?? ""} onChange={(e) => set("color", (e.target.value || null) as Color | null)}>
            <option value="">—</option>
            {Object.entries(COLOR_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        );
      case "grapes":
        return (
          <input
            placeholder="e.g. Syrah, Grenache"
            value={wine.grapes.join(", ")}
            onChange={(e) => set("grapes", e.target.value.split(",").map((g) => g.trim()).filter(Boolean))}
          />
        );
      case "region":
        return <input value={wine.region ?? ""} onChange={(e) => set("region", str(e.target.value))} />;
      default:
        return null;
    }
  };

  const LABELS: Record<string, string> = {
    producer: "Producer", wine_name: "Wine", vintage: "Vintage", color: "Color", grapes: "Grape(s)", region: "Region",
  };
  const rest = ["producer", "wine_name", "vintage", "color", "grapes", "region"].filter((k) => !missing.includes(k));

  return (
    <div className="form">
      {missing.map((k) => (
        <label key={k} className="question">
          <span>{QUESTIONS[k] ?? k}</span>
          {field(k)}
        </label>
      ))}
      {full &&
        rest.map((k) => (
          <label key={k}>
            <span>{LABELS[k]}</span>
            {field(k)}
          </label>
        ))}
      {full && (
        <>
          <label>
            <span>Appellation</span>
            <input value={wine.appellation ?? ""} onChange={(e) => set("appellation", str(e.target.value))} />
          </label>
          <label>
            <span>Country</span>
            <input value={wine.country ?? ""} onChange={(e) => set("country", str(e.target.value))} />
          </label>
          <div className="row2">
            <label>
              <span>Drink from</span>
              <input inputMode="numeric" value={wine.window_from ?? ""} onChange={(e) => onChange({ ...wine, window_from: num(e.target.value), window_basis: "manual" })} />
            </label>
            <label>
              <span>Drink by</span>
              <input inputMode="numeric" value={wine.window_to ?? ""} onChange={(e) => onChange({ ...wine, window_to: num(e.target.value), window_basis: "manual" })} />
            </label>
          </div>
          {wine.window_note && <p className="muted small">{wine.window_basis === "manual" ? "You set this window." : wine.window_note}</p>}
          <div className="row2">
            {SHOW_LEVELS && <label>
              <span>Level</span>
              <select value={wine.level ?? ""} onChange={(e) => set("level", (e.target.value || null) as Level | null)}>
                <option value="">—</option>
                {LEVEL_ORDER.map((l) => <option key={l} value={l}>{LEVEL_INFO[l].icon} {LEVEL_INFO[l].label}</option>)}
              </select>
            </label>}
            <label>
              <span>Price range</span>
              <select value={wine.price_tier ?? ""} onChange={(e) => set("price_tier", e.target.value ? Number(e.target.value) : null)}>
                <option value="">—</option>
                {[1, 2, 3, 4].map((t) => <option key={t} value={t}>{"$".repeat(t)} {PRICE_TIER_LABEL[t]}</option>)}
              </select>
            </label>
          </div>
          <label>
            <span>Description</span>
            <textarea rows={2} value={wine.description ?? ""} onChange={(e) => set("description", str(e.target.value))} />
          </label>
          <div className="row2">
            <label>
              <span>Price paid (₪)</span>
              <input inputMode="decimal" value={wine.price_paid ?? ""} onChange={(e) => {
                const paid = num(e.target.value);
                onChange({ ...wine, price_paid: paid, price_tier: tierFromPaid(paid) ?? wine.price_tier });
              }} />
            </label>
            <label>
              <span>Where bought</span>
              <input value={wine.where_bought ?? ""} onChange={(e) => set("where_bought", str(e.target.value))} />
            </label>
          </div>
        </>
      )}
    </div>
  );
}
