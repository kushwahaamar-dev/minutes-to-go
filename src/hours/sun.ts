/**
 * Sunrise and sunset by the NOAA solar position formulas (the ones behind the NOAA solar
 * calculator, after Meeus). Good to about a minute between 60 degrees north and south.
 */

const RAD = Math.PI / 180;

export interface Sun {
  /** Minutes after local midnight. */
  rise: number;
  set: number;
}

const offsets = new Map<string, number>();

/** Minutes the zone is ahead of UTC at midday UTC on this date. */
export function zoneOffset(zone: string, date: string): number {
  const key = `${zone}|${date}`;
  let o = offsets.get(key);
  if (o !== undefined) return o;
  const at = new Date(`${date}T12:00:00Z`);
  const part = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    timeZoneName: "longOffset",
  })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")!.value;
  const m = /GMT(?:([+-])(\d\d):(\d\d))?/.exec(part)!;
  o = m[1] ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  // Node's ICU can lag the zone database. From 1 November 2026 Alberta stays on UTC-6
  // (alberta.ca, Alberta Time). A runtime that still falls back to UTC-7 is an hour slow.
  if (zone === "America/Edmonton" && date >= "2026-11-01") o = -360;
  if (offsets.size > 2000) offsets.clear();
  offsets.set(key, o);
  return o;
}

/** Sun times on a date at a place, or null where the sun does not rise or set that day. */
export function sunTimes(
  lat: number,
  lon: number,
  date: string,
  zone: string,
): Sun | null {
  const noon = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), 12);
  const jd = noon / 86_400_000 + 2440587.5;
  const offset = zoneOffset(zone, date);
  const edge = (rising: boolean): number | null => {
    // Two passes: the second uses the time the first one found.
    let utc = 720 - 4 * lon;
    for (let pass = 0; pass < 3; pass++) {
      const t = (jd + (utc - 720) / 1440 - 2451545) / 36525;
      const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
      const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
      const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
      const c =
        Math.sin(m * RAD) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
        Math.sin(2 * m * RAD) * (0.019993 - 0.000101 * t) +
        Math.sin(3 * m * RAD) * 0.000289;
      const trueLon = l0 + c;
      const omega = 125.04 - 1934.136 * t;
      const lambda = trueLon - 0.00569 - 0.00478 * Math.sin(omega * RAD);
      const seconds = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813));
      const obliq0 = 23 + (26 + seconds / 60) / 60;
      const obliq = obliq0 + 0.00256 * Math.cos(omega * RAD);
      const decl = Math.asin(Math.sin(obliq * RAD) * Math.sin(lambda * RAD));
      const y = Math.tan((obliq * RAD) / 2) ** 2;
      const eqTime =
        (4 *
          (y * Math.sin(2 * l0 * RAD) -
            2 * e * Math.sin(m * RAD) +
            4 * e * y * Math.sin(m * RAD) * Math.cos(2 * l0 * RAD) -
            0.5 * y * y * Math.sin(4 * l0 * RAD) -
            1.25 * e * e * Math.sin(2 * m * RAD))) /
        RAD;
      // The sun's centre 0.833 degrees below the horizon: its edge touching it, with refraction.
      const cosH =
        Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(decl)) -
        Math.tan(lat * RAD) * Math.tan(decl);
      if (cosH > 1 || cosH < -1) return null;
      const h = Math.acos(cosH) / RAD;
      utc = 720 - 4 * (lon + (rising ? h : -h)) - eqTime;
    }
    return utc;
  };
  const rise = edge(true);
  const set = edge(false);
  if (rise === null || set === null) return null;
  return { rise: Math.round(rise + offset), set: Math.round(set + offset) };
}
