"use client";

import { useMemo, useState } from "react";

interface Option {
  id: number;
  name: string;
}

interface Labels {
  providers: string;
  rockets: string;
  crewedOnly: string;
  urlLabel: string;
  copy: string;
  copied: string;
  openWebcal: string;
  hint: string;
}

// Baukasten für die Kalender-Abo-URL: Filter anklicken -> fertige webcal-/https-URL
export default function IcsBuilder({
  providers,
  rockets,
  locale,
  labels,
}: {
  providers: Option[];
  rockets: Option[];
  locale: string;
  labels: Labels;
}) {
  const [selProviders, setSelProviders] = useState<number[]>([]);
  const [selRockets, setSelRockets] = useState<number[]>([]);
  const [crewed, setCrewed] = useState(false);
  const [copied, setCopied] = useState(false);

  const url = useMemo(() => {
    const params = new URLSearchParams();
    if (selProviders.length > 0) params.set("providers", selProviders.join(","));
    if (selRockets.length > 0) params.set("rockets", selRockets.join(","));
    if (crewed) params.set("crewed", "1");
    params.set("lang", locale);
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    return `${origin}/api/calendar.ics?${params}`;
  }, [selProviders, selRockets, crewed, locale]);

  const toggle = (list: number[], set: (v: number[]) => void, id: number) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs transition ${
      active
        ? "border-sky-500 bg-sky-600/30 text-sky-200"
        : "border-slate-700 text-slate-300 hover:border-slate-500"
    }`;

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {labels.providers}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => toggle(selProviders, setSelProviders, p.id)}
              className={chip(selProviders.includes(p.id))}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {labels.rockets}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {rockets.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => toggle(selRockets, setSelRockets, r.id)}
              className={chip(selRockets.includes(r.id))}
            >
              {r.name}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-200">
        <input type="checkbox" checked={crewed} onChange={(e) => setCrewed(e.target.checked)} />
        {labels.crewedOnly}
      </label>

      <div>
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
          {labels.urlLabel}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <code className="max-w-full overflow-x-auto rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-sky-300">
            {url}
          </code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="rounded-md bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
          >
            {copied ? labels.copied : labels.copy}
          </button>
          <a
            href={url.replace(/^https?:/, "webcal:")}
            className="rounded-md border border-slate-600 px-3 py-2 text-xs text-slate-200 hover:border-slate-400"
          >
            {labels.openWebcal}
          </a>
        </div>
        <p className="mt-2 text-xs text-slate-500">{labels.hint}</p>
      </div>
    </div>
  );
}
