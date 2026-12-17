/**
 * Builder.io data model definitions for the Town of Harmony.
 * Maps TypeScript interfaces to Builder.io model schemas.
 * Used by scripts/seed-builder-data.ts to create models via Admin SDK.
 */

interface BuilderField {
  name: string;
  type: string;
  required?: boolean;
  defaultValue?: unknown;
  enum?: string[];
  subFields?: BuilderField[];
  model?: string;
  regex?: { pattern: string; message: string };
  helperText?: string;
  friendlyName?: string;
  advanced?: boolean;
  allowedFileTypes?: string[];
}

interface BuilderModelDefinition {
  name: string;
  kind: "data";
  /** Field name used to auto-populate the Builder entry name (so editors don't have to fill in a separate "name" field at the top). */
  nameField?: string;
  /** Short description shown in the Builder.io content editor for this model. */
  helperText?: string;
  fields: BuilderField[];
}

interface FieldExtras {
  friendlyName?: string;
  helperText?: string;
  /** Tucks the field under Builder's "Advanced" toggle so editors see only what matters. */
  advanced?: boolean;
}

const text = (name: string, required = false, extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "text",
  required,
  ...extras,
});

const longText = (name: string, extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "longText",
  ...extras,
});

const richText = (name: string, extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "richText",
  ...extras,
});

const num = (name: string): BuilderField => ({
  name,
  type: "number",
});

const bool = (name: string, defaultValue = false, extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "boolean",
  defaultValue,
  ...extras,
});

const date = (name: string, extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "date",
  ...extras,
});

const url = (name: string, extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "url",
  ...extras,
});

const file = (
  name: string,
  allowedFileTypes = ["jpeg", "png", "webp", "svg", "gif"],
  extras: FieldExtras = {}
): BuilderField => ({
  name,
  type: "file",
  allowedFileTypes,
  ...extras,
});

const tags = (name: string, extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "Tags",
  ...extras,
});

const emailField = (name: string): BuilderField => ({
  name,
  type: "email",
});

const phone = (name: string): BuilderField => ({
  name,
  type: "text",
  regex: {
    pattern: "^[\\+]?[(]?[0-9]{3}[)]?[-\\s\\.]?[0-9]{3}[-\\s\\.]?[0-9]{4,6}$",
    message: "Enter a valid phone number (e.g. 555-555-5555)",
  },
});

const enumText = (name: string, values: string[], extras: FieldExtras = {}): BuilderField => ({
  name,
  type: "text",
  enum: values,
  ...extras,
});

const reference = (name: string, model: string): BuilderField => ({
  name,
  type: "reference",
  model,
});

const list = (name: string, subFields: BuilderField[]): BuilderField => ({
  name,
  type: "list",
  subFields,
});

