import "server-only";
import { randomUUID } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { getDb } from "@/lib/mongodb";
import { MAX_UPLOAD_BYTES } from "./media-options";

// Files uploaded in the CMS are stored in a Cloudflare R2 bucket and served
// from its public URL. MongoDB keeps one record per file so the admin can list
// them and validate that a chosen image really was uploaded.

export const MEDIA_COLLECTION = "media_files";

export type MediaKind = "image" | "document";

export type StoredMedia = {
  /** Object key in the bucket, e.g. uploads/2026/12/<uuid>.webp. */
  _id: string;
  url: string;
  /** Original file name, shown in the admin. */
  name: string;
  kind: MediaKind;
  contentType: string;
  size: number;
  createdAt: Date;
};

/** A media record as sent to admin pages and forms. */
export type MediaFile = {
  key: string;
  url: string;
  name: string;
  kind: MediaKind;
  size: number;
  createdAt: string;
};

type FileType = {
  extension: string;
  kind: MediaKind;
  /** Checks the file's leading bytes so a renamed file cannot pass as another type. */
  matches: (bytes: Uint8Array) => boolean;
};

const ascii = (bytes: Uint8Array, start: number, text: string) =>
  [...text].every((char, index) => bytes[start + index] === char.charCodeAt(0));

// Must cover every type in media-options.ts.
const fileTypes: Record<string, FileType> = {
  "image/jpeg": {
    extension: "jpg",
    kind: "image",
    matches: (bytes) =>
      bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    kind: "image",
    matches: (bytes) => bytes[0] === 0x89 && ascii(bytes, 1, "PNG"),
  },
  "image/webp": {
    extension: "webp",
    kind: "image",
    matches: (bytes) => ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP"),
  },
  "image/avif": {
    extension: "avif",
    kind: "image",
    matches: (bytes) =>
      ascii(bytes, 4, "ftyp") &&
      (ascii(bytes, 8, "avif") || ascii(bytes, 8, "avis")),
  },
  "application/pdf": {
    extension: "pdf",
    kind: "document",
    matches: (bytes) => ascii(bytes, 0, "%PDF-"),
  },
};

function getStorage() {
  const {
    R2_ACCOUNT_ID: accountId,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
    R2_BUCKET: bucket,
    R2_PUBLIC_URL: publicUrl,
  } = process.env;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    return null;
  }
  return {
    client: new AwsClient({
      accessKeyId,
      secretAccessKey,
      service: "s3",
      region: "auto",
    }),
    endpoint: `https://${accountId}.r2.cloudflarestorage.com/${bucket}`,
    publicUrl: publicUrl.replace(/\/+$/, ""),
  };
}

export function isMediaStorageConfigured() {
  return getStorage() !== null;
}

export class MediaError extends Error {}

/** Validates a file, stores it in R2 and records it. Throws MediaError with a message for the editor. */
export async function uploadMedia(
  file: File,
  allowedTypes: readonly string[],
): Promise<MediaFile> {
  const storage = getStorage();
  if (!storage) {
    throw new MediaError(
      "File storage is not configured (R2_* settings), so nothing was uploaded.",
    );
  }
  const db = await getDb();
  if (!db) {
    throw new MediaError(
      "The database is not configured (MONGODB_URI), so nothing was uploaded.",
    );
  }

  const fileType = allowedTypes.includes(file.type)
    ? fileTypes[file.type]
    : undefined;
  if (!fileType) {
    throw new MediaError(
      allowedTypes.every((type) => fileTypes[type]?.kind === "image")
        ? "Upload a JPG, PNG, WebP or AVIF image."
        : "Upload a JPG, PNG, WebP or AVIF image, or a PDF.",
    );
  }
  if (file.size === 0) throw new MediaError("The file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new MediaError("Keep files under 4 MB.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!fileType.matches(bytes)) {
    throw new MediaError("The file's contents do not match its type.");
  }

  const now = new Date();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const key = `uploads/${now.getUTCFullYear()}/${month}/${randomUUID()}.${fileType.extension}`;

  const response = await storage.client.fetch(`${storage.endpoint}/${key}`, {
    method: "PUT",
    body: bytes,
    headers: {
      "Content-Type": file.type,
      // R2 rejects a PUT without a length (HTTP 411), so state it explicitly.
      "Content-Length": String(bytes.byteLength),
      // Keys are unique, so a stored file never changes.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
  if (!response.ok) {
    throw new Error(`R2 upload failed with status ${response.status}`);
  }

  const record: StoredMedia = {
    _id: key,
    url: `${storage.publicUrl}/${key}`,
    name: file.name.slice(0, 200) || `file.${fileType.extension}`,
    kind: fileType.kind,
    contentType: file.type,
    size: file.size,
    createdAt: now,
  };
  await db.collection<StoredMedia>(MEDIA_COLLECTION).insertOne(record);
  return toMediaFile(record);
}

export async function deleteMedia(key: string) {
  const storage = getStorage();
  const db = await getDb();
  if (!storage || !db) {
    throw new MediaError("File storage is not configured.");
  }
  const response = await storage.client.fetch(`${storage.endpoint}/${key}`, {
    method: "DELETE",
  });
  // R2 answers 204 for a deleted key and also for a key that is already gone.
  if (!response.ok) {
    throw new Error(`R2 delete failed with status ${response.status}`);
  }
  await db.collection<StoredMedia>(MEDIA_COLLECTION).deleteOne({ _id: key });
}

function toMediaFile(record: StoredMedia): MediaFile {
  return {
    key: record._id,
    url: record.url,
    name: record.name,
    kind: record.kind,
    size: record.size,
    createdAt: record.createdAt.toISOString(),
  };
}

/** Every uploaded file, newest first. */
export async function listMedia(kind?: MediaKind): Promise<MediaFile[]> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .collection<StoredMedia>(MEDIA_COLLECTION)
    .find(kind ? { kind } : {})
    .sort({ createdAt: -1 })
    .toArray();
  return rows.map(toMediaFile);
}

export async function findMedia(key: string) {
  const db = await getDb();
  if (!db) return null;
  const record = await db
    .collection<StoredMedia>(MEDIA_COLLECTION)
    .findOne({ _id: key });
  return record ? toMediaFile(record) : null;
}
