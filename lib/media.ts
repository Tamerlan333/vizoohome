/** Listing media rules, shared by the browser and the server. Files live in Cloudflare R2; the database keeps only the key (listing_media.r2_key). */
export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" };
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024, MAX_VIDEO_BYTES = 100 * 1024 * 1024;
export const ACCEPT = [...Object.keys(IMAGE_TYPES), ...Object.keys(VIDEO_TYPES)].join(",");
export type MediaKind = "image" | "video";
export const kindOf = (contentType: string): MediaKind | null => (contentType in IMAGE_TYPES ? "image" : contentType in VIDEO_TYPES ? "video" : null);
export const extOf = (contentType: string): string | null => IMAGE_TYPES[contentType] ?? VIDEO_TYPES[contentType] ?? null;
export const maxBytes = (k: MediaKind) => (k === "image" ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES);
/** Public base URL of the R2 bucket (custom domain or the r2.dev URL). Public by nature. */
export const R2_PUBLIC_URL = (process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "").replace(/\/$/, "");
/** "" when the public URL is not configured yet (callers then skip the file). */
export const mediaUrl = (key: string): string => (R2_PUBLIC_URL && key ? `${R2_PUBLIC_URL}/${key}` : "");