export const modelDefinitions: BuilderModelDefinition[] = [
  // --- Simple Models (Phase 2) ---
  {
    name: "town-team-member",
    kind: "data",
    // Display order is managed by Builder.io's drag-and-drop priority in the
    // CMS list view — no `sortOrder` field. Consumers fetch with
    // `sort: { priority: -1 }` so the rendered list matches CMS order.
    fields: [
      text("name", true),
      text("title", true),
      enumText("category", [
        "Executive",
        "Town Council",
        "Board of Aldermen",
        "Department Heads",
        "Staff",
      ]),
      emailField("email"),
      file("image"),
      phone("phone"),
      text("mayorSince"),
      text("termExpires"),
      text("department"),
      bool("isActive", true),
    ],
  },
  {
    name: "town-emergency-service",
    kind: "data",
    fields: [
      text("title", true),
      longText("description"),
      { ...phone("phone"), required: true },
      enumText("category", ["immediate", "public-safety", "utility", "health"]),
      text("icon"),
      tags("preparedness"),
    ],
  },
  {
    name: "town-history-article",
    kind: "data",
    // Display order is managed by Builder.io's drag-and-drop priority in the
    // CMS list view — no `sortOrder` field. Consumers fetch with
    // `sort: { priority: -1 }` so the rendered timeline matches CMS order.
    fields: [
      text("title", true),
      text("slug", true),
      enumText("type", ["period", "landmark"]),
      text("era"),
      text("year"),
      text("address"),
      richText("description"),
      richText("content"),
      file("image"),
      tags("highlights"),
    ],
  },
  {
    name: "town-point-of-interest",
    kind: "data",
    fields: [
      text("name", true),
      text("slug", true),
      text("category", false, {
        helperText:
          "Grouping label for the filter bar (e.g. Parks, Government, Historic Sites). New categories appear in the filter automatically.",
      }),
      richText("description"),
      file("image"),
      text("address"),
      text("hours"),
      tags("amenities"),
      url("link"),
    ],
  },
  {
    name: "town-resource",
    kind: "data",
    fields: [
      text("title", true),
      text("slug", true),
      enumText("type", ["document", "service", "link"]),
      text("category"),
      text("icon"),
      richText("description"),
      text("contactPhone"),
      text("contactEmail"),
      url("externalUrl"),
    ],
  },
  {
    name: "town-announcement",
    kind: "data",
    nameField: "title",
    helperText:
      "The notice bar across the top of every page. The newest notice that is switched on and not past its end date is the one shown.",
    // Ordered as the editor reads them. Only these fields reach the banner;
    // the rest stay under Advanced so existing entries keep their data.
    fields: [
      text("title", true, {
        friendlyName: "Headline",
        helperText: 'Short and bold, e.g. "Christmas Parade Application Now Available".',
      }),
      longText("content", {
        friendlyName: "Message",
        helperText: "One or two sentences shown after the headline.",
      }),
      file("file", ["pdf", "doc", "docx", "jpeg", "jpg", "png"], {
        friendlyName: "Attachment",
        helperText:
          'Upload a PDF or image. "View details" opens it in a new tab. Replace it here to update the file.',
      }),
      text("link", false, {
        friendlyName: "Link",
        helperText:
          'Used only when there is no attachment. A page on this site (e.g. "/contact") or a full web address.',
      }),
      bool("isActive", true, {
        friendlyName: "Show on site",
        helperText: "Switch off to take the notice down.",
      }),
      date("endsAt", {
        friendlyName: "Hide after",
        helperText: "Optional. The notice disappears on its own after this date.",
      }),
      date("startsAt", {
        friendlyName: "Show from",
        helperText: "Optional. Leave blank to show it as soon as it is published.",
      }),
      enumText("level", ["info", "warning", "critical"], {
        friendlyName: "Label",
        helperText: 'info and warning show "Notice". critical shows "Alert".',
      }),
      longText("message", { advanced: true, helperText: "Not shown in the notice bar." }),
      date("createdAt", { advanced: true, helperText: "Not shown in the notice bar." }),
      date("updatedAt", { advanced: true, helperText: "Not shown in the notice bar." }),
      url("externalUrl", {
        advanced: true,
        helperText: "Older link field. Use Attachment or Link instead.",
      }),
      tags("affectedAreas", { advanced: true, helperText: "Not shown in the notice bar." }),
      text("contactInfo", false, { advanced: true, helperText: "Not shown in the notice bar." }),
      tags("instructions", { advanced: true, helperText: "Not shown in the notice bar." }),
    ],
  },
  {
    name: "town-settings",
    kind: "data",
    fields: [
      text("siteTitle", true),
      longText("siteDescription"),
      phone("contactPhone"),
      text("contactAddress"),
      text("contactMailingAddress", false, {
        helperText:
          'Mailing address shown on the Contact page (e.g. "P.O. Box 118, Harmony, NC 28634").',
      }),
      emailField("contactEmail"),
      text("officeHoursWeekday"),
      text("officeHoursWeekend"),
      url("socialFacebook"),
      url("socialTwitter"),
      url("socialYoutube"),
      text("brandingTagline"),
      text("brandingEstablished"),
      text("brandingCounty"),
      text("brandingState"),
      text("sewerContactAddress", false, {
        helperText: "Mailing address shown on the /sewer contact block.",
      }),
      {
        ...phone("sewerContactPhone"),
        helperText:
          "Phone number shown on all sewer pages. Leave blank to fall back to the built-in value.",
      },
      text("sewerContactHours", false, {
        helperText: "Office hours shown on the /sewer contact block.",
      }),
      emailField("sewerContactEmail"),
      text("sewerPageHeading", false, {
        helperText: "H1 shown at the top of /sewer.",
      }),
      longText("sewerPageDescription", {
        helperText: "Intro paragraph under the /sewer heading.",
      }),
      text("sewerPaymentHeading", false, {
        helperText: "H1 shown at the top of /pay/sewer.",
      }),
      longText("sewerSuccessCopy", {
        helperText: "Body copy shown on the /pay/sewer/success confirmation page.",
      }),
      longText("sewerCancelCopy", {
        helperText: "Body copy shown on the /pay/sewer/cancel page.",
      }),
      text("homepageHeroBadgeText", false, {
        helperText: 'Small badge above the hero title (e.g. "Est. 1927 · Iredell County").',
      }),
      text("homepageHeroSecondaryCtaText", false, {
        helperText: "Label for the secondary button in the hero.",
      }),
      text("homepageHeroSecondaryCtaHref", false, {
        helperText: 'URL for the secondary hero button (e.g. "/meetings").',
      }),
      text("homepageQuickLinksHeading", false, {
        helperText: 'Heading above the Town Services grid (e.g. "Town Services").',
      }),
      text("homepageQuickLinksSubheading", false, {
        helperText: "Subheading under the Town Services heading.",
      }),
      text("homepageLatestNewsHeading", false, {
        helperText: 'Heading above the Latest News section (e.g. "Latest News").',
      }),
      text("homepageUpcomingEventsHeading", false, {
        helperText: 'Heading above the Upcoming Events section (e.g. "Upcoming Events").',
      }),
      text("homepageSpotlightBadge", false, {
        helperText: "Small badge label above the spotlight title.",
      }),
      text("homepageSpotlightTitle", false, {
        helperText: "Spotlight card title on the homepage.",
      }),
      longText("homepageSpotlightDescription", {
        helperText: "Body copy for the spotlight card.",
      }),
      text("homepageSpotlightCtaText", false, {
        helperText: 'Label for the spotlight link (e.g. "Learn More").',
      }),
      text("homepageSpotlightCtaHref", false, {
        helperText: 'URL for the spotlight link (e.g. "/history").',
      }),
      text("homepageSpotlightImageLetter", false, {
        helperText: 'Large decorative letter in the spotlight image area (e.g. "H").',
      }),
      longText("footerCopyright", {
        helperText:
          "Copyright line in the site footer. Supports {year} and {siteTitle} placeholders. Leave blank to use the default.",
      }),
      list("footerLegalLinks", [text("name", true), text("href", true)]),
      text("notFoundEyebrow", false, {
        helperText: "Small label above the 404 heading (e.g. 'Page not found').",
      }),
      text("notFoundHeading", false, {
        helperText: "H1 shown on the 404 page.",
      }),
      longText("notFoundBody", {
        helperText: "Body paragraph on the 404 page.",
      }),
      text("notFoundCtaLabel", false, {
        helperText: "Label on the primary 'return home' button on the 404 page.",
      }),
      text("mapPageTitle", false, {
        helperText: "Title shown in the /map toolbar (e.g. 'Interactive Business Map').",
      }),
      text("mapLegendTitle", false, {
        helperText: "Header on the collapsible map legend (e.g. 'Legend').",
      }),
      text("mapBoundaryLabel", false, {
        helperText: "Label for the town boundary line in the map legend.",
      }),
      longText("teamIntroText", {
        helperText:
          "Intro paragraph under 'Our Team' when no Builder page overrides it. Shown as a fallback.",
      }),
    ],
  },
  {
    name: "town-navigation",
    kind: "data",
    fields: [
      list("mainNav", [text("name", true), text("href", true), text("parentName")]),
      list("topBarLinks", [text("name", true), text("href", true), text("icon")]),
      list("quickLinks", [
        text("title", true),
        text("href", true),
        longText("description"),
        text("icon"),
        text("color"),
      ]),
      list("footerLinks", [text("category", true), text("name", true), text("href", true)]),
    ],
  },

  // --- Collection Models (Phase 3) ---
  {
    name: "town-news",
    kind: "data",
    fields: [
      text("title", true),
      text("slug", true),
      richText("excerpt"),
      richText("content"),
      file("featuredImage"),
      enumText("status", ["published", "draft"]),
      date("publishedAt"),
      tags("categories"),
      tags("tags"),
      num("viewCount"),
      reference("author", "town-team-member"),
    ],
  },
  {
    name: "town-event",
    kind: "data",
    // Use the event title as the Builder entry name so editors don't need
    // to type a separate "Name" at the top — fixes "doesn't recognize
    // title" save errors.
    nameField: "title",
    fields: [
      text("title", true, {
        friendlyName: "Event title",
        helperText: "Public title shown on the events list and detail pages.",
      }),
      text("slug", false, {
        friendlyName: "URL slug",
        helperText:
          "URL-friendly version of the title (e.g. spring-festival-2026). Leave blank to auto-generate.",
      }),
      richText("description", {
        friendlyName: "Short description",
        helperText: "1–2 sentence summary shown on event listings.",
      }),
      richText("content", {
        friendlyName: "Event details",
        helperText: "Full event description shown on the event page.",
      }),
      file("featuredImage"),
      date("eventDate", {
        friendlyName: "Event date",
        helperText:
          "Date of the event. The time portion is ignored — use the Start time and End time fields below.",
      }),
      text("eventTime", undefined, {
        friendlyName: "Start time",
        helperText: 'Free-form start time (e.g. "4:00 PM" or "All day").',
      }),
      text("endTime", undefined, {
        friendlyName: "End time",
        helperText: 'Free-form end time (e.g. "7:00 PM" or "All day").',
      }),
      text("locationAddress", undefined, {
        friendlyName: "Location / address",
        helperText: "Venue name and/or street address.",
      }),
      text("organizer", undefined, {
        friendlyName: "Organizer",
        helperText: 'Organizer name (e.g. "Town of Harmony").',
      }),
      list("photos", [
        file("image", undefined, { friendlyName: "Photo" }),
        text("caption", false, { helperText: "Optional. Also used as the photo's description." }),
      ]),
      url("videoUrl", {
        friendlyName: "Video link",
        helperText: "Optional. A YouTube or Vimeo link shows the video on the event page.",
      }),
      emailField("contactEmail"),
      phone("contactPhone"),
      enumText("status", ["upcoming", "past", "cancelled"]),
      bool("isRecurring"),
      tags("categories"),
      tags("tags"),
    ],
  },
  {
    name: "town-meeting",
    kind: "data",
    fields: [
      text("title", true),
      text("slug", true),
      enumText("type", ["Council", "Planning", "Public Hearing", "Special Meeting"]),
      date("meetingDate"),
      text("meetingTime"),
      text("location"),
      richText("agenda"),
      file("agendaUrl", ["pdf", "doc", "docx"], {
        friendlyName: "Agenda file (PDF)",
        helperText:
          'Upload the agenda here, before or after the meeting. Until the meeting date it shows on the site as "Proposed Agenda". Replace the file to update it.',
      }),
      tags("attendees"),
      bool("isPublic", true),
      richText("minutes"),
      url("minutesUrl"),
      url("videoUrl"),
      url("audioUrl"),
    ],
  },
  {
    name: "town-business",
    kind: "data",
    fields: [
      text("name", true),
      text("slug", true),
      richText("description"),
      file("logo"),
      text("category"),
      text("contactName"),
      emailField("email"),
      phone("phone"),
      url("website"),
      text("address"),
      text("city"),
      text("stateCode"),
      text("zipCode"),
      richText("hours"),
      list("images", [file("image")]),
      bool("isVerified"),
      bool("isFeatured"),
    ],
  },
  {
    name: "town-election",
    kind: "data",
    fields: [
      text("title", true),
      text("slug", true),
      richText("description"),
      date("electionDate"),
      date("registrationDeadline"),
      date("earlyVotingStart"),
      date("earlyVotingEnd"),
      list("pollingLocations", [text("name"), text("address"), text("hours")]),
      bool("isActive", true),
      list("candidates", [
        text("name"),
        text("position"),
        text("party"),
        longText("bio"),
        num("sortOrder"),
      ]),
      url("resultsUrl"),
      file("sampleBallot", ["pdf", "jpeg", "png"]),
    ],
  },

  // --- Static Pages ---
  // Editable prose for a small set of hardcoded routes (/about, /accessibility,
  // /privacy). The routes themselves stay hardcoded in Next.js — this model
  // only carries the body copy. Slug matches the URL segment (e.g. "about").
  {
    name: "town-static-page",
    kind: "data",
    nameField: "title",
    helperText:
      "Editable prose for hardcoded pages like /about, /accessibility, /privacy. The `slug` must match the URL segment (e.g. `about`). Leave blank to fall back to the built-in copy.",
    fields: [
      text("slug", true, {
        helperText:
          "URL segment for the page — e.g. `about` for /about, `accessibility` for /accessibility, `privacy` for /privacy.",
      }),
      text("title", true, {
        helperText: "Page heading rendered as <h1>.",
      }),
      richText("body", {
        helperText: "Full page body. Rendered as sanitized HTML inside a standard prose container.",
      }),
    ],
  },

  // --- Community Center photos (LAC-10329) ---
  {
    name: "town-community-center-photo",
    kind: "data",
    nameField: "caption",
    helperText:
      "Photos shown on /resources/community-center-reservation. Add one entry per photo. With none published, the page shows the built-in exterior photo.",
    fields: [
      file("image"),
      text("alt", false, {
        helperText: "Describe the photo for screen readers, e.g. 'Main hall set up for a wedding'.",
      }),
      text("caption"),
      num("order"),
    ],
  },

  // --- Homepage ---
  {
    name: "town-homepage-slide",
    kind: "data",
    fields: [
      text("title", true),
      text("subtitle"),
      longText("description"),
      file("image"),
      {
        ...file("video", ["mp4", "webm", "mov", "m4v"]),
        helperText:
          "Optional background video (muted, autoplay, playsInline). Image field is used as the poster and as the fallback when video is missing or the browser can't play it, or when the visitor prefers reduced motion.",
      },
      text("ctaText"),
      text("ctaHref"),
    ],
  },

  // --- Contact Form Inquiry Types ---
  // Display order is managed by Builder.io's drag-and-drop priority in the
  // CMS list view — no `sortOrder` field needed. The form fetches with
  // `sort: { priority: -1 }` so the rendered <select> matches CMS order.
  {
    name: "town-contact-inquiry-type",
    kind: "data",
    fields: [text("value", true), text("label", true), bool("isActive", true)],
  },

  // --- Sewer Rates ---
  {
    name: "town-sewer-rate",
    kind: "data",
    fields: [
      text("tierId", true),
      text("name", true),
      longText("description"),
      enumText("location", ["in-town", "out-of-town"]),
      enumText("type", ["residential", "nonresidential"]),
      num("monthlyRate"),
    ],
  },

  // --- Map Businesses (dynamic sync from Google Places + manual overrides) ---
  {
    name: "town-map-business",
    kind: "data",
    fields: [
      text("name", true),
      text("address", true),
      text("phone"),
      enumText("category", [
        "Restaurant & Food",
        "Retail & Shopping",
        "Auto & Transportation",
        "Health & Wellness",
        "Community & Government",
        "Churches & Religious",
        "Gas & Fuel",
        "Banking & Finance",
        "Services & Contractors",
        "Other",
      ]),
      num("lat"),
      num("lng"),
      longText("description"),
      text("googlePlaceId"),
      bool("isOverride", false),
      text("businessStatus"),
    ],
  },
];

export type { BuilderField, BuilderModelDefinition };
