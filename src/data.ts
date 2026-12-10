import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import type { LabelResult, NewWine, Wine } from "./types";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || SUPABASE_URL;
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || SUPABASE_PUBLISHABLE_KEY;

/** Demo mode: no Supabase configured yet. Data stays in this browser only and AI is off. */
export const DEMO = !url || !key;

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

const LS_KEY = "cellar-demo-wines";
function demoLoad(): Wine[] {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || "[]"); } catch { return []; }
}
function demoSave(w: Wine[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(w));
}

export async function listWines(): Promise<Wine[]> {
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

export function pickBottles(occasion: string, bottles: unknown[]) {
  return ai<{ picks: { id: string; reason: string }[] }>({ action: "pick", occasion, bottles });
}
