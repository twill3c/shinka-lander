"use client";

// コスト曲線(F-08)。世代最良と中央値の 2 系列(対数軸・直ラベル)。

import { costCurvePoints } from "@/core/viz";

const W = 320;
const H = 110;

export function CostCurve({
  best,
  median,
}: {
  best: number[];
  median: number[];
}) {
  // 2 系列を共通対数スケールで描く
  const all = [...best, ...median].filter((v) => v > 0);
  const logs = all.map((v) => Math.log10(v));
  const min = logs.length > 0 ? Math.min(...logs) : 0;
  const max = logs.length > 0 ? Math.max(...logs) : 1;
  const span = max - min || 1;

  const pointsOf = (xs: number[]): string => {
    if (xs.length === 0) return "";
    const dx = xs.length > 1 ? W / (xs.length - 1) : 0;
    return xs
      .map((v, i) => {
        const t = (Math.log10(Math.max(v, 1e-300)) - min) / span;
        return `${i * dx},${(1 - t) * H}`;
      })
      .join(" ");
  };

  const series = [
    { name: "最良", vals: best, color: "#e5c07b" },
    { name: "中央値", vals: median, color: "#8a90a6" },
  ]
    .map((s) => {
      const pts = pointsOf(s.vals);
      const lastY =
        pts === "" ? H / 2 : Number(pts.split(" ").pop()!.split(",")[1]);
      return { ...s, pts, lastY: Math.min(Math.max(lastY, 8), H - 2) };
    })
    .filter((s) => s.pts !== "");
  const sorted = [...series].sort((a, b) => a.lastY - b.lastY);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].lastY - sorted[i - 1].lastY < 12) {
      sorted[i].lastY = sorted[i - 1].lastY + 12;
    }
  }

  return (
    <figure className="curve">
      <figcaption>コスト(小さいほど良い・対数軸)</figcaption>
      <svg
        viewBox={`0 0 ${W + 70} ${H + 8}`}
        role="img"
        aria-label="世代最良と中央値のコスト推移(対数軸)。段差で下がるのが進化"
        style={{ width: "100%", height: "auto", display: "block" }}
      >
        <line x1={0} y1={H} x2={W} y2={H} stroke="#2a3248" strokeWidth={1} />
        {series.length === 0 ? (
          <text x={W / 2} y={H / 2} textAnchor="middle" fontSize={12} fill="#8a90a6">
            進化開始を待機中
          </text>
        ) : (
          series.map((s) => (
            <g key={s.name}>
              <polyline
                points={s.pts}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
              />
              <text x={W + 6} y={s.lastY} fontSize={11} fill={s.color}>
                {s.name}
              </text>
            </g>
          ))
        )}
      </svg>
    </figure>
  );
}
