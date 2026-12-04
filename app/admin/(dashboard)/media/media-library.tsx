"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { Check, Copy, ExternalLink, FileText } from "lucide-react";
import type { MediaFile } from "@/lib/cms/media";
import type { ActionResult } from "@/lib/cms/action-result";
import { ConfirmButton } from "../../_components/confirm-button";
import { buttonClass, Notice, panelClass } from "../../_components/ui";
import { UploadButton } from "../../_components/upload-button";
import { deleteFile } from "./actions";

// Fixed locale and zone so the server and browser render the same text.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Asia/Dubai",
});

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function MediaItem({
  file,
  onResult,
}: {
  file: MediaFile;
  onResult: (result: ActionResult) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const copyLink = async () => {
    await navigator.clipboard.writeText(file.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const remove = () => {
    startTransition(async () => {
      onResult(await deleteFile(file.key));
    });
  };

  return (
    <li className={`${panelClass} grid content-start gap-3 p-3`}>
      <div className="relative grid aspect-4/3 place-items-center overflow-hidden rounded-2xl bg-ivory/60">
        {file.kind === "image" ? (
          <Image
            src={file.url}
            alt=""
            fill
            sizes="(max-width: 640px) 90vw, 280px"
            className="object-cover"
          />
        ) : (
          <FileText
            className="size-10 text-espresso/50"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="grid gap-0.5 px-1">
        <p className="truncate text-sm text-ink" dir="ltr" title={file.name}>
          {file.name}
        </p>
        <p className="text-xs text-espresso/60">
          {file.kind === "image" ? "Image" : "PDF"} · {formatSize(file.size)} ·{" "}
          {dateFormat.format(new Date(file.createdAt))}
        </p>
      </div>
      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          onClick={copyLink}
          className={buttonClass("secondary", "px-4")}
        >
          {copied ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copied ? "Copied" : "Copy link"}
        </button>
        <a
          href={file.url}
          target="_blank"
          rel="noreferrer"
          className={buttonClass("ghost", "size-11 px-0")}
          aria-label={`Open ${file.name}`}
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
        <ConfirmButton
          question="Delete this file?"
          confirmLabel="Delete"
          pending={pending}
          onConfirm={remove}
        >
          Delete
        </ConfirmButton>
      </div>
    </li>
  );
}

export function MediaLibrary({
  files,
  canUpload,
}: {
  files: MediaFile[];
  canUpload: boolean;
}) {
  const [result, setResult] = useState<ActionResult | null>(null);

  return (
    <div className="grid gap-5">
      {canUpload && (
        <UploadButton
          accept="any"
          label="Upload image or PDF"
          onUploaded={(file) =>
            setResult({ ok: true, message: `Uploaded ${file.name}.` })
          }
        />
      )}
      {result && (
        <Notice tone={result.ok ? "success" : "error"}>{result.message}</Notice>
      )}
      {files.length === 0 ? (
        <p className="py-10 text-center text-sm text-espresso/60">
          No files uploaded yet.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {files.map((file) => (
            <MediaItem key={file.key} file={file} onResult={setResult} />
          ))}
        </ul>
      )}
    </div>
  );
}
