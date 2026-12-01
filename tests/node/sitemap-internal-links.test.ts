import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { redirects } from "@/config/routes";

const sitemapPaths = () => sitemap().map((entry) => new URL(entry.url).pathname);

describe("sitemap and redirects (LAC-9472)", () => {
  it("keeps the empty /news page out of the sitemap and redirects it temporarily", async () => {
    expect(sitemapPaths()).not.toContain("/news");
    expect(await redirects()).toContainEqual({
      source: "/news",
      destination: "/",
      permanent: false,
    });
  });

  it("lists /about and the reservation pages", () => {
    expect(sitemapPaths()).toEqual(
      expect.arrayContaining([
        "/about",
        "/resources/community-center-reservation",
        "/resources/park-reservation",
      ])
    );
  });

  it("never lists a URL that redirects", async () => {
    const sources = new Set<string>((await redirects()).map((r) => r.source));
    expect(sitemapPaths().filter((path) => sources.has(path))).toEqual([]);
  });
});
