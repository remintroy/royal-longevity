import "server-only";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { listMedia } from "./media";

const publicRoot = path.join(process.cwd(), "public");
const imageExtensions = /\.(?:webp|png|jpe?g|avif)$/i;

/** Every image under /assets/images, as site URLs, sorted by folder. */
export async function listSiteImages(): Promise<string[]> {
  try {
    const root = path.join(publicRoot, "assets/images");
    const entries = await readdir(root, { recursive: true });
    return entries
      .filter((entry) => imageExtensions.test(entry))
      .map((entry) => `/assets/images/${entry.split(path.sep).join("/")}`)
      .sort();
  } catch {
    return [];
  }
}

/** Images an editor can choose: uploaded images (newest first), then the site's own images. */
export async function listImageLibrary(): Promise<string[]> {
  const [uploaded, siteImages] = await Promise.all([
    listMedia("image"),
    listSiteImages(),
  ]);
  return [...uploaded.map((file) => file.url), ...siteImages];
}

const galleryPrefix = "/assets/images/gallery/";

/** Catalogue images are referenced by key: a path under the gallery folder without ".webp". */
export function galleryKeyFromUrl(url: string) {
  return url.startsWith(galleryPrefix) && url.endsWith(".webp")
    ? url.slice(galleryPrefix.length, -".webp".length)
    : null;
}

/**
 * Converts a chosen image URL to what the catalogue stores: a gallery key for
 * built-in photos, or the URL itself for an uploaded image. Null for any other image.
 */
export function catalogueImageFromUrl(url: string) {
  return url.startsWith("https://") ? url : galleryKeyFromUrl(url);
}
