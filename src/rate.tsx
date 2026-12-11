import { useState } from "react";
import type { Verdict, Wine } from "./types";
import { VERDICT_INFO, VERDICT_ORDER, WORD_GROUPS } from "./types";

export function VerdictBadge({ verdict }: { verdict: Verdict | null }) {
  if (!verdict) return null;
  const v = VERDICT_INFO[verdict];
  return <span className="badge verdict" style={{ background: v.tint, color: v.text ?? v.color }}>{v.label}</span>;
}

export type Rating = { verdict: Verdict | null; words: string[]; where: string; with_whom: string; note: string };
export const emptyRating = (where = ""): Rating => ({ verdict: null, words: [], where, with_whom: "", note: "" });

/** The rating fields to save on a wine you drank or tasted. */
export function ratingPatch(r: Rating): Partial<Wine> {
  return {
    verdict: r.verdict, words: r.words, consumed_where: r.where.trim() || null,
    with_whom: r.with_whom.trim() || null, note: r.note.trim() || null,
    consumed_date: new Date().toISOString().slice(0, 10),
  };
}

/** One required verdict, then optional words to tap, a note, where and who with. */
export function RateForm({ value, onChange, whereLabel = "Where" }: { value: Rating; onChange: (r: Rating) => void; whereLabel?: string }) {
  const [more, setMore] = useState(false);
  const set = (p: Partial<Rating>) => onChange({ ...value, ...p });
  const toggle = (w: string) => set({ words: value.words.includes(w) ? value.words.filter((x) => x !== w) : [...value.words, w] });
  // First the group that fits the verdict, plus Value; the rest behind "More words".
  const first = WORD_GROUPS.filter((g) => (g.after && value.verdict && g.after.includes(value.verdict)) || g.id === "value");
  const rest = WORD_GROUPS.filter((g) => !first.includes(g) && !g.after);
  // Words already tapped in a hidden group stay visible.
  const shown = more ? [...first, ...rest] : [...first, ...rest.filter((g) => g.words.some((w) => value.words.includes(w)))];
  return (
    <div className="rate">
      <div className="verdicts">
        {VERDICT_ORDER.map((v) => (
          <button key={v} type="button" className={`verdict-btn ${value.verdict === v ? "on" : ""}`}
            style={value.verdict === v ? { background: VERDICT_INFO[v].color, borderColor: VERDICT_INFO[v].color } : undefined}
            onClick={() => set({ verdict: v })}>
            <span className="v-label">{VERDICT_INFO[v].label}</span>
            <span className="v-test">{VERDICT_INFO[v].test}</span>
          </button>
        ))}
      </div>
      {value.verdict && (
        <>
          <p className="muted small">Anything else? Tap any words, or skip.</p>
          {shown.map((g) => (
            <div key={g.id} className="word-group">
              <div className="word-title">{g.title}</div>
              <div className="chips">
                {g.words.map((w) => (
                  <button key={w} type="button" className={`chip small-chip ${value.words.includes(w) ? "on" : ""}`} onClick={() => toggle(w)}>{w}</button>
                ))}
              </div>
            </div>
          ))}
          {!more && <button type="button" className="link" onClick={() => setMore(true)}>More words (body, flavours, finish, next time)</button>}
          <input placeholder={whereLabel} value={value.where} onChange={(e) => set({ where: e.target.value })} />
          <input placeholder="Who with (optional)" value={value.with_whom} onChange={(e) => set({ with_whom: e.target.value })} />
          <textarea rows={2} placeholder="A line to remember it by (optional)" value={value.note} onChange={(e) => set({ note: e.target.value })} />
        </>
      )}
    </div>
  );
}
