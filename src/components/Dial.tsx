"use client";

import { jitter } from "@/lib/geo";

export interface DialPoint {
  label: string;
  d: number | null;
  b: number;
  lim: number;
  kind?: "posted" | "company" | "project";
}

interface DialProps {
  list: DialPoint[];
  size: number;
}

// The radial distance visualization from the prototype: distance rings around the student,
// scaled by sqrt(distance) so nearby companies aren't crushed into the center dot.
export default function Dial({ list, size }: DialProps) {
  const R = size / 2 - 14;
  const cx = size / 2;
  const cy = size / 2;
  // The rings fit the distance the student chose, so a 5-mile search is not a smudge in the middle.
  const lim = list[0]?.lim || 15;
  const bands = lim <= 5 ? [1, 3, 5] : lim <= 10 ? [2, 5, 10] : lim <= 15 ? [5, 10, 15] : lim <= 30 ? [5, 15, 30] : [5, 15, 30, 60];
  const edge = bands[bands.length - 1];
  const rr = (d: number) => R * Math.sqrt(Math.min(d, edge) / edge);

  const points = list
    .filter((c) => c.d !== null && c.d !== undefined)
    .map((c, i) => {
      // Jitter is seeded from the label so the same company/listing lands in the same spot
      // across re-renders, but two different listings can share a title (e.g. two separate
      // "Lab Intern" postings), so the React key below needs the index to stay unique.
      const j = jitter(c.label, 8);
      const r = rr(c.d!);
      const th = ((c.b - 90) * Math.PI) / 180;
      const x = cx + r * Math.cos(th) + j[0];
      const y = cy + r * Math.sin(th) + j[1];
      const lim = c.lim || 15;
      const col = c.d! > lim ? "var(--ink-3)" : c.kind === "posted" ? "var(--orange)" : c.kind === "project" ? "var(--lime)" : "var(--sky)";
      return { key: `${c.label}-${i}`, label: c.label, x, y, col, top: c.kind === "posted", d: c.d! };
    });

  return (
    <svg overflow="visible"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Companies plotted by distance and direction from your location"
    >
      {bands.map((b) => (
        <circle
          key={b}
          cx={cx}
          cy={cy}
          r={rr(b).toFixed(1)}
          fill="none"
          stroke="var(--line)"
          strokeWidth={1}
        />
      ))}
      {bands.map((b) => (
        <text
          key={"t" + b}
          x={cx + 2}
          y={cy - rr(b) + 11}
          fontSize={11}
          fill="var(--ink-3)"
        >
          {b} mi
        </text>
      ))}
      <line x1={cx} y1={14} x2={cx} y2={size - 14} stroke="var(--line-2)" />
      <line x1={14} y1={cy} x2={size - 14} y2={cy} stroke="var(--line-2)" />
      {points.map((p) => (
        <circle
          key={p.key}
          cx={p.x.toFixed(1)}
          cy={p.y.toFixed(1)}
          r={p.top ? 4.6 : 3}
          fill={p.col}
          opacity={p.top ? 1 : 0.76}
        >
          <title>{`${p.label}, ${p.d < 10 ? Math.max(0.1, p.d).toFixed(1) : Math.round(p.d)} mi`}</title>
        </circle>
      ))}
      <circle cx={cx} cy={cy} r={4.5} fill="var(--ink)" />
      <circle cx={cx} cy={cy} r={9} fill="none" stroke="var(--ink)" strokeWidth={1} opacity={0.3} />
    </svg>
  );
}
