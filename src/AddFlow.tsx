import { useEffect, useRef, useState } from "react";
import { errMsg } from "./errors";
import type { LabelResult, NewWine, Status } from "./types";
import { emptyWine, wineTitle } from "./types";
import { DEMO, insertWines, readLabels, researchWine, uploadPhoto } from "./data";
import { cropBox, shrinkPhoto } from "./image";
import { Photo, Stars } from "./ui";
import { WineForm } from "./WineForm";

type Item = { wine: NewWine; missing: string[]; include: boolean; position?: string; label_text?: string };
type Kind = "fridge" | "tasted";

export function AddFlow({ done, onState }: { done: () => void; onState: (s: "idle" | "working" | "ready") => void }) {
  const [kind, setKind] = useState<Kind>("fridge");
  const [step, setStep] = useState<"start" | "reading" | "confirm" | "saving">("start");
  const [items, setItems] = useState<Item[]>([]);
  const [fridge, setFridge] = useState<Status>("short_term");
  const [rating, setRating] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [where, setWhere] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    onState(step === "reading" || step === "saving" ? "working" : step === "confirm" ? "ready" : "idle");
  }, [step, onState]);

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setErr(null); setStep("reading");
    try {
      const { blob, base64, canvas } = await shrinkPhoto(file);
      const result = DEMO ? { wines: [] as LabelResult[] } : await readLabels(base64, canvas.width, canvas.height);
      // Your own photo, cut down to each bottle.
      const found = await Promise.all(result.wines.map(async (r): Promise<Item> => {
        const { position, missing, label_text, box, ...rest } = r;
        const own = box ? await cropBox(canvas, box) : blob;
        const path = await uploadPhoto(own);
        return { wine: { ...emptyWine(), ...rest, grapes: rest.grapes ?? [], photo_path: path }, missing, include: true, position, label_text };
      }));
      const path = found.length === 0 ? await uploadPhoto(blob) : null;
      if (found.length === 0) {
        setErr(DEMO ? "Demo mode: label reading is off until Supabase is connected. Fill in the details by hand." : "No label found in that photo. Fill in the details by hand, or try a closer photo.");
        setItems([{ wine: { ...emptyWine(), photo_path: path }, missing: [], include: true }]);
      } else {
        setItems(found);
      }
      setStep("confirm");
    } catch (e) {
      setErr(errMsg(e));
      setStep("start");
    }
  }

  function manual() {
    setErr(null);
    setItems([{ wine: emptyWine(), missing: [], include: true }]);
    setStep("confirm");
  }

  async function save() {
    setStep("saving"); setErr(null);
    try {
      const chosen = items.filter((i) => i.include);
      const today = new Date().toISOString().slice(0, 10);
      const ready: NewWine[] = [];
      for (const it of chosen) {
        let w = { ...it.wine };
        // Vintage was missing and you've now given it: look up the window for that vintage.
        if (!DEMO && w.vintage != null && w.window_to == null && w.window_basis !== "manual" && (w.producer || w.wine_name)) {
          try {
            const { wine: est } = await researchWine(w);
            w = { ...w, window_from: est.window_from ?? null, window_to: est.window_to ?? null,
              peak_from: est.peak_from ?? null, peak_to: est.peak_to ?? null, window_basis: est.window_basis ?? "estimate",
              window_note: est.window_note ?? null, window_source: est.window_source ?? null };
          } catch { /* save anyway; "Look up again" can fill it later */ }
        }
        if (kind === "tasted") {
          w = { ...w, status: "tasted", rating, note: note.trim() || null, consumed_date: today, consumed_where: where.trim() || null };
        } else {
          w = { ...w, status: fridge };
        }
        ready.push(w);
      }
      await insertWines(ready);
      done();
    } catch (e) {
      setErr(errMsg(e));
      setStep("confirm");
    }
  }

  const update = (i: number, patch: Partial<Item>) => setItems(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const count = items.filter((i) => i.include).length;

  return (
    <section>
      <h1>{kind === "fridge" ? "Add to a fridge" : "Tasted elsewhere"}</h1>
      {step === "start" && (
        <>
          <div className="segmented">
            <button className={kind === "fridge" ? "on" : ""} onClick={() => setKind("fridge")}>Add to fridge</button>
            <button className={kind === "tasted" ? "on" : ""} onClick={() => setKind("tasted")}>Tasted elsewhere</button>
          </div>
          <p className="muted">
            {kind === "fridge"
              ? "Photograph one label, or a whole shelf with the drawer pulled out. Claude reads every bottle it can see."
              : "Photograph the label of a wine you had at a restaurant, winery or a friend's. It goes in your log, not a fridge."}
          </p>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
          <button className="big" onClick={() => fileRef.current?.click()}>Take or choose a photo</button>
          <button className="link" onClick={manual}>Add without a photo</button>
        </>
      )}
      {step === "reading" && <p className="muted">Reading the labels and looking each wine up online… this takes about a minute (a bit longer for a full shelf). You can look at other tabs meanwhile, but keep the app open.</p>}
      {(step === "confirm" || step === "saving") && (
        <>
          {items.length > 1 && <p className="muted">Found {items.length} bottles. Untick any you don't want to add.</p>}
          {items.map((it, i) => (
            <div key={i} className="card">
              <label className="include">
                <input type="checkbox" checked={it.include} onChange={(e) => update(i, { include: e.target.checked })} />
                <strong>{wineTitle(it.wine)}</strong>
                {it.position && <span className="muted small"> · {it.position}</span>}
              </label>
              {it.include && (
                <>
                  {it.missing.includes("vintage") && <p className="ask">The vintage isn't visible on this bottle. Which year is it?</p>}
                  {it.wine.stock_photo_path && <Photo path={it.wine.stock_photo_path} className="found" />}
                  <WineForm wine={it.wine} missing={it.missing} onChange={(w) => update(i, { wine: w })} />
                </>
              )}
            </div>
          ))}
          {kind === "fridge" ? (
            <div className="segmented">
              <button className={fridge === "short_term" ? "on" : ""} onClick={() => setFridge("short_term")}>Short-term fridge</button>
              <button className={fridge === "long_term" ? "on" : ""} onClick={() => setFridge("long_term")}>Long-term fridge</button>
            </div>
          ) : (
            <div className="form">
              <Stars value={rating} onChange={setRating} />
              <input placeholder="Where (restaurant, winery, friend)" value={where} onChange={(e) => setWhere(e.target.value)} />
              <textarea rows={2} placeholder="Short note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          )}
          <div className="actions">
            <button onClick={save} disabled={step === "saving" || count === 0}>
              {step === "saving" ? "Saving…" : kind === "fridge" ? `Add ${count} bottle${count === 1 ? "" : "s"}` : "Save to log"}
            </button>
            <button className="secondary" onClick={() => { setItems([]); setStep("start"); }}>Start over</button>
          </div>
        </>
      )}
      {err && <p className="error">{err}</p>}
    </section>
  );
}
