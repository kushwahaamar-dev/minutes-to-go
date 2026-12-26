import type { Leg, Path } from "../core/types.ts";
import type { Format, Words } from "../words/index.ts";
import { cut, marker, type Part } from "./names.ts";

type Ways = Words["corner"]["ways"];

const compass = (ways: Ways, heading: number) =>
  ways.compass[Math.round((((heading % 360) + 360) % 360) / 45) % 8]!;

function turnWord(ways: Ways, turn: number): string | null {
  const t = Math.abs(turn);
  const side = turn < 0 ? "Left" : "Right";
  if (t < 20) return null;
  if (t < 60) return ways.turns[`slight${side}`];
  if (t < 135) return turn < 0 ? ways.turns.left : ways.turns.right;
  if (t < 165) return ways.turns[`sharp${side}`];
  return ways.turns.back;
}

/**
 * The way as sentences, one for each street, path or flight of steps in the order they come,
 * and one for the door. The names are marked so that a page can set them in their own language.
 */
export function directions(ways: Ways, f: Format, way: Path): Part[][] {
  const names: string[] = [];
  const mark = (name: string) => {
    names.push(name);
    return marker(names.length - 1);
  };
  const length = (metres: number) => f.measure(Math.max(10, metres));
  const sentences = way.legs.map((leg: Leg, i) => {
    const d = length(leg.metres);
    const turn = i === 0 ? null : turnWord(ways, leg.turn);
    if (leg.kind === "steps")
      return ways.steps(turn, leg.name ? mark(leg.name) : null, d);
    if (i === 0) {
      const where = leg.name ? ways.on(mark(leg.name)) : ways.onKind[leg.kind];
      return ways.start(compass(ways, leg.heading), where, d);
    }
    const before = way.legs[i - 1]!;
    const sameStreet = leg.name !== null && leg.name === before.name;
    const into = sameStreet
      ? null
      : leg.name
        ? ways.into(mark(leg.name))
        : ways.intoKind[leg.kind];
    return ways.then(turn ?? ways.turns.straight, into, d);
  });
  const { door } = way;
  const side = door.side === "here" ? null : ways.side[door.side];
  sentences.push(
    door.side === "here"
      ? ways.arrive.here
      : way.legs.length === 0
        ? ways.close(length(door.metres), side!)
        : door.metres >= 10
          ? ways.door(length(door.metres), side!)
          : ways.arrive[door.side],
  );
  return sentences.map((s) => cut(s, names));
}
