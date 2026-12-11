import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import type { LabelResult, NewWine, Wine } from "./types";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || SUPABASE_URL;
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || SUPABASE_PUBLISHABLE_KEY;

/** Show-around link (?tour): a read-only copy of the cellar for friends. Works like demo mode. */
export const TOUR = typeof location !== "undefined" && new URLSearchParams(location.search).has("tour");

/** Demo mode: no Supabase configured yet, or the show-around. Data stays in this browser only and AI is off. */
export const DEMO = TOUR || !url || !key;

export const supabase: SupabaseClient | null = DEMO ? null : createClient(url!, key!);

// ---------- auth ----------

export async function getSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export function onAuthChange(cb: (s: Session | null) => void) {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((_e, s) => cb(s));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase!.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  await supabase?.auth.signOut();
}

// ---------- wines ----------

const LS_KEY = TOUR ? "winow-tour-wines" : "cellar-demo-wines";
const TOUR_URL = url ? `${url}/storage/v1/object/public/share/tour.json` : null;

/** Show-around: load the shared copy. A visitor's own changes stay until a newer copy is shared. */
async function tourLoad(): Promise<Wine[]> {
  if (!TOUR_URL) return [];
  const r = await fetch(`${TOUR_URL}?t=${Date.now()}`);
  if (!r.ok) throw new Error("The show-around copy isn't ready yet.");
  const copy = (await r.json()) as { version: string; wines: Wine[] };
  if (localStorage.getItem("winow-tour-version") !== copy.version || !demoLoad().length) {
    // A big cellar with photos can be more than the browser lets a site store; then the copy lives in memory.
    if (demoSave(copy.wines)) localStorage.setItem("winow-tour-version", copy.version);
    else localStorage.removeItem("winow-tour-version");
  }
  return demoLoad();
}

const SHARE_SKIP: (keyof Wine)[] = ["price_paid", "where_bought", "with_whom"];

/** Shrink a stored photo to a small embedded image, so it shows without signing in. */
async function embedPhoto(path: string | null): Promise<string | null> {
  if (!path) return null;
  const u = path.startsWith("data:") ? path : await photoUrl(path);
  if (!u) return null;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = u;
  await img.decode();
  const scale = Math.min(1, 320 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7);
}

/** Publish the show-around copy: all wines without prices paid, shops or who you drank with; photos embedded. */
export async function publishShareCopy(wines: Wine[], progress?: (done: number) => void): Promise<string> {
  if (!supabase) throw new Error("Sign in to share.");
  const out: Wine[] = [];
  for (const w of wines) {
    const copy = { ...w } as Record<string, unknown>;
    for (const k of SHARE_SKIP) copy[k] = null;
    delete copy.user_id;
    try { copy.stock_photo_path = await embedPhoto(w.stock_photo_path); } catch { copy.stock_photo_path = null; }
    // The label photo only shows when there is no bottle photo.
    try { copy.photo_path = copy.stock_photo_path ? null : await embedPhoto(w.photo_path); } catch { copy.photo_path = null; }
    out.push(copy as unknown as Wine);
    progress?.(out.length);
  }
  const body = JSON.stringify({ version: new Date().toISOString(), wines: out });
  const { error } = await supabase.storage.from("share").upload("tour.json", new Blob([body], { type: "application/json" }), { upsert: true, contentType: "application/json", cacheControl: "60" });
  if (error) throw error;
  return shareLink();
}

export const shareLink = () => `${location.origin}${location.pathname}?tour`;
let memWines: Wine[] | null = null;
function demoLoad(): Wine[] {
  if (memWines) return memWines;
  try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch { return []; }
}
/** Saves on the phone; if it's too big for the browser, keeps it in memory for this visit. Returns whether it was stored. */
function demoSave(w: Wine[]): boolean {
  memWines = w;
  try { localStorage.setItem(LS_KEY, JSON.stringify(w)); return true; }
  catch { try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ } return false; }
}

export async function listWines(): Promise<Wine[]> {
  if (TOUR) return localStorage.getItem("winow-tour-version") && sessionStorage.getItem("winow-tour-loaded") ? demoLoad() : tourLoad().then((w) => { sessionStorage.setItem("winow-tour-loaded", "1"); return w; });
  if (!supabase) return demoLoad();
  const { data, error } = await supabase.from("wines").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data as Wine[];
}

