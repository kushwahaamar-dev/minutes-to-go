import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Rule {
  source: string;
  headers: { key: string; value: string }[];
}
const config = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  cleanUrls: boolean;
  trailingSlash: boolean;
  headers: Rule[];
};
const rule = (source: string) => config.headers.find((r) => r.source === source)!;
const header = (source: string, key: string) =>
  rule(source).headers.find((h) => h.key === key)?.value;
/** Pages, code and the service worker: everything that runs. Typefaces and data carry no policy. */
const everything = "/((?!fonts/|streets/|lists/|numbers\\.json).*)";

describe("vercel.json", () => {
  it("serves clean addresses and nothing but static files", () => {
    expect(config.cleanUrls).toBe(true);
    expect(config.trailingSlash).toBe(false);
  });

  it("lets the page ask only its own server", () => {
    const csp = header(everything, "Content-Security-Policy")!;
    expect(csp).toContain("connect-src 'self';");
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toMatch(/https?:|\*/);
  });

  it("is the same policy as the one in index.html", () => {
    const html = readFileSync("index.html", "utf8");
    const meta = /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(
      html,
    )![1]!;
    const policy = (text: string) => new Set(text.split(";").map((d) => d.trim()));
    const sent = policy(header(everything, "Content-Security-Policy")!);
    for (const directive of policy(meta)) expect(sent).toContain(directive);
  });

  it("allows no framing, no referrer and a position only for the page itself", () => {
    expect(header(everything, "Content-Security-Policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(header(everything, "X-Frame-Options")).toBe("DENY");
    expect(header(everything, "Referrer-Policy")).toBe("no-referrer");
    const permissions = Object.fromEntries(
      header(everything, "Permissions-Policy")!
        .split(",")
        .map((p) => p.trim().split("=")),
    );
    expect(permissions.geolocation).toBe("(self)");
    for (const [name, allow] of Object.entries(permissions))
      if (name !== "geolocation") expect(allow).toBe("()");
  });

  it("keeps hashed files for a year and lists and pages for minutes at most", () => {
    for (const hashed of ["/assets/(.*)", "/streets/(.*)"])
      expect(header(hashed, "Cache-Control")).toBe("public, max-age=31536000, immutable");
    expect(header("/lists/(.*)", "Cache-Control")).toMatch(/max-age=300/);
    expect(header("/numbers.json", "Cache-Control")).toMatch(/max-age=300/);
    expect(header(everything, "Cache-Control")).toMatch(/max-age=0, must-revalidate/);
    expect(header("/sw.js", "Cache-Control")).toMatch(/max-age=0/);
  });
});
