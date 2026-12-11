import { useState } from "react";
import { errMsg } from "./errors";
import type { NewWine, Wine } from "./types";
import { pricePatch, COLOR_LABEL, LEVEL_INFO, SHOW_LEVELS, PRICE_TIER_LABEL, STATUS_LABEL, wineTitle } from "./types";
import { DEMO, deleteWine, researchWine, updateWine } from "./data";
import { LevelBadge, Photo, StageBadge } from "./ui";
import { emptyRating, RateForm, ratingPatch, VerdictBadge, type Rating } from "./rate";
import { serveTips } from "./serve";
import { WineForm } from "./WineForm";
import { STAGE_INFO, stageOf, windowText } from "./windows";
import { flag } from "./flags";

type Mode = "view" | "drink" | "edit";

export function Detail({ wine, close, changed }: { wine: Wine; close: () => void; changed: () => void }) {
  const [mode, setMode] = useState<Mode>("view");
  const [rating, setRating] = useState<Rating>(emptyRating("Home"));
  const [draft, setDraft] = useState<NewWine>(wine);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inFridge = wine.status === "short_term" || wine.status === "long_term";
  const lookupOnSave = !DEMO && ((["producer", "wine_name", "color"] as const).some((k) => draft[k] !== wine[k]) ||
    (inFridge && (draft.vintage !== wine.vintage || (draft.vintage != null && draft.window_to == null && draft.window_basis !== "manual"))));

  async function run(fn: () => Promise<void>) {
    setBusy(true); setErr(null);
    try { await fn(); changed(); close(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }

  const drink = () => run(() => updateWine(wine.id, { status: "drunk", ...ratingPatch(rating) }));

  const move = () => run(() => updateWine(wine.id, { status: wine.status === "short_term" ? "long_term" : "short_term" }));

  // Fields from a fresh web lookup. Your own choices win: vintage, fridge, notes, a window you set,
  // a price you typed, and (when `keep` is given) the fields you just edited.
  function fromLookup(base: Partial<Wine>, est: Partial<Wine>, keep: (keyof Wine)[] = []): Partial<Wine> {
    const patch: Partial<Wine> = {};
    for (const k of ["producer", "wine_name", "color", "region", "appellation", "country", "description"] as const) {
      if (est[k] && !keep.includes(k)) (patch as Record<string, unknown>)[k] = est[k];
    }
    if (est.grapes?.length) patch.grapes = est.grapes;
    if (est.level) Object.assign(patch, { level: est.level, level_note: est.level_note ?? null });
    Object.assign(patch, pricePatch(base as Wine, est));
    if (base.window_basis !== "manual") {
      Object.assign(patch, { window_from: est.window_from ?? null, window_to: est.window_to ?? null, peak_from: est.peak_from ?? null,
        peak_to: est.peak_to ?? null, window_basis: est.window_basis ?? "estimate", window_note: est.window_note ?? null,
        window_source: est.window_source ?? null });
    }
    if (est.stock_photo_path !== undefined) patch.stock_photo_path = est.stock_photo_path ?? null;
    return patch;
  }

  const save = () => run(async () => {
    let patch: Partial<Wine> = { ...draft };
    delete (patch as Partial<Wine> & { id?: string }).id;
    delete patch.created_at;
    // Which wine it is changed (e.g. the white, not the red): look it up again from scratch.
    const identity = (["producer", "wine_name", "color"] as const).filter((k) => draft[k] !== wine[k]);
    // Vintage added or changed, or the window is still missing: find the window for this vintage.
    // Archived wines don't need a drinking window, only the facts when the wine itself changed.
    const needsWindow = inFridge && draft.vintage != null && draft.window_to == null && draft.window_basis !== "manual";
    if (!DEMO && (identity.length || (inFridge && draft.vintage !== wine.vintage) || needsWindow)) {
      try {
        const { wine: est } = await researchWine({ ...draft, window_from: null, window_to: null }, identity.length > 0 && inFridge, true);
        if (identity.length) {
          // Everything you typed wins; the lookup only fills what you left alone. Names are always yours.
          const edited = (Object.keys(draft) as (keyof NewWine & keyof Wine)[]).filter((k) => JSON.stringify(draft[k]) !== JSON.stringify(wine[k]));
          const fresh = fromLookup(draft, est, [...edited, "producer", "wine_name", "color"]);
          if (!inFridge) for (const k of ["window_from", "window_to", "peak_from", "peak_to", "window_basis", "window_note", "window_source", "stock_photo_path"] as const) delete fresh[k];
          patch = { ...patch, ...fresh };
        } else if (draft.window_basis !== "manual") {
          patch = { ...patch, window_from: est.window_from ?? null, window_to: est.window_to ?? null,
            peak_from: est.peak_from ?? null, peak_to: est.peak_to ?? null, window_basis: est.window_basis ?? "estimate",
            window_note: est.window_note ?? null, window_source: est.window_source ?? null };
        }
      } catch (e) {
        // Save the edit anyway, then show why the lookup failed.
        await updateWine(wine.id, patch);
        throw new Error(`Saved, but the lookup failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    await updateWine(wine.id, patch);
  });

  // Re-run the web lookup from scratch (no reuse of earlier results), keeping the color you chose,
  // and look for a verified bottle photo.
  const lookUpAgain = () => run(async () => {
    const { wine: est } = await researchWine(wine, true, true);
    if (wine.vintage != null && wine.window_to == null && est.window_to == null) throw new Error("Claude couldn't find or estimate a window for this wine. You can set it with Edit.");
    const patch = fromLookup(wine, est, wine.color ? ["color"] : []);
    if (patch.window_to == null && wine.window_to != null) {
      // Keep the old window rather than wiping it.
      for (const k of ["window_from", "window_to", "peak_from", "peak_to", "window_basis", "window_note", "window_source"] as const) delete patch[k];
    }
    await updateWine(wine.id, patch);
  });

  const remove = () => {
    if (confirm("Delete this wine for good? (Use “Drank it” to keep it in your Archive.)")) run(() => deleteWine(wine.id));
  };

  return (
    <div className="sheet-backdrop" onClick={close}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={close} aria-label="Close">✕</button>
        {mode === "view" && (
          <>
            <Photo path={wine.stock_photo_path || wine.photo_path} className="hero" />
            {wine.stock_photo_path && wine.photo_path && <Photo path={wine.photo_path} className="label-thumb" />}
            <h2>{wineTitle(wine)}</h2>
            <p className="muted">
              {[wine.vintage ?? "Vintage unknown", wine.color ? COLOR_LABEL[wine.color] : null, wine.grapes.join(", ")].filter(Boolean).join(" · ")}
            </p>
            <p className="muted">{flag(wine.country)} {[wine.appellation, wine.region, wine.country].filter(Boolean).join(", ")}</p>
            {inFridge && <p><StageBadge wine={wine} /> <span className="muted small">{windowText(wine)}</span></p>}
            {inFridge && <p className="small stage-meaning">{STAGE_INFO[stageOf(wine)].meaning}</p>}
            {wine.window_note && wine.window_basis !== "manual" && (
              <p className="muted small">
                {wine.window_note}
                {wine.window_source && <> <a href={wine.window_source} target="_blank" rel="noreferrer">Source</a></>}
              </p>
            )}
            {((SHOW_LEVELS && wine.level) || wine.price_tier) && (
              <p className="small"><LevelBadge wine={wine} />{" "}
                <span className="muted">{[SHOW_LEVELS && wine.level ? LEVEL_INFO[wine.level].meaning : null, wine.price_paid ? `You paid ₪${wine.price_paid}.` : wine.price_estimate_ils ? `About ₪${wine.price_estimate_ils} in Israel (${wine.price_basis === "israel" ? "Israeli shop price" : wine.price_basis === "import_estimate" ? "price abroad + 40% import estimate" : "estimate"}).` : wine.price_tier ? `Usually ${PRICE_TIER_LABEL[wine.price_tier]}.` : null, SHOW_LEVELS ? wine.level_note : null].filter(Boolean).join(" ")}</span>{wine.price_source && !wine.price_paid && <> <a href={wine.price_source} target="_blank" rel="noreferrer">Price source</a></>}
              </p>
            )}
            {!inFridge && (
              <div className="tasting">
                <p><VerdictBadge verdict={wine.verdict} />{wine.verdict && " "}<span className="muted small">{STATUS_LABEL[wine.status]} {wine.consumed_date ?? ""}{wine.consumed_where ? ` · ${wine.consumed_where}` : ""}{wine.with_whom ? ` · with ${wine.with_whom}` : ""}</span></p>
                {wine.words?.length > 0 && <div className="word-list">{wine.words.map((w) => <span key={w} className="word">{w}</span>)}</div>}
                {wine.note && <p className="tasting-note">{wine.note}</p>}
                <button className="secondary" onClick={() => { if (wine.verdict) setRating({ verdict: wine.verdict, words: wine.words ?? [], where: wine.consumed_where ?? "", with_whom: wine.with_whom ?? "", note: wine.note ?? "" }); setMode("drink"); }}>{wine.verdict ? "Change rating" : "Add how it was"}</button>
              </div>
            )}
            {inFridge && serveTips(wine).length > 0 && (
              <details className="serve">
                <summary>How to serve</summary>
                {serveTips(wine).map((t) => <p key={t.label} className="small"><strong>{t.label}.</strong> {t.text}</p>)}
                <p className="muted small">General rules of thumb for this color and age.</p>
              </details>
            )}
            {wine.description && <p>{wine.description}</p>}
            {inFridge && <p className="muted small">{STATUS_LABEL[wine.status]}{wine.price_paid ? ` · paid ₪${wine.price_paid}` : ""}{wine.where_bought ? ` · from ${wine.where_bought}` : ""}</p>}
            <div className="actions">
              {inFridge && <button onClick={() => setMode("drink")}>Drank it</button>}
              {inFridge && <button className="secondary" onClick={move} disabled={busy}>Move to {wine.status === "short_term" ? "long-term" : "short-term"}</button>}
              <button className="secondary" onClick={() => setMode("edit")}>Edit</button>
              {!DEMO && (
                <button className={inFridge && wine.vintage != null && wine.window_to == null ? "" : "secondary"} onClick={lookUpAgain} disabled={busy}>
                  {busy ? "Updating…" : inFridge && wine.vintage != null && wine.window_to == null ? "Find drinking window" : "Look up again"}
                </button>
              )}
              <button className="danger" onClick={remove} disabled={busy}>Delete</button>
            </div>
          </>
        )}
        {mode === "drink" && (
          <>
            <h2>How was it?</h2>
            <p className="muted">{wineTitle(wine)} {wine.vintage ?? ""}</p>
            <RateForm value={rating} onChange={setRating} />
            <div className="actions">
              <button onClick={inFridge ? drink : () => run(() => updateWine(wine.id, { ...ratingPatch({ ...rating, where: rating.where === "Home" && wine.consumed_where ? wine.consumed_where : rating.where, note: rating.note || wine.note || "" }), consumed_date: wine.consumed_date ?? new Date().toISOString().slice(0, 10) }))} disabled={busy || !rating.verdict}>
                {rating.verdict ? (inFridge ? "Save to Archive" : "Save") : "Pick how it felt"}
              </button>
              <button className="secondary" onClick={() => setMode("view")}>Back</button>
            </div>
          </>
        )}
        {mode === "edit" && (
          <>
            <h2>Edit</h2>
            <WineForm wine={draft} onChange={setDraft} missing={wine.vintage == null && wine.window_to == null ? ["vintage"] : []} />
            <div className="actions">
              <button onClick={save} disabled={busy}>{busy ? (lookupOnSave ? "Updating… (can take up to a minute)" : "Saving…") : "Save"}</button>
              <button className="secondary" onClick={() => setMode("view")}>Back</button>
            </div>
          </>
        )}
        {err && <p className="error">{err}</p>}
      </div>
    </div>
  );
}
