import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MeetingDetailBody } from "@/components/town/meetings/meeting-detail-body";
import type { TownMeeting } from "@/data/town/types";

vi.mock("@/components/town/document-viewer", () => ({
  DocumentViewer: ({ url, title }: { url: string; title: string }) => (
    <iframe src={url} title={title} />
  ),
}));

const base: TownMeeting = {
  id: 1,
  title: "December Council Meeting",
  slug: "december-council-meeting",
  type: "Council",
  meetingDate: "2026-12-14T00:00:00.000Z",
  meetingTime: "6:00 PM",
  location: "Town Hall",
  agenda: "",
  attendees: [],
  isPublic: true,
};

describe("MeetingDetailBody agenda upload (LAC-9686)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-03T12:00:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("labels an uploaded agenda on an upcoming meeting as proposed", () => {
    render(<MeetingDetailBody meeting={{ ...base, agendaUrl: "https://cdn.example/a.pdf" }} />);
    expect(screen.getByRole("heading", { name: "Proposed Agenda" })).toBeTruthy();
    expect(screen.getByTitle(/Proposed Agenda - December Council Meeting/)).toBeTruthy();
    expect(screen.getByText(/may change before the meeting/)).toBeTruthy();
  });

  it("drops the proposed label once the meeting date has passed", () => {
    render(
      <MeetingDetailBody
        meeting={{
          ...base,
          meetingDate: "2026-11-09T00:00:00.000Z",
          agendaUrl: "https://cdn.example/a.pdf",
        }}
      />
    );
    expect(screen.getByRole("heading", { name: "Agenda" })).toBeTruthy();
    expect(screen.queryByText(/Proposed/)).toBeNull();
  });

  it("treats a cleared file field (empty string) as no agenda", () => {
    render(<MeetingDetailBody meeting={{ ...base, agendaUrl: "" }} />);
    expect(screen.queryByRole("heading", { name: /Agenda/ })).toBeNull();
  });
});
