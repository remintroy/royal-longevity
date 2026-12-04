"use server";

import { revalidatePath } from "next/cache";
import { failure, type ActionResult } from "@/lib/cms/action-result";
import { requireAdmin } from "@/lib/cms/auth";
import {
  CATEGORIES_COLLECTION,
  SERVICES_COLLECTION,
} from "@/lib/cms/catalogue";
import {
  deleteMedia,
  findMedia,
  MediaError,
  uploadMedia,
  type MediaFile,
} from "@/lib/cms/media";
import { imageContentTypes, mediaContentTypes } from "@/lib/cms/media-options";
import { SECTIONS_COLLECTION } from "@/lib/cms/section-content";
import { getDb } from "@/lib/mongodb";

export type UploadResult =
  | { ok: true; message: string; file: MediaFile }
  | { ok: false; message: string };

const MEDIA_PATH = "/admin/media";

/**
 * Uploads the form's "file" to R2. With accept=image only images are allowed,
 * which is what image fields use; the media library also allows PDFs.
 */
export async function uploadFile(formData: FormData): Promise<UploadResult> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, message: "Choose a file." };
  const allowedTypes =
    formData.get("accept") === "image" ? imageContentTypes : mediaContentTypes;

  try {
    const uploaded = await uploadMedia(file, allowedTypes);
    revalidatePath(MEDIA_PATH);
    return { ok: true, message: "Uploaded.", file: uploaded };
  } catch (error) {
    if (error instanceof MediaError)
      return { ok: false, message: error.message };
    console.error("Media upload failed", error);
    return { ok: false, message: "The upload failed. Please try again." };
  }
}

/** Names the saved content that still uses a file, so it is not deleted from under the site. */
async function findUsage(url: string) {
  const db = await getDb();
  if (!db) return [];
  const sources = [
    { collection: SECTIONS_COLLECTION, label: "Landing page section" },
    { collection: CATEGORIES_COLLECTION, label: "Category" },
    { collection: SERVICES_COLLECTION, label: "Service" },
  ];
  const usage: string[] = [];
  for (const source of sources) {
    const rows = await db
      .collection<{ _id: string }>(source.collection)
      .find()
      .toArray();
    for (const row of rows) {
      if (JSON.stringify(row).includes(url)) {
        usage.push(`${source.label} “${row._id}”`);
      }
    }
  }
  return usage;
}

export async function deleteFile(key: string): Promise<ActionResult> {
  await requireAdmin();
  const file = await findMedia(key);
  if (!file) return failure("This file no longer exists.");

  const usage = await findUsage(file.url);
  if (usage.length > 0) {
    return failure(
      `Still in use by ${usage.join(", ")}. Choose another file there first.`,
    );
  }

  try {
    await deleteMedia(key);
  } catch (error) {
    if (error instanceof MediaError) return failure(error.message);
    console.error("Media delete failed", error);
    return failure("The file could not be deleted. Please try again.");
  }
  revalidatePath(MEDIA_PATH);
  return { ok: true, message: "Deleted." };
}
