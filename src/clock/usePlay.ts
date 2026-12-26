import { useEffect, useRef, useState } from "preact/hooks";
import type { Day } from "../core/types.ts";
import { land, type Change } from "./changes.ts";
import { nextHour, quarterAt, remaining, schedule } from "./play.ts";

const STEP_MS = 700;

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Playing {
  day: Day | null;
  minute: number;
  change: Change | null;
  onMinute(minute: number): void;
}

/**
 * Plays the day from the chosen minute to midnight. A touch anywhere but on the button stops
 * it, and pressing the button again goes on from where it stopped. With reduced motion it
 * steps by whole hours.
 */
export function usePlay(now: Playing, date: string, city: string) {
  const [playing, setPlaying] = useState(false);
  const latest = useRef(now);
  latest.current = now;

  useEffect(() => {
    if (!playing) return;
    const { day, minute, onMinute } = latest.current;
    const stop = () => setPlaying(false);
    const touched = (e: Event) => {
      if (!(e.target as Element).closest("[data-play]")) stop();
    };
    document.addEventListener("pointerdown", touched, true);
    const cleanup = () => document.removeEventListener("pointerdown", touched, true);
    const move = (to: number) => {
      const at = land(to, latest.current.change);
      if (at !== latest.current.minute) latest.current.onMinute(at);
    };

    if (reduced()) {
      let at = minute >= 23 * 60 ? 0 : minute;
      move(at);
      const timer = setInterval(() => {
        at = nextHour(at);
        if (at >= 1440) return stop();
        move(at);
      }, STEP_MS);
      return () => {
        clearInterval(timer);
        cleanup();
      };
    }

    const starts = schedule(day);
    const first = minute >= 1425 ? 0 : Math.floor(minute / 15);
    if (first * 15 !== minute) onMinute(first * 15);
    const began = performance.now();
    let frame = 0;
    const step = (t: number) => {
      const ms = t - began;
      move(quarterAt(starts, first, ms) * 15);
      if (ms >= remaining(starts, first)) return stop();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      cleanup();
    };
  }, [playing]);

  useEffect(() => setPlaying(false), [date, city]);

  return {
    playing,
    toggle: () => setPlaying((on) => !on),
    stop: () => setPlaying(false),
  };
}
