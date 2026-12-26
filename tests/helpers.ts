import type {
  CityList,
  Hours,
  Interval,
  Season,
  Toilet,
  Week,
} from "../src/core/types.ts";

export const EMPTY: Week = [[], [], [], [], [], [], []];

/** Monday to Sunday from a list of [weekday, from, to], with times as hours. */
export function week(...days: [number, number, number][]): Week {
  const w: Week = [[], [], [], [], [], [], []];
  for (const [d, from, to] of days) w[d]!.push([from * 60, to * 60]);
  return w;
}

export function everyDay(from: number, to: number): Week {
  return week(
    ...([0, 1, 2, 3, 4, 5, 6] as const).map((d): [number, number, number] => [
      d,
      from,
      to,
    ]),
  );
}

export function season(w: Week, extra: Partial<Season> = {}): Season {
  return { week: w, outside: "shut", ...extra };
}

export function hours(seasons: Season[], extra: Partial<Hours> = {}): Hours {
  return { raw: null, read: "read", seasons, holidays: "same", ...extra };
}

export function toilet(h: Hours, extra: Partial<Toilet> = {}): Toilet {
  return {
    id: "t",
    from: "list",
    name: "Test",
    where: null,
    lon: 0,
    lat: 0,
    kind: "street",
    working: true,
    note: null,
    hours: h,
    access: "public",
    urinalOnly: false,
    free: true,
    price: null,
    stepFree: true,
    baby: null,
    touched: null,
    link: null,
    ...extra,
  };
}

export function list(
  city: string,
  toilets: Toilet[] = [],
  fetched = "2026-12-20",
): CityList {
  return {
    city,
    list: {
      title: "T",
      owner: "O",
      url: "u",
      licence: "l",
      licenceUrl: "u",
      credit: "c",
      fetched,
      changed: null,
      report: null,
    },
    toilets,
  };
}

export function intervals(...a: Interval[]): Interval[] {
  return a;
}

/** The same week with one day's intervals replaced, in minutes. */
export function withDay(w: Week, day: number, ...ivs: Interval[]): Week {
  const copy = w.map((d) => [...d]) as Week;
  copy[day] = ivs;
  return copy;
}
