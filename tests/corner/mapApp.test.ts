import { describe, expect, it } from "vitest";
import { mapAppFor } from "../../src/corner/mapApp.ts";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36";
const MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18 Safari/605.1.15";

describe("take me there", () => {
  it("opens Apple Maps on an iPhone and on an iPad that says it is a Mac", () => {
    expect(mapAppFor(40.7, -74, "Bryant Park", IPHONE, 5).app).toBe("apple");
    expect(mapAppFor(40.7, -74, "Bryant Park", MAC, 5).app).toBe("apple");
  });

  it("hands Android a geo address, which it opens in whatever maps app the person uses", () => {
    const a = mapAppFor(40.7, -74, "Bryant Park (40th St)", ANDROID, 5);
    expect(a.app).toBe("phone");
    expect(a.href).toBe("geo:0,0?q=40.700000,-74.000000(Bryant%20Park%20(40th%20St))");
  });

  it("opens OpenStreetMap everywhere else", () => {
    const a = mapAppFor(48.8566, 2.3522, "Sanisette", MAC, 0);
    expect(a.app).toBe("osm");
    expect(a.href).toBe(
      "https://www.openstreetmap.org/?mlat=48.856600&mlon=2.352200#map=18/48.856600/2.352200",
    );
  });

  it("asks Apple Maps for walking directions to the door", () => {
    expect(mapAppFor(40.7, -74, "Bryant Park", IPHONE, 5).href).toBe(
      "https://maps.apple.com/?daddr=40.700000,-74.000000&dirflg=w",
    );
  });

  it("names only the place for the others, and nothing is in the link but a position and a name", () => {
    for (const agent of [ANDROID, MAC])
      expect(mapAppFor(40.7, -74, "x", agent, 0).href).not.toMatch(
        /daddr|dirflg|directions/,
      );
  });
});
