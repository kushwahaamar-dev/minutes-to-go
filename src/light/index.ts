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

/** The sun's place on the ecliptic and its declination, `days` after J2000. */
function declinationAt(days: number) {
  const anomaly = (357.5291 + 0.98560028 * days) % 360;
  const centre =
    1.9148 * Math.sin(anomaly * RAD) +
    0.02 * Math.sin(2 * anomaly * RAD) +
    0.0003 * Math.sin(3 * anomaly * RAD);
  const longitude = (anomaly + centre + 180 + 102.9372) % 360;
  return {
    anomaly,
    longitude,
    declination: Math.asin(Math.sin(longitude * RAD) * Math.sin(23.4397 * RAD)),
  };
}

/** Half the day's length as a fraction of a day, for the sun's upper edge at the horizon, refraction included. */
function halfDay(lat: number, declination: number): number {
  const cosHour =
    (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(declination)) /
    (Math.cos(lat * RAD) * Math.cos(declination));
  return Math.acos(Math.min(1, Math.max(-1, cosHour))) / RAD / 360;
}

/**
 * Sunrise and sunset from the sunrise equation (Meeus). The sun's declination is taken at the
 * moment of each event, not at noon, which is what keeps the equinoxes within two minutes.
 */
export function sunTimes(place: Place, date: string): Sun {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const n = Math.round(Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5 - 2451545);
  const jStar = n - place.lon / 360;
  const noon = declinationAt(jStar);
  const transit =
    2451545 +
    jStar +
    0.0053 * Math.sin(noon.anomaly * RAD) -
    0.0069 * Math.sin(2 * noon.longitude * RAD);
  // Tables round to the nearest minute; `now` cuts off the seconds.
  const local = (julian: number) =>
    now(place.city, (julian - 2440587.5) * 86400000 + 30000).minute;
  const event = (sign: 1 | -1) => {
    let julian = transit + sign * halfDay(place.lat, noon.declination);
    for (let i = 0; i < 2; i++)
      julian =
        transit + sign * halfDay(place.lat, declinationAt(julian - 2451545).declination);
    return local(julian);
  };
  return { rise: event(-1), set: event(1) };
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
