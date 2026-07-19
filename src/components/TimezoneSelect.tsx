"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function setTzCookie(tz: string) {
  document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
}

export default function TimezoneSelect({
  current,
  label,
}: {
  current: string;
  label: string;
}) {
  const router = useRouter();
  const [zones, setZones] = useState<string[]>([]);

  useEffect(() => {
    const supported = Intl.supportedValuesOf("timeZone");
    // "UTC" ist nicht Teil von supportedValuesOf, wird aber als Fallback genutzt
    setZones(supported.includes("UTC") ? supported : ["UTC", ...supported]);
    // Erster Besuch: Browser-Zeitzone automatisch übernehmen
    if (!document.cookie.split("; ").some((c) => c.startsWith("tz="))) {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (browserTz && browserTz !== current) {
        setTzCookie(browserTz);
        router.refresh();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-slate-400" title={label}>
        🌐
      </span>
      <select
        aria-label={label}
        value={current}
        onChange={(e) => {
          setTzCookie(e.target.value);
          router.refresh();
        }}
        className="max-w-44 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-slate-200 hover:border-slate-500"
      >
        {(zones.length > 0
          ? zones.includes(current)
            ? zones
            : [current, ...zones]
          : [current]
        ).map((z) => (
          <option key={z} value={z}>
            {z.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
}
