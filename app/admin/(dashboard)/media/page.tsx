import type { Metadata } from "next";
import { requireAdmin } from "@/lib/cms/auth";
import { isMediaStorageConfigured, listMedia } from "@/lib/cms/media";
import { Notice, PageHeader } from "../../_components/ui";
import { MediaLibrary } from "./media-library";

export const metadata: Metadata = { title: "Media · Content admin" };

export default async function MediaPage() {
  await requireAdmin();
  const files = await listMedia();
  const storageReady = isMediaStorageConfigured();

  return (
    <>
      <PageHeader
        title="Media"
        description="Images and PDFs uploaded for the website. Uploaded images appear in every image picker; copy a PDF's link into any link field."
      />
      {!storageReady && (
        <Notice tone="warning" className="mb-5">
          File storage is not configured (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID,
          R2_SECRET_ACCESS_KEY, R2_BUCKET and R2_PUBLIC_URL), so uploads are
          unavailable.
        </Notice>
      )}
      <MediaLibrary files={files} canUpload={storageReady} />
    </>
  );
}
