import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { paletteAt } from "../look/index.ts";
import { useSpeech } from "../words/context.ts";
import { drawFront } from "./draw.ts";
import { cellOf, layoutOf, sizeOf, slotAt, type Layout } from "./layout.ts";
import { arrange, westToEast } from "./order.ts";
import type { FrontProps } from "./props.ts";
import "./front.css";

const MIN_HEIGHT = 64;
const dprNow = () => window.devicePixelRatio || 1;

export function Front(p: FrontProps) {
  const { w } = useSpeech();
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const layout = useRef<Layout | null>(null);
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<{ slot: number; by: "pointer" | "keys" } | null>(null);

  const west = useMemo(() => westToEast(p.toilets), [p.toilets]);
  const size = sizeOf(p.size, dprNow());
  const lay = useMemo(
    () => layoutOf(p.toilets.length, { width: Math.round(width * dprNow()) }, size),
    [p.toilets.length, width, p.size],
  );
  const placed = useMemo(
    () => arrange(p.toilets, west, lay.rows),
    [p.toilets, west, lay.rows],
  );
  const cssHeight = Math.max(MIN_HEIGHT, Math.ceil(lay.height / dprNow()));

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry!.contentRect.width)),
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current!;
    const dpr = dprNow();
    el.width = Math.max(1, Math.round(width * dpr));
    el.height = Math.round(cssHeight * dpr);
    const full = layoutOf(p.toilets.length, { width: el.width, height: el.height }, size);
    layout.current = full;
    const g = el.getContext("2d")!;
    drawFront(
      g,
      full,
      placed,
      p.states,
      paletteAt(p.dark),
      at?.by === "keys" ? at.slot : -1,
    );
  });

  const slotOf = (e: PointerEvent | MouseEvent) => {
    const el = canvas.current!;
    const rect = el.getBoundingClientRect();
    const dpr = dprNow();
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
          return {
            x: x / dprNow(),
            y: y / dprNow(),
            h: layout.current.size.h / dprNow(),
          };
        })()
      : null;
  const state = shown >= 0 ? p.states[placed[shown]!]! : null;

  return (
    <div class="front-box" ref={box}>
      <canvas
        class="front"
        ref={canvas}
        style={{ height: `${cssHeight}px` }}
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
      {toilet && where && state && (
        <p
          class="front-tip fact"
          role="status"
          style={{
            left: `${Math.min(Math.max(where.x, 110), Math.max(110, width - 110))}px`,
            top: `${where.y < 56 ? where.y + where.h + 6 : where.y - 6}px`,
            transform: where.y < 56 ? "translateX(-50%)" : "translate(-50%, -100%)",
          }}
        >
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
