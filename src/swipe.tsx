import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import type { Wine } from "./types";

/** Lets any bottle row ask the app to delete a wine (with undo). */
export const DeleteContext = createContext<((w: Wine) => void) | null>(null);

const REVEAL = 88; // px the row slides to show the Delete button

/** iPhone-style row: swipe left to show Delete; a long swipe deletes straight away. */
export function SwipeRow({ wine, children }: { wine: Wine; children: ReactNode }) {
  const onDelete = useContext(DeleteContext);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; base: number; locked: "h" | "v" | null } | null>(null);
  const moved = useRef(false);

  if (!onDelete) return <>{children}</>;

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY, base: dx, locked: null };
    moved.current = false;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const s = start.current;
    if (!s) return;
    const t = e.touches[0];
    const mx = t.clientX - s.x, my = t.clientY - s.y;
    if (!s.locked) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      s.locked = Math.abs(mx) > Math.abs(my) ? "h" : "v";
    }
    if (s.locked !== "h") return;
    moved.current = true;
    setDragging(true);
    setDx(Math.min(0, Math.max(-window.innerWidth, s.base + mx)));
  };
  const onTouchEnd = () => {
    setDragging(false);
    if (!start.current || start.current.locked !== "h") return;
    if (dx < -window.innerWidth * 0.55) { setDx(-window.innerWidth); onDelete(wine); }
    else setDx(dx < -REVEAL / 2 ? -REVEAL : 0);
    start.current = null;
  };

  return (
    <div className="swipe">
      <button className="swipe-delete" style={{ width: Math.max(REVEAL, -dx) }} onClick={() => onDelete(wine)} aria-label="Delete">
        Delete
      </button>
      <div
        className="swipe-front"
        style={{ transform: `translateX(${dx}px)`, transition: dragging ? "none" : "transform 0.2s ease" }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClickCapture={(e) => {
          // A swipe isn't a tap; and tapping a revealed row just closes it.
          if (moved.current || dx !== 0) { e.stopPropagation(); e.preventDefault(); moved.current = false; setDx(0); }
        }}
      >
        {children}
      </div>
    </div>
  );
}
