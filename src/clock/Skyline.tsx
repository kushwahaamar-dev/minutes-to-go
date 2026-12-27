import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { TYPE } from "../look/index.ts";
import { useSpeech } from "../words/context.ts";
import { land, type Change } from "./changes.ts";
import { forcedInks, inksAt } from "./inks.ts";
import type { ClockProps } from "./props.ts";
import { drawSkyline, xOf, type Grid } from "./skyline.ts";
import { observeSize } from "../app/observe.ts";

type SkyProps = Pick<
  ClockProps,
  "day" | "minute" | "dark" | "sun" | "cornerDay" | "onMinute"
> & {
  /** The night the clocks change, if it is one. */
  change: Change | null;
  /** What a screen reader says for the chosen minute. */
  valueText: string;
  /** Called when the visitor touches the clock, so that playing stops. */
  onTouch(): void;
};

const QUARTER = 15;
const LAST = 1425;
/** A finger has to travel this far sideways before it moves the time and not the page. */
const SLOP = 8;

export const snap = (minute: number) =>
  Math.min(LAST, Math.max(0, Math.round(minute / QUARTER) * QUARTER));

/** "12 am" stays as it is, and on 24 hours the ticks are 0, 6, 12, 18 and 24. */
const tick = (time: string, hour: number) => (/m$/.test(time) ? time : String(hour));

/** Where larger text makes the hours run into each other, only every other one stays. */
function hideCrowded(labels: HTMLElement[]) {
  const boxes = () => labels.map((l) => l.getBoundingClientRect());
  const crowded = (keep: number[]) =>
    keep.some((k, n) => n > 0 && boxes()[keep[n - 1]!]!.right + 6 > boxes()[k]!.left);
  const all = labels.map((_, i) => i);
  const keep = [all, [0, 2, 4], [0, 4]].find((set) => !crowded(set)) ?? [0, 4];
  for (const [i, l] of labels.entries())
    l.style.visibility = keep.includes(i) ? "visible" : "hidden";
}

/** The clock: drag sideways or tap anywhere on it, or use the keys. */
export function Skyline(p: SkyProps) {
  const { w, f } = useSpeech();
  const canvas = useRef<HTMLCanvasElement>(null);
  const ticks = useRef<HTMLDivElement>(null);
  const grid = useRef<Grid | null>(null);
  const touch = useRef<{ id: number; x: number; y: number; moving: boolean } | null>(
    null,
  );
  const [unit, setUnit] = useState(1);
  /** Fingers on the clock. Two of them are a pinch to zoom, which does nothing to the hour. */
  const fingers = useRef(new Set<number>());

  useLayoutEffect(() => {
    const el = canvas.current!;
    const paint = () => {
      // The page can change under a resize that was already on its way.
      if (!ticks.current) return;
      const dpr = window.devicePixelRatio || 1;
      const text =
        parseFloat(getComputedStyle(document.documentElement).fontSize) /
          TYPE.size.text || 1;
      const drawn = drawSkyline(el, {
        day: p.day,
        minute: p.minute,
        cornerDay: p.cornerDay,
        change: p.change,
        inks: forcedInks() ?? inksAt(p.dark, p.sun),
        flag: {
          text: f.time(p.minute),
          scale: text,
          font: `${TYPE.plain.strong} ${Math.round(13 * text * dpr)}px "${TYPE.plain.family}", ${TYPE.plain.fallback}`,
        },
      });
      grid.current = drawn.grid;
      setUnit(drawn.unit);
      const labels = [...ticks.current!.children] as HTMLElement[];
      for (const [i, label] of labels.entries()) {
        label.style.left = `${xOf(drawn.grid, i * 360) / dpr}px`;
        label.style.visibility = "visible";
      }
      hideCrowded(labels);
    };
    paint();
    const observer = observeSize(paint);
    observer.observe(el);
    return () => observer.disconnect();
  });

  const at = (e: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const { left, right } = grid.current!;
    const minute = snap((((e.clientX - box.left) * dpr - left) / (right - left)) * 1440);
    p.onMinute(land(minute, p.change, minute < p.minute ? -1 : 1));
  };

  const keys: Record<string, (m: number) => number> = {
    ArrowLeft: (m) => m - QUARTER,
    ArrowDown: (m) => m - QUARTER,
    ArrowRight: (m) => m + QUARTER,
    ArrowUp: (m) => m + QUARTER,
    PageDown: (m) => m - 60,
    PageUp: (m) => m + 60,
    Home: () => 0,
    End: () => LAST,
  };

  const release = (e: PointerEvent) => {
    const t = touch.current;
    touch.current = null;
    if (
      t &&
      !t.moving &&
      Math.abs(e.clientX - t.x) <= SLOP &&
      Math.abs(e.clientY - t.y) <= SLOP
    )
      at(e);
  };

  return (
    <div
      class="skyline"
      role="slider"
      tabIndex={0}
      aria-label={w.clock.slider}
      aria-valuemin={0}
      aria-valuemax={LAST}
      aria-valuenow={p.minute}
      aria-valuetext={p.valueText}
      onKeyDown={(e) => {
        const move = keys[e.key];
        if (!move) return;
        e.preventDefault();
        p.onTouch();
        const next = snap(move(p.minute));
        p.onMinute(land(next, p.change, next < p.minute ? -1 : 1));
      }}
    >
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          fingers.current.add(e.pointerId);
          if (fingers.current.size > 1) {
            touch.current = null;
            return;
          }
          const moving = e.pointerType !== "touch";
          touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moving };
          if (moving) {
            e.currentTarget.setPointerCapture(e.pointerId);
            at(e);
          }
        }}
        onPointerMove={(e) => {
          const t = touch.current;
          if (!t || t.id !== e.pointerId || fingers.current.size > 1) return;
          if (!t.moving) {
            const dx = Math.abs(e.clientX - t.x);
            if (dx <= SLOP || dx < Math.abs(e.clientY - t.y)) return;
            t.moving = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          at(e);
        }}
        onPointerUp={(e) => {
          const alone = fingers.current.size === 1;
          fingers.current.delete(e.pointerId);
          if (alone) release(e);
          else touch.current = null;
        }}
        onPointerCancel={(e) => {
          fingers.current.delete(e.pointerId);
          touch.current = null;
        }}
      />
      <div class="ticks" ref={ticks} aria-hidden="true">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{tick(f.time(h * 60), h)}</span>
        ))}
      </div>
      <p class="unit mute" aria-hidden="true">
        {w.clock.unit(f, unit)}
      </p>
    </div>
  );
}
