"use client";

import { useEffect, useState } from "react";

interface Labels {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  launched: string;
}

function parts(target: number) {
  const diff = target - Date.now();
  if (diff <= 0) return null;
  return {
    d: Math.floor(diff / 86_400_000),
    h: Math.floor((diff % 86_400_000) / 3_600_000),
    m: Math.floor((diff % 3_600_000) / 60_000),
    s: Math.floor((diff % 60_000) / 1000),
  };
}

export default function Countdown({
  targetIso,
  labels,
}: {
  targetIso: string;
  labels: Labels;
}) {
  const target = new Date(targetIso).getTime();
  // Erst nach Mount rechnen (verhindert Hydration-Differenzen)
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (now === null) {
    return <div className="h-16" aria-hidden />;
  }
  const p = parts(target);
  if (!p) {
    return <div className="text-2xl font-bold text-sky-400">{labels.launched} 🎉</div>;
  }
  const cells: [number, string][] = [
    [p.d, labels.days],
    [p.h, labels.hours],
    [p.m, labels.minutes],
    [p.s, labels.seconds],
  ];
  return (
    <div className="flex gap-3">
      {cells.map(([value, label]) => (
        <div
          key={label}
          className="flex w-16 flex-col items-center rounded-lg border border-slate-700 bg-slate-900 px-2 py-2"
        >
          <span className="font-mono text-2xl font-bold tabular-nums text-white">
            {String(value).padStart(2, "0")}
          </span>
          <span className="text-[10px] uppercase tracking-wide text-slate-400">{label}</span>
        </div>
      ))}
    </div>
  );
}
