/**
 * Where the first view of each city opens: a place people know, chosen so that a box of 6 km
 * round it holds streets within reach and streets out of reach at 14:00 and at 23:00
 * (`node scripts/hearts.ts` prints how much of each). Cities not listed open on the middle
 * of their bounding box.
 */
export const HEARTS: Record<string, { lat: number; lon: number; name: string }> = {
  newyork: { lat: 40.758, lon: -73.9855, name: "Times Square" },
  paris: { lat: 48.8584, lon: 2.2945, name: "Eiffel Tower" },
  berlin: { lat: 52.5096, lon: 13.3759, name: "Potsdamer Platz" },
  munich: { lat: 48.1374, lon: 11.5755, name: "Marienplatz" },
  vienna: { lat: 48.2084, lon: 16.3731, name: "Stephansplatz" },
  lyon: { lat: 45.7578, lon: 4.832, name: "Place Bellecour" },
  hongkong: { lat: 22.2813, lon: 114.159, name: "Central" },
};

/** The first view's middle: the chosen place, or the given middle of the city. */
export const heartOf = (
  city: string,
  middle: { lat: number; lon: number },
): { lat: number; lon: number } => HEARTS[city] ?? middle;
