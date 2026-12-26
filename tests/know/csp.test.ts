import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EARLY, earlyHash } from "../../scripts/early.ts";

const read = (file: string) =>
  readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");

describe("the script that starts a city's files", () => {
  it("is allowed by the policy of the server and of the page, and by nothing wider", () => {
    for (const file of ["vercel.json", "index.html"]) {
      const policy = /script-src ([^;"]*)/.exec(read(file))![1]!;
      expect(policy.split(" ")).toEqual(["'self'", earlyHash()]);
    }
  });

  it("is a plain line that reads its two files from its own tag", () => {
    expect(EARLY).not.toMatch(/\n/);
    expect(EARLY).toContain("document.currentScript.dataset.files");
  });
});
