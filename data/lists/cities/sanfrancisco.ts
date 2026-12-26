import type {
  Hours,
  Interval,
  Toilet,
  ToiletKind,
  Week,
} from "../../../src/core/types.ts";
import type { Adapter } from "../adapter.ts";
import { day, expectColumns } from "../common.ts";

const DATA = "https://data.sf.gov/resource/wfq4-upmv.json?$limit=5000";
const META = "https://data.sf.gov/api/views/wfq4-upmv.json";

/**
 * The dataset's own description (https://data.sf.gov/d/wfq4-upmv) says it is "a growing list
 * of all Public Water Assets managed by the City and County of San Francisco", split into
 * "Restrooms" and "Drinking Water", combined from Recreation and Parks, the Public Utilities
 * Commission and Public Works. It documents no column and no code, so every code below is
 * read from the data itself and each choice is stated here.
 *
 * resource_type: restroom, drinking_water, out_of_service. Drinking water is not a toilet.
 *   out_of_service is a row with no fountain flags and a restroom's address: kept, listed as
 *   not working, so it is never lit.
 * source: rec (Recreation and Parks), pit_stop (Public Works), puc (Public Utilities
 *   Commission), port (Port of San Francisco, the only one the description does not name).
 * access: publicly_accessible, limited_access. The list does not say what limited means.
 *   The rows are partner or building toilets ("Inside building", a staffed community centre,
 *   a Pit Stop with attendants), so limited_access is "ask" and never counts as open.
 * public_access_days: Daily, Weekdays, and three words that are not days (Special Events,
 *   "Close Time: 5pm" twice). Only the first two are read.
 * public_access_hours_open / _close: "HH:MM:SS". 24:00:00 is the end of the day. A close
 *   before the open (18:00 to 06:00) runs past midnight.
 * Nothing in the list says anything about price, step-free access, changing tables or
 * urinals, so those stay null or false for urinals.
 */
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const DAYS: Record<string, { days: number[]; holidays: Hours["holidays"] }> = {
  // Daily is every day of the year, holidays included.
  Daily: { days: ALL_DAYS, holidays: "same" },
  Weekdays: { days: [0, 1, 2, 3, 4], holidays: null },
};

const minutes = (clock: string): number | null => {
  const m = /^(\d{1,2}):(\d{2}):\d{2}$/.exec(clock.trim());
  if (!m) return null;
  const v = Number(m[1]) * 60 + Number(m[2]);
  return v <= 1440 ? v : null;
};

export function sanFranciscoHours(
  open: string | null | undefined,
  close: string | null | undefined,
  days: string | null | undefined,
): Hours {
  const rule = days ? DAYS[days.trim()] : undefined;
  // Days with no times say nothing about when it is open: no hours published.
  if (!open && !close && (!days || rule))
    return { raw: null, read: "none", seasons: [], holidays: null };
  const raw =
    open && close
      ? `${days ?? "?"} ${open.slice(0, 5)}-${close.slice(0, 5)}`
      : (days ?? null);
  const unread: Hours = { raw, read: "unread", seasons: [], holidays: null };
  if (!open || !close || !rule) return unread;
  const from = minutes(open);
  let to = minutes(close);
  if (from === null || to === null || from === to) return unread;
  if (to < from) to += 1440;
  const week: Week = [[], [], [], [], [], [], []];
  for (const d of rule.days) week[d]!.push([from, to] as Interval);
  return {
    raw,
    read: "read",
    seasons: [{ week, outside: "shut" }],
    holidays: rule.holidays,
  };
}

const KINDS: Record<string, ToiletKind> = {
  rec: "park",
  pit_stop: "street",
  puc: "building",
  port: "other",
};

const ACCESS: Record<string, Toilet["access"]> = {
  publicly_accessible: "public",
  limited_access: "ask",
};

interface Row {
  name: string;
  uid: string;
  resource_type: string;
  latitude: string;
  longitude: string;
  address?: string;
  park?: string;
  access?: string;
  public_access_hours_open?: string;
  public_access_hours_close?: string;
  public_access_days?: string;
  notes?: string;
  source?: string;
  data_as_of?: string;
}

const RESOURCES = new Set(["restroom", "out_of_service", "drinking_water"]);

export function sanFranciscoName(name: string, park: string | undefined): string {
  const n = name.trim();
  return park && !n.toLowerCase().includes(park.toLowerCase()) ? `${park}: ${n}` : n;
}

export const sanfrancisco: Adapter = {
  city: "sanfrancisco",
  box: [-122.53, 37.7, -122.34, 37.84],
  info: {
    title: "San Francisco Public Bathrooms and Water Fountains",
    owner: "City and County of San Francisco, DataSF",
    url: "https://data.sf.gov/City-Infrastructure/San-Francisco-Public-Bathrooms-and-Water-Fountains/wfq4-upmv",
    licence: "Open Data Commons Public Domain Dedication and License (PDDL) 1.0",
    licenceUrl: "https://opendatacommons.org/licenses/pddl/1.0/",
    credit:
      "San Francisco Public Bathrooms and Water Fountains, City and County of San Francisco (DataSF), PDDL 1.0. Hours and places are shown as the list gives them.",
    report: "https://sf311.org/",
  },
  async fetch(get) {
    return { data: await get(DATA), meta: await get(META) };
  },
  parse(raw) {
    const rows = JSON.parse(raw.data!) as Row[];
    expectColumns(rows as unknown as Record<string, unknown>[], [
      "name",
      "uid",
      "resource_type",
      "latitude",
      "longitude",
      "access",
      "public_access_hours_open",
      "public_access_hours_close",
      "public_access_days",
      "source",
      "data_as_of",
    ]);
    const meta = JSON.parse(raw.meta!) as { rowsUpdatedAt?: number };
    const toilets: Toilet[] = [];
    for (const r of rows) {
      if (!RESOURCES.has(r.resource_type))
        throw new Error(`resource_type ${r.resource_type} is new: is it a toilet?`);
      if (r.resource_type === "drinking_water") continue;
      const access = ACCESS[r.access ?? ""];
      if (!access) throw new Error(`access ${r.access} is new: who may use it?`);
      const lat = Number(r.latitude);
      const lon = Number(r.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const working = r.resource_type === "restroom";
      const where = [r.address, r.notes].filter(Boolean).join(", ");
      toilets.push({
        id: `sf-${r.uid}`,
        from: "list",
        name: sanFranciscoName(r.name, r.park),
        where: where || null,
        lon,
        lat,
        kind: KINDS[r.source ?? ""] ?? "other",
        working,
        note: working ? null : "Out of service",
        hours: sanFranciscoHours(
          r.public_access_hours_open,
          r.public_access_hours_close,
          r.public_access_days,
        ),
        access,
        accessSaid: true,
        urinalOnly: false,
        free: null,
        price: null,
        stepFree: null,
        baby: null,
        touched: r.data_as_of ? r.data_as_of.slice(0, 10) : null,
        link: null,
      });
    }
    return {
      toilets,
      changed: meta.rowsUpdatedAt ? day(meta.rowsUpdatedAt * 1000) : null,
    };
  },
};
