export interface MapApp {
  app: "apple" | "phone" | "osm";
  href: string;
}

/** Where the person's own map app can be told to show a place. Nothing is sent until the link is pressed. */
export function mapAppFor(
  lat: number,
  lon: number,
  label: string,
  agent: string,
  touchPoints: number,
): MapApp {
  const at = `${lat.toFixed(6)},${lon.toFixed(6)}`;
  const iPhone = /iPhone|iPad|iPod/.test(agent);
  const iPadAsMac = /Macintosh/.test(agent) && touchPoints > 1;
  if (iPhone || iPadAsMac)
    return {
      app: "apple",
      href: `https://maps.apple.com/?ll=${at}&q=${encodeURIComponent(label)}`,
    };
  if (/Android/.test(agent))
    return { app: "phone", href: `geo:0,0?q=${at}(${encodeURIComponent(label)})` };
  return {
    app: "osm",
    href: `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=18/${at.replace(",", "/")}`,
  };
}
