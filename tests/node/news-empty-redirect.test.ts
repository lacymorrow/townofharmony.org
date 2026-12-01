import { beforeEach, describe, expect, it, vi } from "vitest";
import TownCatchAllPage from "@/app/(app)/(town)/[...slug]/page";

const mocks = vi.hoisted(() => ({
  getNews: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT ${url}`);
  }),
}));

vi.mock("@/lib/town-data", () => ({ getNews: mocks.getNews }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect, notFound: vi.fn() }));
vi.mock("@/lib/builder-data-server", () => ({
  getBuilderPageContent: vi.fn(async () => ({ data: { url: "/news" } })),
}));
vi.mock("@/lib/builder-io/builder-io", () => ({ RenderBuilderContent: () => null }));
vi.mock("@/styles/builder-io.css", () => ({}));
vi.mock("@/env", () => ({
  env: { NEXT_PUBLIC_FEATURE_BUILDER_ENABLED: true, NEXT_PUBLIC_BUILDER_API_KEY: "test" },
}));

const render = (slug: string[], searchParams: Record<string, string> = {}) =>
  TownCatchAllPage({
    params: Promise.resolve({ slug }),
    searchParams: Promise.resolve(searchParams),
  });

describe("/news while empty (LAC-9472)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getNews.mockResolvedValue({ totalDocs: 0 });
  });

  it("redirects home when no article is published", async () => {
    await expect(render(["news"])).rejects.toThrow("REDIRECT /");
  });

  it("renders once an article is published", async () => {
    mocks.getNews.mockResolvedValue({ totalDocs: 1 });
    await expect(render(["news"])).resolves.toBeTruthy();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("leaves the Builder editor preview alone", async () => {
    await expect(render(["news"], { "builder.preview": "page" })).resolves.toBeTruthy();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("only applies to /news itself", async () => {
    await expect(render(["news", "an-article"])).resolves.toBeTruthy();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
