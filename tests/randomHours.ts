import type { Hours, Season, Week } from "../src/core/types.ts";
import { hours, season } from "./helpers.ts";
import type { Rng } from "./rng.ts";

const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function randomMd(r: Rng): string {
  const m = Math.floor(r() * 12);
  const d = 1 + Math.floor(r() * MONTH_DAYS[m]!);
  return `${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function randomWeek(r: Rng): Week {
  const w: Week = [[], [], [], [], [], [], []];
  for (const day of w) {
    const n = Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const from = Math.floor(r() * 1440);
      const to = from + 1 + Math.floor(r() * (r() < 0.3 ? 1500 : 400));
      day.push([from, Math.min(to, 2880)]);
    }
  }
  return w;
}

export function randomHours(r: Rng): Hours {
  const seasons: Season[] = [];
  for (let i = 0, n = 1 + Math.floor(r() * 4); i < n; i++) {
    const kind = r();
    const s = season(randomWeek(r), { outside: r() < 0.4 ? "unsure" : "shut" });
    if (kind < 0.7) {
      s.from = randomMd(r);
      s.to = randomMd(r);
    } else if (kind < 0.8) s.from = randomMd(r);
    else if (kind < 0.9) s.to = randomMd(r);
    seasons.push(s);
  }
  return hours(seasons);
}
