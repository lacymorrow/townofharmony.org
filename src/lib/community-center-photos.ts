import { COMMUNITY_CENTER_FALLBACK_PHOTO } from "@/data/town/community-center-guidelines";
import { fetchBuilderContent } from "@/lib/builder-content-fetch";

export interface CommunityCenterPhoto {
  src: string;
  alt: string;
  caption?: string;
}

interface BuilderPhotoData {
  image?: string;
  alt?: string;
  caption?: string;
  order?: number;
}

/**
 * Photos editors upload in Builder ("town-community-center-photo"). Falls back
 * to the one verified built-in exterior photo when Builder has none or fails.
 */
export async function getCommunityCenterPhotos(): Promise<CommunityCenterPhoto[]> {
  try {
    const { results } = await fetchBuilderContent<BuilderPhotoData>("town-community-center-photo", {
      limit: 20,
    });
    const photos = results
      .filter((entry) => typeof entry.data.image === "string" && entry.data.image.trim() !== "")
      .sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0))
      .map((entry) => ({
        src: entry.data.image as string,
        alt: entry.data.alt?.trim() || entry.data.caption?.trim() || "Harmony Community Center",
        caption: entry.data.caption?.trim() || undefined,
      }));
    if (photos.length > 0) return photos;
  } catch {
    // fall through to the built-in photo
  }
  return [COMMUNITY_CENTER_FALLBACK_PHOTO];
}
