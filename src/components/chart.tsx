/** Minimal responsive SVG area/line chart (server-safe, no chart library). */
export function AreaChart({
  data,
  height = 150,
  color = "#fc2a74",
  format = (v: number) => String(v),
  series,
  width = 320,
}: {
  data: { label: string; value: number; value2?: number }[];
  height?: number;
  color?: string;
  format?: (v: number) => string;
  series?: [string, string];
  /** viewBox width — use a larger value for wide (desktop) containers so text stays small */
  width?: number;
}) {
  const W = width;
  const every = Math.max(1, Math.ceil(data.length / Math.max(4, Math.floor(width / 60))));
  const H = height;
  const pad = { l: 34, r: 10, t: 22, b: 20 };
  const max = Math.max(1, ...data.map((d) => Math.max(d.value, d.value2 ?? 0)));
  const nice = niceMax(max);
  const x = (i: number) => pad.l + (data.length <= 1 ? 0 : (i * (W - pad.l - pad.r)) / (data.length - 1));
  const y = (v: number) => pad.t + (1 - v / nice) * (H - pad.t - pad.b);
  const path = (key: "value" | "value2") => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[key] ?? 0).toFixed(1)}`).join(" ");
  const area = `${path("value")} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const last = data[data.length - 1];
  const id = `g${color.replace("#", "")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="趋势图">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(nice * t)} y2={y(nice * t)} stroke="#eee" strokeDasharray="3 3" />
          <text x={pad.l - 4} y={y(nice * t) + 3} textAnchor="end" fontSize="9" fill="#999">
            {format(nice * t)}
          </text>
        </g>
      ))}
      <path d={area} fill={`url(#${id})`} />
      <path d={path("value")} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      {series && <path d={path("value2")} fill="none" stroke="#5b8cff" strokeWidth="2" strokeDasharray="4 3" />}
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.value)} r={i === data.length - 1 ? 4 : 2.5} fill="#fff" stroke={color} strokeWidth="2" />
          {(i % every === 0 || i === data.length - 1) && (
            <text x={x(i)} y={H - 5} textAnchor="middle" fontSize="9" fill="#999">
              {d.label}
            </text>
          )}
        </g>
      ))}
      {last && (
        <g>
          <rect x={Math.min(W - 70, x(data.length - 1) - 34)} y={Math.max(0, y(last.value) - 20)} width="64" height="15" rx="7" fill={color} />
          <text x={Math.min(W - 38, x(data.length - 1) - 2)} y={Math.max(0, y(last.value) - 20) + 11} textAnchor="middle" fontSize="9" fill="#fff">
            {format(last.value)}
          </text>
        </g>
      )}
      {series && (
        <g fontSize="9">
          <rect x={pad.l} y="2" width="8" height="3" fill={color} />
          <text x={pad.l + 11} y="7" fill="#666">
            {series[0]}
          </text>
          <rect x={pad.l + 60} y="2" width="8" height="3" fill="#5b8cff" />
          <text x={pad.l + 71} y="7" fill="#666">
            {series[1]}
          </text>
        </g>
      )}
    </svg>
  );
}

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * p;
}

/** Horizontal bar list */
export function BarList({ rows, color = "bg-brand-400", format = (v: number) => String(v) }: { rows: { label: string; value: number; sub?: string }[]; color?: string; format?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2.5">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between text-[12px]">
            <span className="truncate">{r.label}</span>
            <span className="shrink-0 text-muted">
              {format(r.value)}
              {r.sub && ` · ${r.sub}`}
            </span>
          </div>
          <div className="h-2 rounded-full bg-gray-100">
            <div className={`h-2 rounded-full ${color}`} style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
