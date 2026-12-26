import type { ComponentChildren, Ref } from "preact";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import "./sheet.css";

export interface SheetProps {
  /** What is in the sheet, or null when it is closed. Focus moves in when this changes. */
  kind: string | null;
  title: string;
  closeLabel: string;
  /** On a phone the sheet covers the clock. With this, a button lowers it to its bar and raises it again. */
  lowering?: { lower: string; raise: string } | undefined;
  onClose(): void;
  /** The element, for whoever needs to know how far it reaches into the map. */
  boxRef: Ref<HTMLElement>;
  children: ComponentChildren;
}

/** Where the sheet lies over the map: a phone held upright. On a laptop and a phone on its side it fills the column. */
const OVERLAY =
  "(max-width: 899px) and (not ((orientation: landscape) and (max-height: 480px)))";

/** A sheet dragged down more than this, or flicked down faster, closes. */
const DRAG_PX = 72;
const FLICK_PX_PER_MS = 0.6;

/** True when the last thing the visitor did was press a key: only then does a heading that takes focus from the page show its frame. */
let usedKeyboard = false;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", () => (usedKeyboard = true), true);
  document.addEventListener("pointerdown", () => (usedKeyboard = false), true);
}

/** The sheet over the lower part of the map. It is never modal: the map above it stays in use. */
export function Sheet(p: SheetProps) {
  const id = useId();
  const box = useRef<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<Element | null>(null);
  const close = useRef(p.onClose);
  close.current = p.onClose;
  const open = p.kind !== null;
  const [low, setLow] = useState(false);
  useEffect(() => setLow(false), [p.kind]);
  // Read while rendering: by the time effects run, a child may already have taken focus.
  if (open && opener.current === null) opener.current = document.activeElement;

  useEffect(() => {
    if (open && !box.current?.contains(document.activeElement))
      heading.current?.focus({ focusVisible: usedKeyboard } as FocusOptions);
  }, [p.kind]);

  useEffect(() => {
    if (open) return;
    const back = opener.current;
    opener.current = null;
    // The closed sheet may still hold the focus for a moment: the browser moves it to the page only at its next frame.
    const active = document.activeElement;
    const free = !active || active === document.body || !!box.current?.contains(active);
    if (back instanceof HTMLElement && back.isConnected && free) back.focus();
  }, [open]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || !open) return;
      if ((e.target as Element | null)?.closest?.("select")) return;
      close.current();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const drag = useRef<{ y: number; at: number; dy: number } | null>(null);
  const move = (dy: number, animate: boolean) => {
    const el = box.current;
    if (!el) return;
    el.style.transition = animate ? "transform 160ms ease-out" : "none";
    el.style.transform = dy > 0 ? `translateY(${dy}px)` : "";
  };

  return (
    <div
      class="sheet"
      ref={(el: HTMLDivElement | null) => {
        box.current = el;
        const outer = p.boxRef;
        if (typeof outer === "function") outer(el);
        else if (outer) outer.current = el;
      }}
      hidden={!open}
      data-low={low || undefined}
      role="dialog"
      aria-modal="false"
      aria-labelledby={id}
    >
      <div
        class="sheet-bar"
        onPointerDown={(e) => {
          if (!matchMedia(OVERLAY).matches || e.button !== 0) return;
          if ((e.target as Element).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, at: e.timeStamp, dy: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          d.dy = Math.max(0, e.clientY - d.y);
          move(d.dy, false);
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          const fast = d.dy / Math.max(1, e.timeStamp - d.at) > FLICK_PX_PER_MS;
          if (d.dy > DRAG_PX || (fast && d.dy > 24)) {
            move(0, false);
            close.current();
          } else move(0, !matchMedia("(prefers-reduced-motion: reduce)").matches);
        }}
        onPointerCancel={() => {
          drag.current = null;
          move(0, false);
        }}
      >
        <span class="grip" aria-hidden="true" />
        <h2 id={id} ref={heading} tabIndex={-1}>
          {p.title}
        </h2>
        <div class="sheet-buttons">
          {p.lowering && (
            <button
              class="btn lowering"
              type="button"
              aria-expanded={!low}
              onClick={() => setLow(!low)}
            >
              {low ? p.lowering.raise : p.lowering.lower}
            </button>
          )}
          <button class="btn" type="button" onClick={p.onClose}>
            {p.closeLabel}
          </button>
        </div>
      </div>
      <div class="sheet-body">{p.children}</div>
    </div>
  );
}
