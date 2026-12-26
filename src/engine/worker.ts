import { createEngine } from "./engine.ts";
import { withOpen } from "./open.ts";
import { serve, type Port } from "./serve.ts";

serve(self as unknown as Port, withOpen(createEngine()));
