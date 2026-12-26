import { now } from "../hours/index.ts";

const RAD = Math.PI / 180;

/** Where a city is, and its id for the clock. */
export interface Place {
  city: string;
  lat: number;
  lon: number;
}

export interface Sun {
  /** Sunrise and sunset in the city's own minutes after midnight. */
  rise: number;
  set: number;
}

/** Sunrise and sunset from the sunrise equation (Meeus), good to a couple of minutes. */
export function sunTimes(place: Place, date: string): Sun {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const n = Math.round(Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5 - 2451545);
  const jStar = n - place.lon / 360;
  const anomaly = (357.5291 + 0.98560028 * jStar) % 360;
  const centre =
    1.9148 * Math.sin(anomaly * RAD) +
    0.02 * Math.sin(2 * anomaly * RAD) +
    0.0003 * Math.sin(3 * anomaly * RAD);
  const longitude = (anomaly + centre + 180 + 102.9372) % 360;
  const transit =
    2451545 +
    jStar +
    0.0053 * Math.sin(anomaly * RAD) -
    0.0069 * Math.sin(2 * longitude * RAD);
  const declination = Math.asin(Math.sin(longitude * RAD) * Math.sin(23.4397 * RAD));
  const cosHour =
    (Math.sin(-0.833 * RAD) - Math.sin(place.lat * RAD) * Math.sin(declination)) /
    (Math.cos(place.lat * RAD) * Math.cos(declination));
  const hour = Math.acos(Math.min(1, Math.max(-1, cosHour))) / RAD;
  const local = (julian: number) =>
    now(place.city, (julian - 2440587.5) * 86400000).minute;
  return { rise: local(transit - hour / 360), set: local(transit + hour / 360) };
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** The change takes 40 minutes of the clock, centred on the sun's own time. */
const SPAN = 40;

/** 0 in full day, 1 in full night. */
export function darkness(minute: number, sun: Sun): number {
  const evening = smooth((minute - (sun.set - SPAN / 2)) / SPAN);
  const morning = smooth((sun.rise + SPAN / 2 - minute) / SPAN);
  return Math.max(evening, morning);
}
