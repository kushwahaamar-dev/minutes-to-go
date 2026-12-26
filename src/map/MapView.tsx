import { useEffect, useRef, useState } from "preact/hooks";
import { themeAt } from "../look/index.ts";
import { useSpeech } from "../words/context.ts";
import { around, holding } from "./framing.ts";
import { heartOf } from "./hearts.ts";
import { create, type CityMap } from "./index.ts";
import type { MapViewProps } from "./props.ts";
import { mercatorX, mercatorY } from "./view.ts";
import { WORLD } from "../core/types.ts";
import "./map.css";

/** Names the frame in which something first reached the screen, for tests/browser/first.py. */
const drawn = (name: string) =>
  requestAnimationFrame(() => {
    if (!performance.getEntriesByName(name).length) performance.mark(name);
  });

/** The first view of a city: its middle, about 6 km across. */
const HEART = 6000;
const STEPS = 24;

const Target = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
  </svg>
);

const Whole = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

export function MapView(p: MapViewProps) {
  const { w } = useSpeech();
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<CityMap | null>(null);
  const handlers = useRef(p);
  handlers.current = p;
  const [whole, setWhole] = useState(false);
  const [live, setLive] = useState(true);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    const m = create(element.current!, themeAt(handlers.current.dark));
    map.current = m;
    setLive(m.live);
    m.onTap((tap) => handlers.current.onTap(tap));
    m.onEmpty(setEmpty);
    handlers.current.onMap(m);
    return () => {
      handlers.current.onMap(null);
      m.destroy();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    map.current?.setInsets(p.insets);
  }, [p.insets.top, p.insets.right, p.insets.bottom, p.insets.left]);

  const heartBox = () => {
    const c = heartOf(p.streets?.city ?? "", p.centre);
    return around(c.lon, c.lat, HEART);
  };

  useEffect(() => {
    if (!p.coarse || p.network || !map.current) return;
    map.current.setCoarse(p.coarse, around(p.centre.lon, p.centre.lat, HEART), 0);
    drawn("city:rough");
    setWhole(false);
  }, [p.coarse]);

  useEffect(() => {
    if (!p.streets || !p.network || !map.current) return;
    map.current.setCity(p.streets, p.network, heartBox());
    setWhole(false);
  }, [p.network]);

  useEffect(() => {
    if (!p.reach || !map.current) return;
    map.current.show(p.reach, p.need);
    drawn("city:lit");
  }, [p.reach]);

  const step = Math.round(p.dark * STEPS);
  useEffect(() => {
    map.current?.setTheme(themeAt(step / STEPS), 0);
  }, [step]);

  useEffect(() => {
    const m = map.current;
    if (!m || !p.network) return;
    const choice = {
      ...(p.corner ? { corner: p.corner } : {}),
      ...(p.path ? { path: p.path } : {}),
      ...(p.toilet !== null ? { toilet: p.toilet } : {}),
    };
    m.choose(choice);
  }, [p.corner, p.toilet, p.path, p.network]);

  // The corner, the toilet and the way between them stay in the part of the map the sheet leaves free.
  useEffect(() => {
    const m = map.current;
    if (!m || !p.network) return;
    const points: { x: number; y: number }[] = [];
    if (p.corner) points.push(p.corner);
    const t = p.toilet !== null ? p.network.toilets[p.toilet] : undefined;
    if (t) points.push({ x: mercatorX(t.lon) * WORLD, y: mercatorY(t.lat) * WORLD });
    if (p.path)
      for (let i = 0; i < p.path.points.length; i += 2)
        points.push({ x: p.path.points[i]!, y: p.path.points[i + 1]! });
    if (points.length) m.reveal(points, holding(points, 500), 56);
  }, [p.corner, p.toilet, p.path, p.network, p.insets.top, p.insets.bottom]);

  const toggleWhole = () => {
    const m = map.current;
    if (!m) return;
    if (whole) m.fit(heartBox(), 0);
    else m.fit();
    setWhole(!whole);
  };

  return (
    <div class="mapview" role="region" aria-label={w.map.region}>
      <div class="canvas" ref={element} aria-label={w.map.canvas} />
      {!live && <p class="still-note">{w.map.still}</p>}
      {empty && (
        <p class="nothing" role="status">
          {p.nothing}
        </p>
      )}
      <div class="buttons">
        <button
          class="btn square"
          type="button"
          aria-label={w.map.locate}
          onClick={p.onLocate}
        >
          <Target />
        </button>
        <button
          class="btn square"
          type="button"
          aria-label={whole ? w.map.heart : w.map.wholeCity}
          aria-pressed={whole}
          onClick={toggleWhole}
        >
          <Whole />
        </button>
      </div>
      <details class="credit">
        <summary>{w.map.credit}</summary>
        <p>
          {w.map.creditMore}: {w.map.osm}.
        </p>
        {p.credit && (
          <p>
            {w.map.creditList}: {p.credit.credit}. {w.map.creditLicence}:{" "}
            <a href={p.credit.licenceUrl} rel="noreferrer">
              {p.credit.licence}
            </a>
            .
          </p>
        )}
      </details>
    </div>
  );
}
