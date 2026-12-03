"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { meetings as staticMeetings } from "@/data/town/meetings";
import type { TownMeeting } from "@/data/town/types";
import { useBuilderPaginatedData } from "@/lib/builder-data";
import { getTodayString, toDateOnly } from "@/lib/date-only";
import { getCanonicalMeetingSlug } from "@/lib/meeting-slug";
import { formatTime } from "@/lib/utils";

interface TownMeetingsListProps {
  itemsPerPage?: number;
  showCalendar?: boolean;
}

/**
 * Well-known meeting types shown first in the type filter, in this order.
 * Meeting types entered in Builder.io that aren't listed here still appear,
 * sorted alphabetically after these — editors can add new types without a
 * code change.
 */
const PREFERRED_TYPE_ORDER = ["Council", "Planning", "Public Hearing", "Special Meeting"] as const;

const isUpcomingMeeting = (meeting: TownMeeting): boolean => {
  const day = toDateOnly(meeting.meetingDate);
  return day === null || day >= getTodayString();
};

const STATUS_OPTIONS = [
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "has-recordings", label: "Has Recordings" },
  { value: "has-minutes", label: "Has Minutes" },
] as const;

const MONTHS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const TYPE_BADGE_COLORS: Record<string, string> = {
  Council: "bg-sage/15 text-sage-dark border-sage/30",
  Planning: "bg-wheat/30 text-[#7A6520] border-wheat/50",
  "Public Hearing": "bg-barn-red/10 text-barn-red border-barn-red/20",
  "Special Meeting": "bg-primary/10 text-primary border-primary/20",
};

