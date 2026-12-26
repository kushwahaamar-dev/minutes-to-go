// A bare map with the real host and nothing drawn but a flat colour. The browser tests in
// tests/browser/hand.py read the camera from here while real fingers move on it.
import { createHost, type Host } from "../../../src/map/host.ts";
import { around } from "../../../src/map/framing.ts";
import { WORLD } from "../../../src/core/types.ts";
import type { Bounds, Camera } from "../../../src/map/view.ts";

interface Log {
  draws: number[];
  taps: [number, number, number][];
  cards: number;
  lost: number;
  unsupported: boolean;
}

const log: Log = { draws: [], taps: [], cards: 0, lost: 0, unsupported: false };
const element = document.querySelector<HTMLElement>("#map")!;

const host = createHost(element, {
  card() {
    log.cards++;
  },
  lost() {
    log.lost++;
  },
  draw(gl, _cam, _dpr, now) {
    gl.clearColor(0.93, 0.94, 0.92, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    log.draws.push(now);
    return false;
  },
  tap(x, y) {
    log.taps.push([x, y, performance.now()]);
  },
  pick() {},
  unsupported() {
    log.unsupported = true;
  },
});

// a box of 30 km about New York, and nothing wider than zoom 9
const city = around(-74.0, 40.72, 30000);
host.setBounds(city);
host.setMinZoom(9);
host.jump({ lon: -74.0, lat: 40.72, zoom: 12 });

declare global {
  interface Window {
    __host: Host;
    __log: Log;
    __camera: () => Camera;
    __box: Bounds;
  }
}
window.__host = host;
window.__log = log;
window.__camera = () => host.camera();
window.__box = {
  x0: city.x0 / WORLD,
  y0: city.y0 / WORLD,
  x1: city.x1 / WORLD,
  y1: city.y1 / WORLD,
};
