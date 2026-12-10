import type { Level } from "./types";

// WINOW brand pieces: the wordmark (WI in ink, NOW in wine red, the O drawn as a wine-glass stain)
// and the small drawn marks for wine levels.

export const INK = "#1d1a17";
export const WINE = "#7b1e34";
export const GOLD = "#a77b1f";

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  const large = (((a1 - a0) % 360) + 360) % 360 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** A stroke that tapers at both ends and swells unevenly, like a dried wine edge. */
function taper(cx: number, cy: number, r: number, a0: number, a1: number, wmax: number, color: string, op: number) {
  let s = "";
  const n = 60;
  for (let i = 0; i < n; i++) {
    const t = i / n, a = a0 + (a1 - a0) * t, b = a0 + ((a1 - a0) * (i + 1.4)) / n;
    const prof = Math.min(1, Math.min(t, 1 - t) * 5) * (0.65 + 0.35 * Math.sin(t * Math.PI * 2.3 + 1));
    s += `<path d="${arc(cx, cy, r, a, b)}" stroke="${color}" stroke-width="${(0.5 + wmax * prof).toFixed(2)}" opacity="${op}"/>`;
  }
  return s;
}

/** The stain-ring "O": open on one side, darker at the edge, with a faint second ring. */
export function ringSvg(id: string, color = WINE, weight = 1) {
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible" aria-hidden="true">
<defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3.5"/></filter>
<filter id="${id}w" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="4"/><feGaussianBlur stdDeviation="1.6"/></filter></defs>
<g filter="url(#${id}w)" fill="none"><path d="${arc(50, 51, 33.5, -30, 232)}" stroke="${color}" stroke-width="9" opacity=".10"/></g>
<g filter="url(#${id})" fill="none" stroke-linecap="round">${taper(50, 50, 38.5, -52, 248, 3.6 * weight, color, 0.92)}${taper(50, 51.2, 37.8, 20, 170, 1.8 * weight, color, 0.55)}<path d="${arc(50, 50, 38.5, 256, 266)}" stroke="${color}" stroke-width="1" opacity=".45"/></g>
<g filter="url(#${id}w)" fill="none"><path d="${arc(55, 47, 38.6, 175, 255)}" stroke="${color}" stroke-width="1.3" opacity=".28"/></g></svg>`;
}

/** WINOW wordmark. `size` is the letter height in px. */
export function Wordmark({ size = 22, id }: { size?: number; id: string }) {
  const ring = size * 0.9;
  return (
    <span className="wordmark" style={{ fontSize: size }} aria-label="WINOW">
      <span style={{ color: INK }}>WI</span>
      <span style={{ color: WINE }}>N</span>
      <span
        className="wordmark-o"
        style={{ width: ring, height: ring, margin: `0 ${size * 0.06}px 0 ${size * 0.02}px` }}
        dangerouslySetInnerHTML={{ __html: ringSvg(id, WINE, size < 30 ? 2.6 : 1) }}
      />
      <span style={{ color: WINE }}>W</span>
    </span>
  );
}

/** Small drawn mark per level: none for Everyday, compass, sparkle, diamond. Gold for Special and Collector. */
export function LevelMark({ level, size = 13 }: { level: Level; size?: number }) {
  const c = level === "special" || level === "collector" ? GOLD : INK;
  if (level === "discovery")
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5l-2 5-5 2 2-5z" fill={c} />
      </svg>
    );
  if (level === "special")
    return (
      <svg width={size + 1} height={size + 1} viewBox="0 0 24 24" fill={c} aria-hidden>
        <path d="M12 1.5l2.2 7.3 7.3 2.2-7.3 2.2L12 20.5l-2.2-7.3L2.5 11l7.3-2.2z" />
        <path d="M20 15l.8 2.2 2.2.8-2.2.8L20 21l-.8-2.2-2.2-.8 2.2-.8z" />
      </svg>
    );
  if (level === "collector")
    return (
      <svg width={size + 1} height={size + 1} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" aria-hidden>
        <path d="M6 3h12l4 6-10 12L2 9z" fill={c} fillOpacity=".25" />
        <path d="M2 9h20M9 3l3 18 3-18" />
      </svg>
    );
  return null;
}