export async function insertWines(wines: NewWine[]): Promise<Wine[]> {
  if (!supabase) {
    const now = new Date().toISOString();
    const created = wines.map((w) => ({ ...w, id: crypto.randomUUID(), created_at: now }));
    demoSave([...created, ...demoLoad()]);
    return created;
  }
  const { data, error } = await supabase.from("wines").insert(wines).select();
  if (error) throw error;
  return data as Wine[];
}

export async function updateWine(id: string, patch: Partial<Wine>): Promise<void> {
  if (!supabase) {
    demoSave(demoLoad().map((w) => (w.id === id ? { ...w, ...patch } : w)));
    return;
  }
  const { error } = await supabase.from("wines").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteWine(id: string): Promise<void> {
  if (!supabase) {
    demoSave(demoLoad().filter((w) => w.id !== id));
    return;
  }
  const { error } = await supabase.from("wines").delete().eq("id", id);
  if (error) throw error;
}

// ---------- photos ----------

export async function uploadPhoto(blob: Blob): Promise<string> {
  if (!supabase) {
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.readAsDataURL(blob);
    });
  }
  const { data: u } = await supabase.auth.getUser();
  const path = `${u.user!.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("labels").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}

const urlCache = new Map<string, string>();
export async function photoUrl(path: string): Promise<string | null> {
  if (path.startsWith("data:")) return path;
  if (!supabase) return null;
  if (urlCache.has(path)) return urlCache.get(path)!;
  const { data } = await supabase.storage.from("labels").createSignedUrl(path, 60 * 60 * 24);
  if (data?.signedUrl) urlCache.set(path, data.signedUrl);
  return data?.signedUrl ?? null;
}

// ---------- AI (Supabase Edge Function "wine-ai") ----------

async function ai<T>(body: Record<string, unknown>): Promise<T> {
  if (TOUR) throw new Error("Claude is switched off in the show-around. In the real app, Claude does this part.");
  if (!supabase) throw new Error("AI features turn on once Supabase is connected. This preview is demo mode.");
  const { data, error } = await supabase.functions.invoke("wine-ai", { body });
  if (error) {
    const status = (error as { context?: Response }).context?.status;
    if (status === 404) throw new Error("The AI helper isn't set up in Supabase yet (Edge Function \"wine-ai\" not found).");
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      const j = ctx ? await ctx.json() : null;
      if (j?.error) msg = j.error;
    } catch { /* keep default message */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export function readLabels(imageBase64: string, width: number, height: number) {
  return ai<{ wines: LabelResult[] }>({ action: "read_labels", image_base64: imageBase64, media_type: "image/jpeg", width, height });
}

/** Web lookup for one wine. With wantPhoto, also finds and stores a clean bottle photo. */
export function researchWine(wine: Partial<Wine>, wantPhoto = false, fresh = false) {
  return ai<{ wine: Partial<Wine> }>({ action: "research", wine, want_photo: wantPhoto, fresh });
}

export function priceWine(wine: Partial<Wine>) {
  return ai<{ price: Partial<Wine> }>({ action: "price", wine });
}

export function rateWines(bottles: unknown[]) {
  return ai<{ ratings: { id: string; level: Wine["level"]; price_tier: number; level_note: string | null }[] }>({ action: "rate", bottles });
}

export function pickBottles(occasion: string, bottles: unknown[], taste?: unknown[]) {
  return ai<{ picks: { id: string; reason: string }[] }>({ action: "pick", occasion, bottles, taste });
}

export type ListPick = { wine: string; price: string | null; kind: "for_you" | "rare_chance" | "good_value" | "worth_the_splurge"; why: string; price_note: string | null };

/** Sommelier: picks from a restaurant wine list (photos and/or typed names) by the owner's taste. */
export function pickFromList(images: string[], text: string, occasion: string, taste: unknown[]) {
  return ai<{ choice: string | null; picks: ListPick[] }>({ action: "wine_list", images, text, occasion, taste });
}

export type TastePortrait = { portrait: string; keeps_loving: string[]; lately: string | null; change: string | null; try_next: { wine: string; why: string }[] };

/** Claude's short portrait of the owner's taste, from every rated wine. */
export function describeTaste(taste: unknown[]) {
  return ai<TastePortrait>({ action: "taste", taste });
}
