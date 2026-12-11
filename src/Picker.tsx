import { useState } from "react";
import { errMsg } from "./errors";
import type { Wine } from "./types";
import { pickBottles, pickFromList, type ListPick } from "./data";
import { shrinkPhoto } from "./image";
import { WineRow } from "./ui";
import { stageOf } from "./windows";

const CHIPS = ["Rainy day", "Friday lunch", "Dinner at a friend's", "Something impressive", "Drink-soon bottle"];

const KIND_LABEL: Record<ListPick["kind"], string> = {
  for_you: "For you",
  rare_chance: "Rare chance",
  good_value: "Good value",
  worth_the_splurge: "Worth the splurge",
};

/** The owner's rated wines, newest first, as a compact taste profile for Claude. */
function tasteProfile(wines: Wine[]) {
  return wines
    .filter((w) => (w.status === "drunk" || w.status === "tasted") && w.verdict)
    .sort((a, b) => (b.consumed_date ?? "").localeCompare(a.consumed_date ?? ""))
    .slice(0, 150)
    .map((w) => ({
      wine: [w.producer, w.wine_name, w.vintage].filter(Boolean).join(" "),
      color: w.color, grapes: w.grapes, region: [w.region, w.country].filter(Boolean).join(", "),
      verdict: w.verdict, words: w.words?.length ? w.words : undefined, year: w.consumed_date?.slice(0, 4),
    }));
}

export function Picker({ wines, open }: { wines: Wine[]; open: (w: Wine) => void }) {
  const [where, setWhere] = useState<"home" | "restaurant">("home");
  const [occasion, setOccasion] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [picks, setPicks] = useState<{ id: string; reason: string }[] | null>(null);
  const [photos, setPhotos] = useState<{ base64: string; url: string }[]>([]);
  const [listText, setListText] = useState("");
  const [food, setFood] = useState("");
  const [listPicks, setListPicks] = useState<ListPick[] | null>(null);
  const [choice, setChoice] = useState<string | null>(null);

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
      const r = await pickBottles(o, bottles, tasteProfile(wines));
      setPicks(r.picks);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    setErr(null);
    try {
      const added = await Promise.all(
        Array.from(files).slice(0, 4 - photos.length).map(async (f) => {
          const { base64 } = await shrinkPhoto(f, 2000);
          return { base64, url: `data:image/jpeg;base64,${base64}` };
        }),
      );
      setPhotos((p) => [...p, ...added].slice(0, 4));
    } catch (e) {
      setErr(errMsg(e));
    }
  }

  async function sommelier() {
    setBusy(true); setErr(null); setListPicks(null); setChoice(null);
    try {
      const r = await pickFromList(photos.map((p) => p.base64), listText, food, tasteProfile(wines));
      setListPicks(r.picks); setChoice(r.choice);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <h1>Pick</h1>
      <div className="segmented">
        <button className={where === "home" ? "on" : ""} onClick={() => { setWhere("home"); setErr(null); }}>My fridges</button>
        <button className={where === "restaurant" ? "on" : ""} onClick={() => { setWhere("restaurant"); setErr(null); }}>Restaurant</button>
      </div>

      {where === "home" && (
        <>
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
          {picks && picks.length === 0 && <p className="muted">Nothing in your fridges fits that well.</p>}
          {picks?.map((p) => {
            const w = inFridge.find((x) => x.id === p.id);
            return w ? <WineRow key={p.id} wine={w} onOpen={() => open(w)} extra={<div className="reason">{p.reason}</div>} /> : null;
          })}
        </>
      )}

      {where === "restaurant" && (
        <>
          <label className="photo-btn">
            {photos.length ? "Add another page" : "Photo of the wine list"}
            <input type="file" accept="image/*" multiple hidden disabled={busy || photos.length >= 4} onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
          </label>
          {photos.length > 0 && (
            <div className="list-photos">
              {photos.map((p, i) => (
                <button key={i} type="button" className="list-photo" onClick={() => setPhotos((ps) => ps.filter((_, j) => j !== i))} aria-label="Remove photo">
                  <img src={p.url} alt="" /><span>×</span>
                </button>
              ))}
            </div>
          )}
          <textarea rows={2} placeholder="Or type the wines you're choosing between" value={listText} onChange={(e) => setListText(e.target.value)} />
          <input placeholder="What are you eating? (optional)" value={food} onChange={(e) => setFood(e.target.value)} />
          <div className="actions">
            <button onClick={sommelier} disabled={busy || (!photos.length && !listText.trim())}>{busy ? "Reading the list…" : "Pick for me"}</button>
          </div>
          {listPicks && listPicks.length === 0 && <p className="muted">I couldn't read any wines there.</p>}
          {choice && listPicks && listPicks.length > 0 && <p className="list-choice">{choice}</p>}
          {listPicks?.map((p, i) => (
            <div key={i} className={`card list-pick ${p.kind}`}>
              <div className="list-kind">{KIND_LABEL[p.kind]}</div>
              <div className="list-wine">{p.wine}</div>
              {p.price && <div className="list-price">{p.price}</div>}
              <p className="reason">{p.why}</p>
              {p.price_note && <p className="muted small">{p.price_note}</p>}
            </div>
          ))}
        </>
      )}
      {err && <p className="error">{err}</p>}
    </section>
  );
}
