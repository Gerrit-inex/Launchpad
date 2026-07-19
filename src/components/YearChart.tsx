// Server-gerendertes SVG-Balkendiagramm: Starts pro Jahr,
// gestapelt nach Erfolg (grün), Fehlschlag (rot), geplant/sonstig (grau).
export interface YearBucket {
  year: number;
  success: number;
  failure: number;
  other: number;
}

export default function YearChart({
  data,
  labels,
}: {
  data: YearBucket[];
  labels: { success: string; failure: string; other: string };
}) {
  if (data.length === 0) return null;
  const H = 150;
  const BAR = 18;
  const GAP = 4;
  const width = data.length * (BAR + GAP) + 30;
  const max = Math.max(...data.map((d) => d.success + d.failure + d.other), 1);
  const yearStep = Math.max(1, Math.ceil(data.length / 14));

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${H + 30}`}
        width={width}
        height={H + 30}
        role="img"
        className="max-w-full"
      >
        {data.map((d, i) => {
          const x = 15 + i * (BAR + GAP);
          const total = d.success + d.failure + d.other;
          const hSuccess = (d.success / max) * H;
          const hFailure = (d.failure / max) * H;
          const hOther = (d.other / max) * H;
          let y = H;
          const rects = [];
          for (const [value, h, color, label] of [
            [d.success, hSuccess, "#34d399", labels.success],
            [d.failure, hFailure, "#f87171", labels.failure],
            [d.other, hOther, "#64748b", labels.other],
          ] as const) {
            if (value > 0) {
              y -= h;
              rects.push(
                <rect key={label} x={x} y={y} width={BAR} height={h} fill={color} rx={1.5}>
                  <title>{`${d.year}: ${value} ${label}`}</title>
                </rect>,
              );
            }
          }
          return (
            <g key={d.year}>
              {rects}
              {total > 0 && (
                <text
                  x={x + BAR / 2}
                  y={H - (total / max) * H - 4}
                  textAnchor="middle"
                  fontSize="8"
                  fill="#94a3b8"
                >
                  {total}
                </text>
              )}
              {i % yearStep === 0 && (
                <text
                  x={x + BAR / 2}
                  y={H + 14}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#64748b"
                >
                  {d.year}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> {labels.success}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-red-400" /> {labels.failure}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-500" /> {labels.other}
        </span>
      </div>
    </div>
  );
}
