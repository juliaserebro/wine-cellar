/** Turns any thrown value (Error, Supabase error object, string) into readable text. */
export function errMsg(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  if (e && typeof e === "object") {
    const o = e as { message?: string; hint?: string; error_description?: string; error?: string };
    const main = o.message || o.error_description || o.error;
    if (main) return o.hint ? `${main} (${o.hint})` : main;
    try { return JSON.stringify(e); } catch { /* fall through */ }
  }
  return String(e);
}
