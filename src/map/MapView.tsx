import { useEffect, useRef, useState } from "preact/hooks";
import { themeAt } from "../look/index.ts";
import { useSpeech } from "../words/context.ts";
import { around } from "./framing.ts";
import { create, type Box, type CityMap, type Nothing } from "./index.ts";
import type { MapViewProps } from "./props.ts";
import { mercatorX, mercatorY } from "./view.ts";
import { WORLD } from "../core/types.ts";
import "./map.css";
import { observeSize } from "../app/observe.ts";

/** Names the frame in which something first reached the screen, for tests/browser/first.py. */
const drawn = (name: string) =>
  requestAnimationFrame(() => {
    if (performance.getEntriesByName(name).length) return;
    performance.mark(name);
    dispatchEvent(new Event(name));
  });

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
  const { w, f } = useSpeech();
  const root = useRef<HTMLDivElement>(null);
  const element = useRef<HTMLDivElement>(null);
  const map = useRef<CityMap | null>(null);
  const handlers = useRef(p);
  handlers.current = p;
  const [whole, setWhole] = useState(false);
  const [live, setLive] = useState(true);
  const [empty, setEmpty] = useState<Nothing | null>(null);
  const [keys, setKeys] = useState(false);

  useEffect(() => {
    const m = create(element.current!, themeAt(handlers.current.dark));
    map.current = m;
    setLive(m.live);
    m.onTap((tap) => handlers.current.onTap(tap));
    m.onEmpty(setEmpty);
    m.onStill((still) => setLive(!still));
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

  // Names are never drawn under the credit, the buttons or a line of words over the map.
  useEffect(() => {
    const view = root.current!;
    const measure = () => {
      const base = view.getBoundingClientRect();
      const boxes = [...view.querySelectorAll("[data-clear]")].map((e): Box => {
        const r = e.getBoundingClientRect();
        return [
          r.left - base.left,
          r.top - base.top,
          r.right - base.left,
          r.bottom - base.top,
        ];
      });
      map.current?.keepClear(boxes);
    };
    measure();
    const watch = observeSize(measure);
    watch.observe(view);
    view.querySelectorAll("[data-clear]").forEach((e) => watch.observe(e));
    view.addEventListener("toggle", measure, true);
    return () => {
      watch.disconnect();
      view.removeEventListener("toggle", measure, true);
    };
  }, [empty, live]);

  const nearest =
    empty?.nearest && p.network ? p.network.toilets[empty.nearest.toilet] : undefined;

  const opening = () => around(p.centre.lon, p.centre.lat, p.centre.metres);

  useEffect(() => {
    if (!p.coarse || p.network || !map.current) return;
    map.current.setCoarse(p.coarse, opening(), 0);
    drawn("city:rough");
    setWhole(false);
  }, [p.coarse]);

  useEffect(() => {
    if (!p.streets || !p.network || !map.current) return;
    map.current.setCity(p.streets, p.network, opening());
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

  // The corner, the toilet and the way between them are shown whole and large enough to follow, in the
  // part of the map the sheet leaves free. Until the toilet is known there is only a place to show.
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
    m.showWay(points, !!p.corner && !!t);
  }, [p.corner, p.toilet, p.path, p.network, p.insets.top, p.insets.bottom]);

  const toggleWhole = () => {
    const m = map.current;
    if (!m) return;
    if (whole) m.fit(opening(), 0);
    else m.fit();
    setWhole(!whole);
  };

  return (
    <div class="mapview" role="region" aria-label={w.map.region} ref={root}>
      <div
        class="canvas"
        ref={element}
        aria-label={w.map.canvas}
        onFocus={(e) => setKeys(e.currentTarget.matches(":focus-visible"))}
        onBlur={() => setKeys(false)}
      />
      {keys && (
        <svg
          class="cross"
          viewBox="0 0 24 24"
          aria-hidden="true"
          style={{
            left: `calc(50% + ${(p.insets.left - p.insets.right) / 2}px)`,
            top: `calc(50% + ${(p.insets.top - p.insets.bottom) / 2}px)`,
          }}
        >
          <path class="under" d="M12 2v20M2 12h20" />
          <path class="over" d="M12 2v20M2 12h20" />
        </svg>
      )}
      {(!live || empty) && (
        <div class="notes">
          {!live && (
            <p class="still-note" data-clear>
              {w.map.still}
            </p>
          )}
          {empty && (
            <div class="nothing" role="status" data-clear>
              {empty.nearest && nearest ? (
                <>
                  <p>
                    {w.map.none(
                      f,
                      nearest.name || nearest.where || "",
                      empty.nearest.metres,
                      empty.nearest.octant,
                    )}
                  </p>
                  <div class="row">
                    <button
                      class="btn"
                      type="button"
                      onClick={() => map.current?.showWithView(empty.nearest!.toilet)}
                    >
                      {w.map.showNearest}
                    </button>
                    {empty.count > 1 && (
                      <button
                        class="btn"
                        type="button"
                        onClick={() => map.current?.showOpen()}
                      >
                        {w.map.showAll(f, empty.count)}
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <p>{p.nothing}</p>
              )}
            </div>
          )}
        </div>
      )}
      <div class="buttons" data-clear>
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
      <details class="credit" data-clear>
        <summary>{w.map.credit}</summary>
        <p>
          {w.map.creditMore}: {w.map.osm}.
        </p>
        {p.credit && (
          <p>
            {w.map.creditList}: {w.how.lists.creditText(p.credit.credit)}.{" "}
            {w.map.creditLicence}:{" "}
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
