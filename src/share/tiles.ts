export interface Cell {
  x: number;
  y: number;
  width: number;
  height: number;
}

const GAP = 24;

/**
 * Equal tiles in rows, reading left to right: two rows on the wide picture, two columns on the
 * tall one. Every city gets the same space, so that how dark a front is can be compared by eye.
 */
export function tiles(
  count: number,
  box: { width: number; height: number },
  wide: boolean,
): Cell[] {
  const cols = wide ? Math.ceil(count / 2) : Math.min(2, count);
  const rows = Math.ceil(count / cols);
  const width = (box.width - GAP * (cols - 1)) / cols;
  const height = (box.height - GAP * (rows - 1)) / rows;
  return Array.from({ length: count }, (_, i) => ({
    x: (i % cols) * (width + GAP),
    y: Math.floor(i / cols) * (height + GAP),
    width,
    height,
  }));
}
