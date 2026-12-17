export interface EventPhoto {
  src: string;
  alt: string;
  caption?: string;
}

export type EventVideo = { kind: "embed"; src: string } | { kind: "link"; href: string };

const clean = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** Editor-entered `photos` list -> renderable photos. Drops rows with no image. */
export const normalizeEventPhotos = (raw: unknown, eventTitle: string): EventPhoto[] => {
  if (!Array.isArray(raw)) return [];
  const photos: EventPhoto[] = [];
  for (const row of raw) {
    const item = (row ?? {}) as Record<string, unknown>;
    const src = clean(item.image);
    if (!src) continue;
    const caption = clean(item.caption);
    photos.push({ src, alt: caption || eventTitle, caption: caption || undefined });
  }
  return photos;
};

/** YouTube/Vimeo links become embeds; any other http(s) link stays a plain link. */
export const resolveEventVideo = (raw: unknown): EventVideo | null => {
  const value = clean(raw);
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.split("/")[1] || null;
  else if (host === "youtube.com" || host === "m.youtube.com") {
    id =
      url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1] || null;
  }
  if (id && /^[\w-]{6,20}$/.test(id)) {
    return { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === "vimeo.com") {
    const vid = url.pathname.match(/^\/(\d+)/)?.[1];
    if (vid) return { kind: "embed", src: `https://player.vimeo.com/video/${vid}` };
  }
  return { kind: "link", href: url.toString() };
};
