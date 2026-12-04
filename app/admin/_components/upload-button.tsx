"use client";

import { useId, useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import type { MediaFile } from "@/lib/cms/media";
import {
  imageContentTypes,
  MAX_UPLOAD_BYTES,
  mediaContentTypes,
} from "@/lib/cms/media-options";
import { uploadFile } from "../(dashboard)/media/actions";
import { buttonClass } from "./ui";

/** Uploads one file to the media library and reports the stored file. */
export function UploadButton({
  accept,
  label,
  onUploaded,
}: {
  /** "image" allows images only; "any" also allows PDFs. */
  accept: "image" | "any";
  label: string;
  onUploaded: (file: MediaFile) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const contentTypes =
    accept === "image" ? imageContentTypes : mediaContentTypes;

  const upload = (file: File) => {
    setError(undefined);
    // Checked here too so a large file is not sent only to be refused.
    if (file.size > MAX_UPLOAD_BYTES) {
      setError("Keep files under 4 MB.");
      return;
    }
    const formData = new FormData();
    formData.set("file", file);
    formData.set("accept", accept);
    startTransition(async () => {
      const result = await uploadFile(formData);
      if (result.ok) onUploaded(result.file);
      else setError(result.message);
    });
  };

  return (
    <div className="grid justify-items-start gap-1.5">
      <input
        ref={input}
        type="file"
        accept={contentTypes.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) upload(file);
        }}
      />
      <button
        type="button"
        disabled={pending}
        onClick={() => input.current?.click()}
        className={buttonClass("secondary")}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        <Upload className="size-4" aria-hidden="true" />
        {pending ? "Uploading…" : label}
      </button>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
