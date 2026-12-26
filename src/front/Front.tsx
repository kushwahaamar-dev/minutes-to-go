import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { paletteAt } from "../look/index.ts";
import { useSpeech } from "../words/context.ts";
import { drawFront } from "./draw.ts";
import { cellOf, layoutOf, slotAt, type Layout } from "./layout.ts";
import { arrange, westToEast } from "./order.ts";
import type { FrontProps } from "./props.ts";
import "./front.css";

const dprNow = () => window.devicePixelRatio || 1;

/** The tip stands over the window it is about, or under it near the top, and never leaves the screen. */
function tipAt(el: HTMLCanvasElement, where: { x: number; y: number; h: number }) {
  const rect = el.getBoundingClientRect();
  const x = rect.left + where.x;
  const y = rect.top + where.y;
  const below = y < 56;
  return {
    left: `${Math.min(Math.max(x, 112), Math.max(112, window.innerWidth - 112))}px`,
    top: `${below ? y + where.h + 6 : y - 6}px`,
    transform: below ? "translateX(-50%)" : "translate(-50%, -100%)",
  };
}

export function Front(p: FrontProps) {
  const { w } = useSpeech();
  const canvas = useRef<HTMLCanvasElement>(null);
  const layout = useRef<Layout | null>(null);
  const [at, setAt] = useState<{ slot: number; by: "pointer" | "keys" } | null>(null);

  const west = useMemo(() => westToEast(p.toilets), [p.toilets]);
  const dpr = dprNow();
  const size = p.size;
  const lay = useMemo(
    () =>
      layoutOf(p.toilets.length, { width: p.cols * (size.w + size.gx) - size.gx }, size),
    [p.toilets.length, p.cols, p.size],
  );
  const placed = useMemo(
    () => arrange(p.toilets, west, lay.rows),
    [p.toilets, west, lay.rows],
  );
  const cssWidth = lay.width / dpr;

  useEffect(() => {
    const el = canvas.current!;
    el.width = lay.width;
    el.height = lay.height;
    layout.current = lay;
    const g = el.getContext("2d")!;
    drawFront(
      g,
      lay,
      placed,
      p.states,
      paletteAt(p.dark),
      at?.by === "keys" ? at.slot : -1,
    );
  });

  const slotOf = (e: PointerEvent | MouseEvent) => {
    const el = canvas.current!;
    const rect = el.getBoundingClientRect();
    return slotAt(
      layout.current!,
      placed.length,
      (e.clientX - rect.left) * dpr,
      (e.clientY - rect.top) * dpr,
    );
  };

  const move = (slot: number) => {
    const last = placed.length - 1;
    setAt({ slot: Math.min(last, Math.max(0, slot)), by: "keys" });
  };
  const keys: Record<string, (s: number) => number> = {
    ArrowDown: (s) => s + 1,
    ArrowUp: (s) => s - 1,
    ArrowRight: (s) => s + lay.rows,
    ArrowLeft: (s) => s - lay.rows,
    Home: () => 0,
    End: () => placed.length - 1,
  };

  const shown = at && at.slot < placed.length ? at.slot : -1;
  const toilet = shown >= 0 ? p.toilets[placed[shown]!]! : null;
  const where =
    shown >= 0 && layout.current
      ? (() => {
          const { x, y } = cellOf(layout.current, shown);
          return { x: x / dpr, y: y / dpr, h: layout.current.size.h / dpr };
        })()
      : null;
  const state = shown >= 0 ? p.states[placed[shown]!]! : null;

  return (
    <div
      class="front-box"
      style={{ width: `${cssWidth}px`, height: `${lay.height / dpr}px` }}
    >
      <canvas
        class="front"
        ref={canvas}
        style={{ width: `${cssWidth}px`, height: `${lay.height / dpr}px` }}
        role="img"
        aria-label={p.label}
        tabIndex={p.onPick ? 0 : undefined}
        onPointerMove={(e) => {
          const slot = slotOf(e);
          setAt(slot < 0 ? null : { slot, by: "pointer" });
        }}
        onPointerLeave={() => setAt((a) => (a?.by === "pointer" ? null : a))}
        onClick={(e) => {
          const slot = slotOf(e);
          if (slot >= 0) p.onPick?.(placed[slot]!);
        }}
        onFocus={() => setAt((a) => a ?? { slot: 0, by: "keys" })}
        onBlur={() => setAt((a) => (a?.by === "keys" ? null : a))}
        onKeyDown={(e) => {
          if (shown >= 0 && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            p.onPick?.(placed[shown]!);
            return;
          }
          const step = keys[e.key];
          if (!step) return;
          e.preventDefault();
          move(step(shown < 0 ? 0 : shown));
        }}
      />
      {toilet && where && state && canvas.current && (
        <p class="front-tip fact" role="status" style={tipAt(canvas.current, where)}>
          <b>{toilet.name}</b>
          {toilet.where && toilet.where !== toilet.name ? (
            <span>{toilet.where}</span>
          ) : null}
          <span>{w.front.state[state]}</span>
        </p>
      )}
    </div>
  );
}
