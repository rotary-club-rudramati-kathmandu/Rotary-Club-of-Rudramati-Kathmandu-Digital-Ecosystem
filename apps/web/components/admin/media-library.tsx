"use client";

import { useState } from "react";
import type { MediaAssetRecord } from "@rotary/shared";
import { MEDIA_EXPIRATION_NOTE } from "@/lib/media";

type AssetWithUrl = MediaAssetRecord & { mediaUrl: string };

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-NP", {
    dateStyle: "medium",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaLibraryGrid({ assets }: { assets: AssetWithUrl[] }) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? assets.filter((asset) => {
        const hay = `${asset.title} ${asset.path} ${asset.alt_text} ${asset.mime_type}`.toLowerCase();
        return hay.includes(normalized);
      })
    : assets;

  async function copy(routeUrl: string, id: string) {
    if (!routeUrl) return;
    const absoluteUrl = new URL(routeUrl, window.location.origin).toString();
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(id);
      window.setTimeout(() => setCopied((value) => (value === id ? null : value)), 1500);
    } catch {
      setCopied(null);
      window.prompt("Copy secure media URL:", absoluteUrl);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label className="block w-full max-w-md text-[13px] font-semibold text-navy">
          Search media
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, file name or type"
            className="mt-1.5 min-h-11 w-full rounded-[4px] border border-line-strong bg-white px-3 text-[14px] font-normal text-navy focus:border-royal focus:outline-none focus-visible:ring-2 focus-visible:ring-royal/20"
          />
        </label>
        <p className="text-[13px] text-muted" aria-live="polite">
          Showing {filtered.length} of {assets.length}
        </p>
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-muted">{MEDIA_EXPIRATION_NOTE}</p>

      {filtered.length === 0 ? (
        <p className="mt-4 rounded-card border border-line bg-white p-5 text-[14px] text-body">
          {assets.length === 0 ? "No images have been uploaded yet." : "No images match this search."}
        </p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((asset) => (
            <li key={asset.id} className="rounded-card border border-line bg-white p-4">
              <div className="overflow-hidden rounded-[6px] border border-line bg-paper">
                {asset.mediaUrl ? (
                  <img
                    src={asset.mediaUrl}
                    alt={asset.alt_text || asset.title}
                    loading="lazy"
                    className="h-40 w-full object-cover"
                  />
                ) : (
                  <p className="flex h-40 items-center justify-center px-3 text-center text-[12px] text-muted">
                    Preview unavailable for this object path.
                  </p>
                )}
              </div>
              <p className="mt-3 text-[14px] font-semibold text-navy">{asset.title}</p>
              {asset.alt_text ? (
                <p className="mt-1 text-[12px] text-body">Alt: {asset.alt_text}</p>
              ) : (
                <p className="mt-1 text-[12px] text-muted">No alt text recorded.</p>
              )}
              <p className="mt-2 text-[12px] text-muted">
                {asset.mime_type.replace("image/", "").toUpperCase()} · {formatBytes(asset.size_bytes)} · {formatDate(asset.created_at)}
              </p>
              <p className="mt-2 break-all text-[11px] leading-relaxed text-muted">{asset.path}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!asset.mediaUrl}
                  onClick={() => void copy(asset.mediaUrl, asset.id)}
                  className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-navy hover:border-navy disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copied === asset.id ? "Copied secure URL" : "Copy secure URL"}
                </button>
                {asset.mediaUrl ? (
                  <a
                    href={asset.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-9 items-center rounded-[4px] border border-line-strong px-3 text-[12px] font-semibold text-royal hover:border-royal"
                  >
                    Open image
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
