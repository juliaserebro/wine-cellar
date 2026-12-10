import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Wine } from "./types";
import { DEMO, getSession, insertWines, listWines, onAuthChange, signIn, signOut } from "./data";
import { SEED } from "./seed";
import { Home } from "./Home";
import { Cellar } from "./Cellar";
import { Picker } from "./Picker";
import { AddFlow } from "./AddFlow";
import { LogView } from "./LogView";
import { Detail } from "./Detail";

type Tab = "home" | "cellar" | "add" | "pick" | "log";
const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: "home", icon: "⏳", label: "Drink soon" },
  { id: "cellar", icon: "🍾", label: "Cellar" },
  { id: "add", icon: "＋", label: "Add" },
  { id: "pick", icon: "✨", label: "Pick" },
  { id: "log", icon: "📖", label: "Log" },
];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(DEMO);
  const [tab, setTab] = useState<Tab>("home");
  const [wines, setWines] = useState<Wine[]>([]);
  const [open, setOpen] = useState<Wine | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [addKey, setAddKey] = useState(0);

  useEffect(() => {
    if (DEMO) return;
    getSession().then((s) => { setSession(s); setAuthReady(true); });
    return onAuthChange(setSession);
  }, []);

  const signedIn = DEMO || !!session;

  const reload = useCallback(async () => {
    try { setWines(await listWines()); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }, []);

  useEffect(() => { if (signedIn) reload(); }, [signedIn, reload]);

  if (!authReady) return null;
  if (!signedIn) return <Login />;

  const loadSamples = async () => { await insertWines(SEED); reload(); };

  return (
    <div className="app">
      {DEMO && <div className="demo-bar">Demo mode: data stays on this device and AI is off until Supabase is connected.</div>}
      <main>
        {err && <p className="error">{err}</p>}
        {tab === "home" && <Home wines={wines} open={setOpen} onLoadSamples={loadSamples} />}
        {tab === "cellar" && <Cellar wines={wines} open={setOpen} />}
        {tab === "add" && <AddFlow key={addKey} done={() => { reload(); setAddKey((k) => k + 1); setTab("home"); }} />}
        {tab === "pick" && <Picker wines={wines} open={setOpen} />}
        {tab === "log" && (
          <>
            <LogView wines={wines} open={setOpen} />
            {!DEMO && <button className="link" onClick={() => signOut()}>Sign out</button>}
          </>
        )}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? "on" : ""} onClick={() => setTab(t.id)}>
            <span className="tab-icon">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      {open && <Detail key={open.id} wine={open} close={() => setOpen(null)} changed={reload} />}
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="login">
      <img src="./icon-192.png" alt="" width={72} height={72} />
      <h1>Cellar</h1>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setErr(null);
          try { await signIn(email, password); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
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
