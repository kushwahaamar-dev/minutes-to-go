import { describe, expect, it } from "vitest";
import { withoutPosition } from "../../src/share/link.ts";

describe("the link that is copied or sent", () => {
  it("drops the corner and keeps the rest", () => {
    expect(
      withoutPosition("https://example.test/paris#m=5&t=23:00&at=1073,22&stepfree=1"),
    ).toBe("https://example.test/paris#m=5&t=23:00&stepfree=1");
  });

  it("leaves no empty hash behind", () => {
    expect(withoutPosition("https://example.test/paris#at=1,2")).toBe(
      "https://example.test/paris",
    );
    expect(withoutPosition("https://example.test/after-dark")).toBe(
      "https://example.test/after-dark",
    );
  });
});
