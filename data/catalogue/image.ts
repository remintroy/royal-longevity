/**
 * A catalogue image is either a key under /assets/images/gallery (for example
 * "salon") or the full https:// address of an image uploaded in the CMS.
 */
export function catalogueImageSrc(image: string) {
  return image.startsWith("https://")
    ? image
    : `/assets/images/gallery/${image}.webp`;
}
