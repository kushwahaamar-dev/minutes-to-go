import { LINE_KINDS, type Door, type Leg, type Network } from "../core/types.ts";
import { metresPerUnit } from "./geo.ts";

/** How far along a street its heading is read, in metres: far enough to ignore a kink at the junction. */
const READ_METRES = 20;
/** A bend of the same street that turns less than this is the same stretch. */
const BEND = 45;
/** A connector with no name shorter than this is not worth a sentence of its own, and neither is a longer one that goes straight through. */
const TINY_METRES = 25;
const STRAIGHT_METRES = 80;
/** Within this many degrees at both ends, a stretch goes straight through. */
const STRAIGHT = 25;
/** A door closer to the street than this is "there". */
const AT_THE_DOOR = 3;
/** Within this many degrees of straight on, a door is ahead. */
const AHEAD = 30;

/** Degrees clockwise from north of the step from (x0, y0) to (x1, y1); y grows to the south. */
const bearing = (x0: number, y0: number, x1: number, y1: number) =>
  (Math.atan2(x1 - x0, y0 - y1) * 180) / Math.PI;

/** An angle brought into -180 to 180. */
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

/** One line of the way, as the stretch of the drawn points it covers. */
interface Stretch {
  /** An index into the street names, 0 for none. */
  name: number;
  kind: number;
  metres: number;
  /** The first and last of its points. */
  from: number;
  to: number;
}

/** A leg and what is needed to join the next stretch to it. */
interface Joined extends Leg {
  /** What makes two stretches one: the name, or the kind when there is none. */
  id: number;
  /** The first and last of its points. */
  from: number;
  to: number;
}

/**
 * The way as the streets it follows, in order, with the turn into each: from the lines the
 * walk went along, first to last, and the joint it began at. Streets that go on under one name
 * (or are of one kind when they have none), without a sharp bend, are one leg. Headings are
 * read from the points of the line that is drawn.
 */
export function legsOf(
  net: Pick<Network, "lines" | "joints">,
  names: readonly string[],
  start: number,
  route: number[],
  door: { x: number; y: number },
): { legs: Leg[]; door: Door } {
  const { a, b, first, x, y, kind, name, metres } = net.lines;
  const xs = [net.joints.x[start]!];
  const ys = [net.joints.y[start]!];
  const stretches: Stretch[] = [];
  let at = start;
  for (const line of route) {
    const forward = a[line] === at;
    const from = xs.length - 1;
    const lo = first[line]!;
    const hi = first[line + 1]! - 1;
    for (
      let p = forward ? lo + 1 : hi - 1;
      forward ? p <= hi : p >= lo;
      p += forward ? 1 : -1
    ) {
      xs.push(x[p]!);
      ys.push(y[p]!);
    }
    stretches.push({
      name: name[line]!,
      kind: kind[line]!,
      metres: metres[line]!,
      from,
      to: xs.length - 1,
    });
    at = forward ? b[line]! : a[line]!;
  }

  /** The point `READ_METRES` along the drawn line from point `i`, or the point `limit` if that comes first; `step` says which way. */
  const readTo = (i: number, limit: number, step: 1 | -1): [number, number] => {
    let left = READ_METRES;
    for (let k = i; k !== limit; k += step) {
      const x0 = xs[k]!;
      const y0 = ys[k]!;
      const x1 = xs[k + step]!;
      const y1 = ys[k + step]!;
      const length = Math.hypot(x1 - x0, y1 - y0) * metresPerUnit(y0);
      if (length >= left)
        return [x0 + ((x1 - x0) * left) / length, y0 + ((y1 - y0) * left) / length];
      left -= length;
    }
    return [xs[limit]!, ys[limit]!];
  };
  const out = (s: { from: number; to: number }) => {
    const [px, py] = readTo(s.from, s.to, 1);
    return bearing(xs[s.from]!, ys[s.from]!, px, py);
  };
  const into = (s: { from: number; to: number }) => {
    const [px, py] = readTo(s.to, s.from, -1);
    return bearing(px, py, xs[s.to]!, ys[s.to]!);
  };

  const legs: Joined[] = stretches.map((s) => ({
    name: s.name !== 0 ? (names[s.name] ?? null) : null,
    kind: LINE_KINDS[s.kind]!,
    metres: s.metres,
    heading: 0,
    turn: 0,
    x: 0,
    y: 0,
    id: s.name !== 0 ? s.name : -1 - s.kind,
    from: s.from,
    to: s.to,
  }));
  /** Leg `i` goes on in the way the one before it came and the one after it goes on in the way it leaves. */
  const straight = (i: number) => {
    const [before, leg, after] = [legs[i - 1], legs[i]!, legs[i + 1]];
    return (
      before !== undefined &&
      after !== undefined &&
      Math.abs(wrap(out(leg) - into(before))) < STRAIGHT &&
      Math.abs(wrap(out(after) - into(leg))) < STRAIGHT
    );
  };
  // Stretches of one street are one leg, and a connector with no name that is only a few metres
  // long (the corner of a crossing) belongs to the leg it leads into.
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < legs.length && !again; i++) {
      const leg = legs[i]!;
      const prev = legs[i - 1];
      if (
        prev &&
        prev.id === leg.id &&
        (leg.kind === "steps" || Math.abs(wrap(out(leg) - into(prev))) < BEND)
      ) {
        prev.metres += leg.metres;
        prev.to = leg.to;
        legs.splice(i, 1);
        again = true;
      } else if (
        legs.length > 1 &&
        leg.name === null &&
        leg.kind !== "steps" &&
        (leg.metres < TINY_METRES || (leg.metres < STRAIGHT_METRES && straight(i)))
      ) {
        const receiver = legs[i + 1] ?? prev!;
        receiver.metres += leg.metres;
        if (legs[i + 1]) receiver.from = leg.from;
        else receiver.to = leg.to;
        legs.splice(i, 1);
        again = true;
      }
    }
  }
  legs.forEach((leg, i) => {
    leg.x = xs[leg.from]!;
    leg.y = ys[leg.from]!;
    leg.heading = out(leg);
    leg.turn = i === 0 ? 0 : wrap(leg.heading - into(legs[i - 1]!));
  });

  const last = legs[legs.length - 1];
  const endX = xs[xs.length - 1]!;
  const endY = ys[ys.length - 1]!;
  const spur = Math.hypot(door.x - endX, door.y - endY) * metresPerUnit(endY);
  let side: Door["side"] = "here";
  if (spur >= AT_THE_DOOR) {
    const facing = last ? into(last) : bearing(endX, endY, door.x, door.y);
    const off = wrap(bearing(endX, endY, door.x, door.y) - facing);
    side = Math.abs(off) < AHEAD ? "ahead" : off > 0 ? "right" : "left";
  }
  return {
    legs: legs.map(({ id: _id, from: _from, to: _to, ...leg }) => leg),
    door: { metres: spur, side },
  };
}