const Pagination = ({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) => {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  for (let i = 1; i <= totalPages; i++) {
    pages.push(i);
  }

  return (
    <nav className="mt-8 flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        className="rounded-md border border-stone bg-white px-3 py-2 text-sm font-medium text-sage-dark transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
            p === page
              ? "bg-sage-dark text-white"
              : "border border-stone bg-white text-sage-dark hover:bg-cream"
          }`}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        className="rounded-md border border-stone bg-white px-3 py-2 text-sm font-medium text-sage-dark transition-colors hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </nav>
  );
};

export const TownMeetingsList = ({
  itemsPerPage = 10,
  showCalendar = false,
}: TownMeetingsListProps) => {
  const searchParams = useSearchParams();
  const router = useRouter();

  const page = Number(searchParams?.get("page")) || 1;
  const type = searchParams?.get("type") || undefined;
  const month = searchParams?.get("month") || undefined;
  const year = searchParams?.get("year") || undefined;
  const status = searchParams?.get("status") || undefined;

  const {
    docs,
    allData: allMeetings,
    totalPages,
  } = useBuilderPaginatedData<TownMeeting>("town-meeting", {
    page,
    limit: itemsPerPage,
    fallbackData: staticMeetings,
    filter: (meeting) => {
      if (type && meeting.type !== type) return false;
      if (month || year) {
        const d = new Date(meeting.meetingDate);
        if (month && String(d.getMonth() + 1) !== month) return false;
        if (year && String(d.getFullYear()) !== year) return false;
      }
      if (status) {
        const today = getTodayString();
        // Unparseable dates classify as upcoming, matching the agenda/minutes split.
        const meetingDay = toDateOnly(meeting.meetingDate);
        const isPast = meetingDay ? meetingDay < today : false;
        if (status === "upcoming" && isPast) return false;
        if (status === "past" && !isPast) return false;
        if (status === "has-recordings" && !meeting.videoUrl && !meeting.audioUrl) return false;
        if (status === "has-minutes" && !meeting.minutes && !meeting.minutesUrl) return false;
      }
      return true;
    },
    clientSort: (a, b) => new Date(b.meetingDate).getTime() - new Date(a.meetingDate).getTime(),
  });

  const availableTypes = useMemo(() => {
    const typeSet = new Set<string>();
    for (const meeting of allMeetings) {
      const t = meeting.type?.trim();
      if (t) typeSet.add(t);
    }
    const preferred = PREFERRED_TYPE_ORDER.filter((t) => typeSet.has(t));
    const preferredSet = new Set<string>(PREFERRED_TYPE_ORDER);
    const extras = [...typeSet]
      .filter((t) => !preferredSet.has(t))
      .sort((a, b) => a.localeCompare(b));
    return [...preferred, ...extras];
  }, [allMeetings]);

  const updateParams = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    }
    if (!("page" in updates)) {
      params.delete("page");
    }
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const currentYear = new Date().getFullYear();
  const years = [String(currentYear - 1), String(currentYear), String(currentYear + 1)];

  return (
    <section className="bg-cream py-12">
      <div className="container mx-auto px-4">
        {/* Filters */}
        <div className="mb-8 flex flex-wrap gap-4">
          <select
            value={type || ""}
            onChange={(e) => updateParams({ type: e.target.value || undefined })}
            className="town-select rounded-lg border border-stone bg-white py-2 pl-3 pr-9 text-sm text-[#2D2A24] focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/40"
          >
            <option value="">All Types</option>
            {availableTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={status || ""}
            onChange={(e) => updateParams({ status: e.target.value || undefined })}
            className="town-select rounded-lg border border-stone bg-white py-2 pl-3 pr-9 text-sm text-[#2D2A24] focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/40"
          >
            <option value="">All Meetings</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={month || ""}
            onChange={(e) =>
              updateParams({
                month: e.target.value || undefined,
                year: e.target.value ? year || String(currentYear) : undefined,
              })
            }
            className="town-select rounded-lg border border-stone bg-white py-2 pl-3 pr-9 text-sm text-[#2D2A24] focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/40"
          >
            <option value="">All Months</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={year || ""}
            onChange={(e) => updateParams({ year: e.target.value || undefined })}
            className="town-select rounded-lg border border-stone bg-white py-2 pl-3 pr-9 text-sm text-[#2D2A24] focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/40"
          >
            <option value="">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Calendar View Placeholder */}
        {showCalendar && (
          <div className="mb-8 rounded-lg border border-stone bg-white p-6 text-center text-[#635E56]">
            <p className="text-sm">Calendar view - meeting dates are highlighted below</p>
          </div>
        )}

        {/* Meetings List */}
        {docs.length > 0 ? (
          <div className="space-y-4">
            {docs.map((meeting) => {
              const meetingDate = new Date(meeting.meetingDate);
              // Builder returns cleared fields as "" — skip the pill entirely
              // rather than render an empty badge (LAC-3622).
              const typeLabel = meeting.type?.trim();
              const badgeClass =
                TYPE_BADGE_COLORS[typeLabel ?? ""] || "bg-stone text-[#4A4640] border-stone";
              // Editors reuse slugs across months ("town-council-meeting"), so
              // link by canonical date-suffixed slug to keep every row unique.
              const slug = getCanonicalMeetingSlug(meeting);

              return (
                <Link
                  key={slug}
                  href={`/meetings/${slug}`}
                  className="group block overflow-hidden rounded-lg border border-stone bg-white transition-shadow hover:shadow-lg"
                >
                  <div className="flex flex-col md:flex-row">
                    {/* Date Badge */}
                    <div className="flex w-full flex-shrink-0 flex-col items-center justify-center bg-sage-dark py-4 text-white md:w-28 md:py-0">
                      <span className="text-sm font-medium uppercase">
                        {meetingDate.toLocaleDateString("en-US", {
                          month: "short",
                        })}
                      </span>
                      <span className="text-3xl font-bold leading-tight">
                        {meetingDate.getDate()}
                      </span>
                      <span className="text-sm opacity-80">{meetingDate.getFullYear()}</span>
                    </div>

                    {/* Meeting Content */}
                    <div className="flex-1 p-5 md:py-4">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        {typeLabel && (
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
                          >
                            {typeLabel}
                          </span>
                        )}
                        {(meeting.videoUrl || meeting.audioUrl) && (
                          <span className="rounded-full bg-sage/10 px-2 py-0.5 text-xs text-sage-dark">
                            Recording Available
                          </span>
                        )}
                        {meeting.agendaUrl && (
                          <span className="rounded-full bg-sage/10 px-2 py-0.5 text-xs text-sage-dark">
                            {isUpcomingMeeting(meeting) ? "Proposed Agenda" : "Agenda Available"}
                          </span>
                        )}
                        {(meeting.minutes || meeting.minutesUrl) && (
                          <span className="rounded-full bg-wheat/20 px-2 py-0.5 text-xs text-[#7A6520]">
                            Minutes Available
                          </span>
                        )}
                      </div>
                      <h2 className="mb-1 text-lg font-semibold text-[#2D2A24] transition-colors group-hover:text-sage-dark">
                        {meeting.title}
                      </h2>
                      <div className="mb-2 flex flex-wrap gap-4 text-base text-[#635E56]">
                        <span>{meeting.meetingTime ? formatTime(meeting.meetingTime) : ""}</span>
                        <span>{meeting.location}</span>
                      </div>
                      {Array.isArray(meeting.attendees) && meeting.attendees.length > 0 && (
                        <p className="text-sm text-[#635E56]">
                          Attendees: {meeting.attendees.slice(0, 3).join(", ")}
                          {meeting.attendees.length > 3 && ` +${meeting.attendees.length - 3} more`}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center">
            <p className="text-lg text-[#635E56]">No meetings found.</p>
          </div>
        )}

        {/* Pagination */}
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={(p) => updateParams({ page: String(p) })}
        />
      </div>
    </section>
  );
};
