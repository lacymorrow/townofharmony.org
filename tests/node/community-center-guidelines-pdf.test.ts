import { describe, expect, it } from "vitest";
import { COMMUNITY_CENTER_RULES } from "@/data/town/community-center-guidelines";
import { buildGuidelinesPdf } from "@/lib/community-center-guidelines-pdf";

describe("community center guidelines PDF (LAC-10329)", () => {
  it("builds a real PDF from the shared rules", () => {
    const bytes = new Uint8Array(
      buildGuidelinesPdf({ phone: "(704) 546-2457", address: "Harmony, NC" })
    );
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(1000);
    expect(COMMUNITY_CENTER_RULES.length).toBeGreaterThan(0);
  });
});
