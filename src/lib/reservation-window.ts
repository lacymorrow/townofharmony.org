/**
 * Community Center reservation window (LAC-10333). Shared by the server action
 * and the form so the min/max on the inputs and the server rules cannot drift.
 * Hours match /resources/community-center-reservation ("10:00 AM and 10:00 PM").
 */
export const RESERVATION_TIME_ZONE = "America/New_York";
export const RESERVATION_OPEN_TIME = "10:00";
export const RESERVATION_CLOSE_TIME = "22:00";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Today's calendar date in town time, as YYYY-MM-DD (en-CA formats that way). */
export const getTownToday = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: RESERVATION_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

export interface ReservationWindowInput {
  eventDate: string;
  startTime: string;
  endTime: string;
}

export interface ReservationWindowError {
  field: "eventDate" | "startTime" | "endTime";
  message: string;
}

/** Returns the first problem with the requested slot, or null when it is valid. */
export const validateReservationWindow = (
  { eventDate, startTime, endTime }: ReservationWindowInput,
  now: Date = new Date()
): ReservationWindowError | null => {
  if (!DATE_RE.test(eventDate) || Number.isNaN(Date.parse(`${eventDate}T00:00:00Z`))) {
    return { field: "eventDate", message: "Please choose a valid date for your event" };
  }
  if (eventDate < getTownToday(now)) {
    return { field: "eventDate", message: "Please choose today or a future date" };
  }
  if (!TIME_RE.test(startTime)) {
    return { field: "startTime", message: "Please choose a valid start time" };
  }
  if (!TIME_RE.test(endTime)) {
    return { field: "endTime", message: "Please choose a valid end time" };
  }
  if (startTime < RESERVATION_OPEN_TIME || startTime > RESERVATION_CLOSE_TIME) {
    return { field: "startTime", message: "The Community Center is available 10 AM to 10 PM" };
  }
  if (endTime < RESERVATION_OPEN_TIME || endTime > RESERVATION_CLOSE_TIME) {
    return { field: "endTime", message: "The Community Center is available 10 AM to 10 PM" };
  }
  if (endTime <= startTime) {
    return { field: "endTime", message: "End time must be after the start time" };
  }
  return null;
};
