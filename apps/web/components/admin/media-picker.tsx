"use client";

import { useEffect, useState } from "react";
import { resolveMediaSrc } from "@/lib/media";

type MediaAsset = {
  id: string;
  title: string;
  alt_text: string;
  mediaUrl: string;
  path: string;
  mime_type: string;
  size_bytes: number;
};

export function MediaPicker({
  value,
  onSelect,
  onClose,
}: {
  value: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}) {
  const [assets, setAssets] = useState<MediaAsset[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/media", { credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Media could not be loaded.");
        return (await res.json()) as { assets: MediaAsset[] };
      })
      .then((data) => {
        if (!cancelled) setAssets(data.assets);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Media could not be loaded.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const normalized = query.trim().toLowerCase();
  const filtered = (assets ?? []).filter((asset) => {
    if (!normalized) return true;
    return `${asset.title} ${asset.path} ${asset.alt_text}`.toLowerCase().includes(normalized);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/45 p-4" role="dialog" aria-modal="true" aria-label="Select image">
      <div className="max-h-[85vh] w-full max-w-4xl overflow-hidden rounded-card border border-line bg-white shadow-card">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <p className="text-[16px] font-bold text-navy">Select an image</p>
            <p className="mt-1 text-[13px] text-body">Choose an existing image from the Media Library. Upload new images from the Media Library page.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close image picker" className="inline-flex min-h-10 items-center rounded-[4px] border border-line-strong px-3 text-[13px] font-semibold text-navy hover:border-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-royal/30">
            Close
          </button>
        </div>
        <div className="border-b border-line px-5 py-4">
          <label className="block max-w-md text-[13px] font-semibold text-navy">
            Search
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or file name"
              className="mt-1.5 min-h-11 w-full rounded-[4px] border border-line-strong bg-white px-3 text-[14px] font-normal text-navy focus:border-royal focus:outline-none"
            />
          </label>
        </div>
        <div className="overflow-auto p-5" style={{ maxHeight: "calc(85vh - 170px)" }}>
          {error ? (
            <div role="alert" className="mt-4 p-4 rounded-[4px] bg-error-bg border border-error/30">
              <p className="text-[14px] text-error">{error}</p>
            </div>
          ) : null}
          {!assets && !error ? <p className="text-[14px] text-body">Loading images…</p> : null}
          {assets && filtered.length === 0 ? <p className="text-[14px] text-body">No images found.</p> : null}
          {assets && filtered.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((asset) => {
                const selected = !!asset.mediaUrl && resolveMediaSrc(value) === asset.mediaUrl;
                return (
                  <li key={asset.id}>
                    <button
                      type="button"
                      disabled={!asset.mediaUrl}
                      aria-label={`Select image: ${asset.title}`}
                      onClick={() => { if (asset.mediaUrl) onSelect(asset.mediaUrl); }}
                      className={`block w-full rounded-card border p-3 text-left transition-colors ${selected ? "border-royal bg-surface" : "border-line bg-white hover:border-line-strong"}`}
                    >
                      {asset.mediaUrl ? (
                        <img src={asset.mediaUrl} alt={asset.alt_text || asset.title} loading="lazy" className="h-32 w-full rounded-[4px] bg-paper object-cover" />
                      ) : (
                        <p className="flex h-32 items-center justify-center rounded-[4px] bg-paper px-2 text-center text-[12px] text-muted">Preview unavailable</p>
                      )}
                      <p className="mt-2 text-[13px] font-semibold text-navy">{asset.title}</p>
                      <p className="mt-1 break-all text-[11px] text-muted">{asset.path}</p>
                      {selected ? <p className="mt-2 text-[11px] font-semibold text-royal">Selected</p> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </div>
    </div>
  );
}
