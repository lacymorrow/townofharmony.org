import { describe, expect, it } from "vitest";
import { normalizeEventPhotos, resolveEventVideo } from "@/lib/event-gallery";

describe("normalizeEventPhotos", () => {
  it("returns [] for missing or malformed input (event looks as it does today)", () => {
    expect(normalizeEventPhotos(undefined, "T")).toEqual([]);
    expect(normalizeEventPhotos("x", "T")).toEqual([]);
    expect(normalizeEventPhotos([null, {}, { image: "  " }], "T")).toEqual([]);
  });
  it("keeps rows with an image, falls back alt to the event title", () => {
    expect(
      normalizeEventPhotos([{ image: "a.jpg" }, { image: "b.jpg", caption: " Hi " }], "Fest")
    ).toEqual([
      { src: "a.jpg", alt: "Fest", caption: undefined },
      { src: "b.jpg", alt: "Hi", caption: "Hi" },
    ]);
  });
});

describe("resolveEventVideo", () => {
  it("embeds YouTube and Vimeo", () => {
    expect(resolveEventVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toEqual({
      kind: "embed",
      src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    });
    expect(resolveEventVideo("https://youtu.be/dQw4w9WgXcQ")?.kind).toBe("embed");
    expect(resolveEventVideo("https://vimeo.com/123456")).toEqual({
      kind: "embed",
      src: "https://player.vimeo.com/video/123456",
    });
  });
  it("links other http(s) URLs, rejects junk and non-http schemes", () => {
    expect(resolveEventVideo("https://example.com/v.mp4")?.kind).toBe("link");
    expect(resolveEventVideo("javascript:alert(1)")).toBeNull();
    expect(resolveEventVideo("not a url")).toBeNull();
    expect(resolveEventVideo("")).toBeNull();
    expect(resolveEventVideo(undefined)).toBeNull();
  });
});
