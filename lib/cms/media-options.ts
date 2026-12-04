// Shared by the upload controls (client) and the media module (server).

/** Image formats accepted for upload. SVG is excluded: it can carry scripts. */
export const imageContentTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

/** Every format accepted by the media library. */
export const mediaContentTypes = [
  ...imageContentTypes,
  "application/pdf",
] as const;

/** Keeps uploads under the request limit of common hosts (Vercel: 4.5 MB). */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
