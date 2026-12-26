export interface Wheel {
  deltaY: number;
  deltaMode: number;
  ctrlKey: boolean;
}

/** Zoom steps for each pixel of a mouse wheel, of a trackpad scroll and of a trackpad pinch. */
const NOTCH = 0.0025;
const SCROLL = 0.005;
/** A trackpad pinch reports 100 times the natural logarithm of its scale as pixels. */
const PINCH = 1 / (100 * Math.LN2);

const LINE_PX = 40;
const PAGE_PX = 800;
const MOST = 300;

/**
 * How far one wheel event zooms, and whether it is a step of a mouse wheel, which is eased
 * in, or a stream from a trackpad, which is followed as it comes.
 */
export function wheelZoom(e: Wheel): { dz: number; steps: boolean } {
  if (e.ctrlKey) return { dz: -e.deltaY * PINCH, steps: false };
  const px =
    e.deltaMode === 1
      ? e.deltaY * LINE_PX
      : e.deltaMode === 2
        ? e.deltaY * PAGE_PX
        : e.deltaY;
  const steps =
    e.deltaMode !== 0 ||
    (Math.abs(px) >= 100 && Number.isInteger(px) && px % 100 === 0) ||
    (Math.abs(px) >= 120 && px % 120 === 0);
  const capped = Math.max(-MOST, Math.min(MOST, px));
  return { dz: -capped * (steps ? NOTCH : SCROLL), steps };
}
