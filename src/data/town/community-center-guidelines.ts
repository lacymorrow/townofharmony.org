/**
 * Community Center reservation guidelines. One source for the web page and the
 * printable PDF, so the two can never drift apart (LAC-10329).
 */

export const COMMUNITY_CENTER_EQUIPMENT: readonly string[] = [
  "Tables and chairs for up to 120 guests",
  "Children's high chairs",
  "Electric range, microwave, refrigerator",
  "Paper towels, trash bags, broom, mop",
];

export const COMMUNITY_CENTER_EQUIPMENT_NOTE =
  "No cleaning supplies, dishcloths, eating/serving utensils, dishes, or glasses are provided. Grills are furnished in the park; personal grills and fryers are not allowed on the premises.";

export const COMMUNITY_CENTER_RULES: readonly string[] = [
  "Available for rental between 10:00 AM and 10:00 PM",
  "Reservation application and payment must be received when the reservation is made",
  "Cancellation must be made no less than 30 days before the reservation date",
  "Maximum capacity per Fire Code: 120 people",
  "Application does not include the Tomlinson-Moore Family Park picnic shelter (separate application)",
  "No alcohol, drugs, firearms, or animals",
  "No loud noise — only small stereo systems permitted",
  "No smoking inside the Community Center",
  "No nails, screws, staples, or tape on walls, woodwork, floors, or ceiling",
  "Day-before decoration available 3:00 PM – 5:00 PM for an additional $50 (only if the building is unrented that day)",
];

export const COMMUNITY_CENTER_GUIDELINES_PDF_PATH =
  "/resources/community-center-reservation/guidelines.pdf";

/** Verified 2026-12-16: shows the building and its sign. */
export const COMMUNITY_CENTER_FALLBACK_PHOTO = {
  src: "/images/town/community-center.webp",
  alt: "The Harmony Community Center, a white single-story building with a red metal roof and its wooden sign in front",
};
