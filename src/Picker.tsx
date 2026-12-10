import { useState } from "react";
import { errMsg } from "./errors";
import type { Wine } from "./types";
import { pickBottles } from "./data";
import { WineRow } from "./ui";
import { stageOf } from "./windows";

const CHIPS = ["Rainy day", "Friday lunch", "Dinner at a friend's", "Something impressive", "Drink-soon bottle"];

export function Picker({ wines, open }: { wines: Wine[]; open: (w: Wine) => void }) {
  const [occasion, setOccasion] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [picks, setPicks] = useState<{ id: string; reason: string }[] | null>(null);

  const inFridge = wines.filter((w) => w.status === "short_term" || w.status === "long_term");

  async function go(o: string) {
    if (!o.trim()) return;
    setOccasion(o);
    setBusy(true); setErr(null); setPicks(null);
    try {
      const bottles = inFridge.map((w) => ({
        id: w.id, producer: w.producer, wine: w.wine_name, vintage: w.vintage, color: w.color,
        region: w.region || w.country, grapes: w.grapes, description: w.description,
        stage: stageOf(w), fridge: w.status, level: w.level, price_tier: w.price_tier,
      }));
      const r = await pickBottles(o, bottles);
      setPicks(r.picks);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Open a bottle</h1>
      <div className="chips">
        {CHIPS.map((c) => (
          <button key={c} className={occasion === c ? "chip on" : "chip"} onClick={() => go(c)} disabled={busy}>{c}</button>
        ))}
      </div>
      <form className="inline" onSubmit={(e) => { e.preventDefault(); go(occasion); }}>
        <input placeholder="Or describe it: grilled fish with friends…" value={occasion} onChange={(e) => setOccasion(e.target.value)} />
        <button disabled={busy || !occasion.trim()}>Pick</button>
      </form>
      {busy && <p className="muted">Looking through your {inFridge.length} bottles…</p>}
      {err && <p className="error">{err}</p>}
      {picks && picks.length === 0 && <p className="muted">Nothing in your fridges fits that well.</p>}
      {picks?.map((p) => {
        const w = inFridge.find((x) => x.id === p.id);
        return w ? <WineRow key={p.id} wine={w} onOpen={() => open(w)} extra={<div className="reason">{p.reason}</div>} /> : null;
      })}
    </section>
  );
}
