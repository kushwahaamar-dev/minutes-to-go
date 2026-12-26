import { createEngine } from "./engine.ts";
import { serve, type Port } from "./serve.ts";

serve(self as unknown as Port, createEngine());
