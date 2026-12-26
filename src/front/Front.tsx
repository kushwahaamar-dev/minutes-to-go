import { useEffect, useRef } from "preact/hooks";
import { DAY, NIGHT } from "../look/index.ts";
import { drawFront } from "./draw.ts";
import type { FrontProps } from "./props.ts";
import "./front.css";

export function Front(p: FrontProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const paint = () => drawFront(el, p.states, p.dark >= 0.5 ? NIGHT : DAY);
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    return () => observer.disconnect();
  });
  return <canvas class="front" ref={canvas} role="img" aria-label={p.label} />;
}
