import { useCallback, useEffect, useRef, useState } from "react";
import { errMsg } from "./errors";
import type { Session } from "@supabase/supabase-js";
import type { Wine } from "./types";
import { DEMO, TOUR, deleteWine, publishShareCopy, priceWine, rateWines, researchWine, updateWine, getSession, insertWines, listWines, onAuthChange, signIn, signOut } from "./data";
import { SEED } from "./seed";
import { Home } from "./Home";
import { Cellar } from "./Cellar";
import { Picker } from "./Picker";
import { AddFlow } from "./AddFlow";
import { Mine } from "./Mine";
import { Detail } from "./Detail";
import { DeleteContext } from "./swipe";
import { pricePatch, wineTitle } from "./types";
import { Wordmark } from "./brand";

type Tab = "home" | "cellar" | "add" | "pick" | "mine";

const I = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const TABS: { id: Tab; icon: React.ReactNode; label: string }[] = [
  { id: "home", icon: I("M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"), label: "Now" },
  { id: "cellar", icon: I("M4 4h16v16H4zM4 10h16M4 15h16M9 4v16M15 4v16"), label: "Cellar" },
  { id: "add", icon: I("M12 5v14M5 12h14"), label: "Add" },
  { id: "pick", icon: I("M8 3h8l-1 7a3 3 0 0 1-6 0zM12 13v7M8 21h8"), label: "Pick" },
  // A W (wine) over the label "Mine": my wines.
  { id: "mine", icon: I("M3 5l4 14 5-10 5 10 4-14"), label: "Mine" },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(DEMO);
  const [tab, setTab] = useState<Tab>("home");
  const [wines, setWines] = useState<Wine[]>([]);
  const [open, setOpen] = useState<Wine | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [addKey, setAddKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<Wine | null>(null);
  const [finding, setFinding] = useState(0);
  const deleteTimer = useRef<number | null>(null);
  const [addState, setAddState] = useState<"idle" | "working" | "ready">("idle");

  useEffect(() => {
    if (DEMO) return;
    getSession().then((s) => { setSession(s); setAuthReady(true); });
    return onAuthChange(setSession);
  }, []);

  const signedIn = DEMO || !!session;

  const reload = useCallback(async () => {
    try { setWines(await listWines()); setErr(null); } catch (e) { setErr(errMsg(e)); }
  }, []);

  useEffect(() => { if (signedIn) reload(); }, [signedIn, reload]);

  // Bottles without a price range yet (e.g. added before levels existed): rate them once, quietly, in one cheap call.
  const rated = useRef(false);
  useEffect(() => {
    if (DEMO || rated.current) return;
    const todo = wines.filter((w) => (w.price_tier == null || !w.level) && (w.producer || w.wine_name));
    if (!todo.length) return;
    rated.current = true;
    rateWines(todo.slice(0, 60).map((w) => ({
      id: w.id, producer: w.producer, wine: w.wine_name, vintage: w.vintage, color: w.color,
      appellation: w.appellation, region: w.region, country: w.country,
    })))
      .then(async ({ ratings }) => {
        await Promise.all(ratings.map((r) => {
          const w = todo.find((x) => x.id === r.id);
          return updateWine(r.id, { level: w?.level ?? r.level, price_tier: w?.price_tier ?? r.price_tier, level_note: w?.level ? w.level_note : r.level_note });
        }));
        if (ratings.length) reload();
      })
      .catch((e) => console.warn("rating failed", e));
  }, [wines, reload]);

  // Bottles not yet priced for Israel (and with no price you typed): look up each one once, 3 at a time (~1 cent each).
  const priced = useRef(false);
  useEffect(() => {
    if (DEMO || priced.current) return;
    // Only bottles in the fridges: archived wines don't need a shop price, and each lookup costs about a cent.
    const todo = wines.filter((w) => (w.status === "short_term" || w.status === "long_term") && !w.price_basis && !w.price_paid && (w.producer || w.wine_name));
    if (!todo.length) return;
    priced.current = true;
    (async () => {
      for (let i = 0; i < todo.length; i += 3) {
        await Promise.all(todo.slice(i, i + 3).map(async (w) => {
          try {
            const { price } = await priceWine({ producer: w.producer, wine_name: w.wine_name, vintage: w.vintage, region: w.region, country: w.country });
            await updateWine(w.id, pricePatch(w, price));
          } catch (e) { console.warn("price lookup failed", e); }
        }));
      }
      reload();
    })();
  }, [wines, reload]);

  // Keep the show-around copy current by itself: republish quietly a few seconds after the wines change.
  useEffect(() => {
    if (DEMO || !signedIn || !wines.length) return;
    const sig = wines.map((w) => [w.id, w.status, w.verdict, w.vintage, w.producer, w.wine_name, w.window_to, w.level, w.consumed_where, w.consumed_date, w.photo_path?.length ?? 0, w.stock_photo_path ?? ""].join("|")).join(";");
    let hash = 0;
    for (let i = 0; i < sig.length; i++) hash = (hash * 31 + sig.charCodeAt(i)) | 0;
    const key = String(hash);
    if (localStorage.getItem("winow-share-sig") === key) return;
    const t = setTimeout(() => {
      publishShareCopy(wines).then(() => localStorage.setItem("winow-share-sig", key)).catch((e) => console.warn("share copy failed", e));
    }, 8000);
    return () => clearTimeout(t);
  }, [wines, signedIn]);

  if (!authReady) return null;
  if (!signedIn) return <Login />;

  const loadSamples = async () => { await insertWines(SEED); reload(); };

  // Swipe-delete hides the bottle at once and really deletes it after 5 s, unless you tap Undo.
  const commitDelete = async (w: Wine) => {
    try { await deleteWine(w.id); } catch (e) { setErr(errMsg(e)); }
    reload();
  };
  const requestDelete = (w: Wine) => {
    if (deleteTimer.current) { window.clearTimeout(deleteTimer.current); if (pendingDelete) commitDelete(pendingDelete); }
    setPendingDelete(w);
    deleteTimer.current = window.setTimeout(() => { commitDelete(w); setPendingDelete(null); deleteTimer.current = null; }, 5000);
  };
  const undoDelete = () => {
    if (deleteTimer.current) window.clearTimeout(deleteTimer.current);
    deleteTimer.current = null;
    setPendingDelete(null);
  };
  // Bottles whose vintage you typed in: look up their drinking window in the background.
  const fillWindows = async (saved: Wine[]) => {
    if (DEMO) return;
    const todo = saved.filter((w) => w.vintage != null && w.window_to == null && w.window_basis !== "manual");
    if (!todo.length) return;
    setFinding((n) => n + todo.length);
    await Promise.all(todo.map(async (w) => {
      try {
        const { wine: est } = await researchWine(w);
        if (est.window_to == null) throw new Error("no window found");
        await updateWine(w.id, {
          window_from: est.window_from ?? null, window_to: est.window_to, peak_from: est.peak_from ?? null,
          peak_to: est.peak_to ?? null, window_basis: est.window_basis ?? "estimate",
          window_note: est.window_note ?? null, window_source: est.window_source ?? null,
          ...(est.level && !w.level ? { level: est.level, level_note: est.level_note ?? null } : {}),
          ...pricePatch(w, est),
        });
      } catch (e) {
        setErr(`Couldn't find a drinking window for ${wineTitle(w)} (${errMsg(e)}). Open it and tap "Find drinking window".`);
      } finally {
        setFinding((n) => n - 1);
        reload();
      }
    }));
  };

  const shown = pendingDelete ? wines.filter((w) => w.id !== pendingDelete.id) : wines;

  return (
    <DeleteContext.Provider value={requestDelete}>
    <div className="app">
      <header className="masthead"><Wordmark size={19} id="wm-top" /></header>
      {TOUR ? <div className="demo-bar">Show-around: a copy of this cellar. Tap and try anything; changes stay on your phone. Claude is off.</div>
        : DEMO && <div className="demo-bar">Demo mode: data stays on this device and AI is off until Supabase is connected.</div>}
      <main>
        {err && <p className="error" onClick={() => setErr(null)}>{err}</p>}
        {finding > 0 && <p className="notice">Finding the drinking window for {finding} bottle{finding === 1 ? "" : "s"}…</p>}
        {tab === "home" && <Home wines={shown} open={setOpen} onLoadSamples={DEMO && !TOUR ? loadSamples : undefined} />}
        {tab === "cellar" && <Cellar wines={shown} open={setOpen} />}
        {/* Kept mounted while you look at other tabs, so a photo being read isn't cancelled. */}
        <div hidden={tab !== "add"}>
          <AddFlow
            key={addKey}
            onState={setAddState}
            done={(saved) => { reload(); setAddKey((k) => k + 1); setAddState("idle"); setTab("home"); fillWindows(saved); }}
          />
        </div>
        {addState !== "idle" && tab !== "add" && (
          <button className="add-banner" onClick={() => setTab("add")}>
            {addState === "working" ? "Still looking up your bottles… tap to watch" : "Your bottles are ready to confirm. Tap to review."}
          </button>
        )}
        {tab === "pick" && <Picker wines={shown} open={setOpen} />}
        {tab === "mine" && (
          <Mine wines={shown} open={setOpen} canShare={!DEMO} footer={!DEMO && <button className="link" onClick={() => signOut()}>Sign out</button>} />
        )}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`${tab === t.id ? "on" : ""} ${t.id === "add" ? "add-tab" : ""}`} onClick={() => setTab(t.id)}>
            {t.id === "add" ? <span className={`circle ${addState !== "idle" ? "pulse" : ""}`}>{t.icon}</span> : t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      {open && <Detail key={open.id} wine={open} close={() => setOpen(null)} changed={reload} />}
      {pendingDelete && (
        <div className="toast">
          <span>Deleted {wineTitle(pendingDelete)}</span>
          <button onClick={undoDelete}>Undo</button>
        </div>
      )}
    </div>
    </DeleteContext.Provider>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="login">
      <div className="login-mark"><Wordmark size={44} id="wm-login" /></div>
      <p className="subtitle">What to open now.</p>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setErr(null);
          try { await signIn(email, password); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
        }}
      >
        <input type="email" autoComplete="username" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        {err && <p className="error">{err}</p>}
      </form>
    </div>
  );
}
