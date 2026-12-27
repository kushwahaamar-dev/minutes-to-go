import { cloneGraph, type Graph } from "./graph.ts";
import { addSquareLines } from "./squares.ts";
import { dropIslands, finish, tidy, type Finished } from "./finish.ts";
import { foldPavements, thin } from "./fold.ts";
import { prepare, type Source } from "./prepare.ts";

export interface NetworkStats {
  dropped: Record<string, number>;
  edges: number;
  squareLines: number;
  squareLinesKept: number;
  pavements: number;
  pavementKm: number;
  pavementLinks: number;
  endsMoved: number;
  crossings: number;
  crossingsKept: number;
  joined: number;
  stubs: number;
  islands: number;
  islandKm: number;
}

export interface Network {
  /** Everything walkable, nothing folded. What the folding is measured against. */
  full: Graph;
  finished: Finished;
  stats: NetworkStats;
}

/** From extracted ways to the lines and joints of one city. */
export function buildNetwork(src: Source, mpu: number): Network {
  const prep = prepare(src, mpu);
  const squareLines = addSquareLines(prep.graph, prep, mpu);

  const full = cloneGraph(prep.graph);
  dropIslands(full);

  const g = cloneGraph(prep.graph);
  const crossings = g.edges.filter((e) => e.live && e.role === "crossing").length;
  const folded = foldPavements(g, mpu);
  thin(g, ["crossing"], 1.2, 3);
  thin(g, ["square"], 1.15, 3);
  const crossingsKept = g.edges.filter((e) => e.live && e.role === "crossing").length;
  const squareLinesKept = g.edges.filter((e) => e.live && e.role === "square").length;
  const tidied = tidy(g, mpu);
  const islands = dropIslands(g);
  const finished = finish(g, mpu);
  return {
    full,
    finished,
    stats: {
      dropped: Object.fromEntries(prep.dropped),
      edges: prep.graph.edges.length,
      squareLines,
      squareLinesKept,
      pavements: folded.pavements,
      pavementKm: Math.round(folded.pavementMetres / 100) / 10,
      pavementLinks: folded.links,
      endsMoved: folded.moved,
      crossings,
      crossingsKept,
      joined: tidied.joined,
      stubs: tidied.stubs,
      islands: islands.parts,
      islandKm: Math.round(islands.metres / 100) / 10,
    },
  };
}
