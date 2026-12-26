import type { Translation } from "../translation.ts";
import { app } from "./app.ts";
import { cities } from "./cities.ts";
import { clock } from "./clock.ts";
import { corner, toilet } from "./corner.ts";
import { dark } from "./dark.ts";
import { filters } from "./filters.ts";
import { find } from "./find.ts";
import { front } from "./front.ts";
import { how } from "./how.ts";
import { know } from "./know.ts";
import { load } from "./load.ts";
import { map } from "./map.ts";
import { sentence } from "./sentence.ts";
import { share } from "./share.ts";
import { typesetAll } from "./typo.ts";

export const words: Translation = typesetAll({
  app,
  sentence,
  clock,
  corner,
  toilet,
  find,
  filters,
  front,
  dark,
  share,
  load,
  how,
  know,
  map,
  cities,
});
