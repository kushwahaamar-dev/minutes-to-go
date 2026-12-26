/**
 * Where the first view of each city opens. `lat`, `lon` and `name` are the best known place of the
 * city, which the first view always holds. The view is `metres` across (6 km when not said) and
 * looks at `centre` when the city does not fill it round the place itself: a river or a coast, a city
 * that ends. `tests/map/firstView.test.ts` checks, on a phone and on a laptop, that the city fills
 * the view and the place is in it.
 */
export interface Heart {
  lat: number;
  lon: number;
  name: string;
  metres?: number;
  centre?: [lat: number, lon: number];
}

export const HEARTS: Record<string, Heart> = {
  newyork: {
    lat: 40.758,
    lon: -73.9855,
    name: "Times Square",
    metres: 2500,
    centre: [40.7625, -73.9766],
  },
  paris: { lat: 48.8606, lon: 2.3376, name: "Louvre" },
  berlin: { lat: 52.5096, lon: 13.3759, name: "Potsdamer Platz" },
  munich: { lat: 48.1374, lon: 11.5755, name: "Marienplatz" },
  vienna: { lat: 48.2084, lon: 16.3731, name: "Stephansplatz" },
  lyon: { lat: 45.7578, lon: 4.832, name: "Place Bellecour", metres: 3000 },
  strasbourg: { lat: 48.5817, lon: 7.751, name: "Cathedral", metres: 3000 },
  cologne: { lat: 50.9413, lon: 6.9583, name: "Cathedral" },
  freiburg: {
    lat: 47.9955,
    lon: 7.8529,
    name: "Münsterplatz",
    metres: 4000,
    centre: [47.997, 7.847],
  },
  rostock: {
    lat: 54.0887,
    lon: 12.1405,
    name: "Neuer Markt",
    metres: 4000,
    centre: [54.09, 12.137],
  },
  bologna: { lat: 44.4938, lon: 11.343, name: "Piazza Maggiore" },
  sanfrancisco: {
    lat: 37.788,
    lon: -122.4075,
    name: "Union Square",
    metres: 4000,
    centre: [37.779, -122.421],
  },
  brisbane: { lat: -27.4698, lon: 153.0251, name: "Queen Street" },
  wellington: {
    lat: -41.2889,
    lon: 174.7772,
    name: "Civic Square",
    metres: 3500,
    centre: [-41.298, 174.766],
  },
  hongkong: { lat: 22.2813, lon: 114.159, name: "Central" },
};

/** The first view's middle and width in metres: round the chosen place, or the given middle of the city. */
export const heartOf = (
  city: string,
  middle: { lat: number; lon: number },
): { lat: number; lon: number; metres: number } => {
  const heart = HEARTS[city];
  if (!heart) return { ...middle, metres: 6000 };
  const [lat, lon] = heart.centre ?? [heart.lat, heart.lon];
  return { lat, lon, metres: heart.metres ?? 6000 };
};
