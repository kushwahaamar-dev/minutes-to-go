import { useEffect, useRef } from "preact/hooks";
import { TYPE, paletteAt } from "../look/index.ts";
import { useSpeech } from "../words/context.ts";
import type { ClockProps } from "./props.ts";
import { drawSkyline, xOf, type Grid } from "./skyline.ts";

type SkyProps = Pick<
  ClockProps,
  "day" | "minute" | "dark" | "sun" | "cornerDay" | "onMinute"
> & { onTouch(): void };

const QUARTER = 15;
const snap = (minute: number) =>
  Math.min(1425, Math.max(0, Math.round(minute / QUARTER) * QUARTER));

/** "12 am" stays as it is, and on 24 hours the ticks are 0, 6, 12, 18 and 24. */
const tick = (time: string, hour: number) => (/m$/.test(time) ? time : String(hour));

/** The clock: drag or tap anywhere on it, or use the arrow keys. */
export function Skyline(p: SkyProps) {
  const { w, f } = useSpeech();
  const canvas = useRef<HTMLCanvasElement>(null);
  const ticks = useRef<HTMLDivElement>(null);
  const grid = useRef<Grid | null>(null);
  const dragging = useRef(false);

  useEffect(() => {
    const el = canvas.current!;
    const paint = () => {
      // The page can change under a resize that was already on its way.
      if (!ticks.current) return;
      const drawn = drawSkyline(el, {
        day: p.day,
        sun: p.sun,
        minute: p.minute,
        cornerDay: p.cornerDay,
        palette: paletteAt(p.dark),
        flag: {
          text: f.time(p.minute),
          font: `${TYPE.plain.strong} ${Math.round(12 * (window.devicePixelRatio || 1))}px "${TYPE.plain.family}", ${TYPE.plain.fallback}`,
        },
      });
      grid.current = drawn;
      const dpr = window.devicePixelRatio || 1;
      for (const [i, el] of [...ticks.current.children].entries())
        (el as HTMLElement).style.left = `${xOf(drawn, i * 360) / dpr}px`;
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    return () => observer.disconnect();
  });

  const at = (e: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const { left, right } = grid.current!;
    p.onMinute(snap((((e.clientX - box.left) * dpr - left) / (right - left)) * 1440));
  };

  const keys: Record<string, (m: number) => number> = {
    ArrowLeft: (m) => m - QUARTER,
    ArrowDown: (m) => m - QUARTER,
    ArrowRight: (m) => m + QUARTER,
    ArrowUp: (m) => m + QUARTER,
    PageDown: (m) => m - 60,
    PageUp: (m) => m + 60,
    Home: () => 0,
    End: () => 1425,
  };

  return (
    <div
      class="skyline"
      role="slider"
      tabIndex={0}
      aria-label={w.clock.slider}
      aria-valuemin={0}
      aria-valuemax={1425}
      aria-valuenow={snap(p.minute)}
      aria-valuetext={f.time(p.minute)}
      onKeyDown={(e) => {
        const move = keys[e.key];
        if (!move) return;
        e.preventDefault();
        p.onTouch();
        p.onMinute(snap(move(p.minute)));
      }}
    >
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          p.onTouch();
          at(e);
        }}
        onPointerMove={(e) => dragging.current && at(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      />
      <div class="ticks" ref={ticks} aria-hidden="true">
        {[0, 6, 12, 18, 24].map((h) => (
          <span key={h}>{tick(f.time(h * 60), h)}</span>
        ))}
      </div>
    </div>
  );
}
