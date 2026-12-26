import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

/** MapLibre's own worker, served as a file from this site. */
setWorkerUrl(workerUrl);
