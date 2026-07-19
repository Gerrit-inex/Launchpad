const COLORS: Record<string, string> = {
  Go: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  Success: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  TBC: "bg-amber-500/15 text-amber-400 border-amber-500/40",
  TBD: "bg-slate-500/15 text-slate-400 border-slate-500/40",
  Hold: "bg-orange-500/15 text-orange-400 border-orange-500/40",
  "In Flight": "bg-sky-500/15 text-sky-400 border-sky-500/40",
  Failure: "bg-red-500/15 text-red-400 border-red-500/40",
  "Partial Failure": "bg-orange-500/15 text-orange-400 border-orange-500/40",
};

export default function StatusBadge({
  abbrev,
  name,
}: {
  abbrev: string | null;
  name: string | null;
}) {
  if (!abbrev && !name) return null;
  const cls = COLORS[abbrev ?? ""] ?? COLORS.TBD;
  return (
    <span
      title={name ?? undefined}
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {abbrev ?? name}
    </span>
  );
}
