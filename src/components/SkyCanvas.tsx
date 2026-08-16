"use client";

// 空のキャンバス(F-05)。世代全機の軌跡・最良の強調・着地マーカー・地面とパッド。
// Canvas API は effect 内のみ(HC-002 予防適用)。

import { useEffect, useRef } from "react";
import type { Trail } from "@/lib/useEvolution";
import { TRAIL_STEP } from "@/lib/useEvolution";
import { PAD_HALF } from "@/core/physics";

const W = 640;
const H = 440;
// ワールド範囲: x ∈ [-140, 60]、y ∈ [-5, 135]
const WX0 = -140;
const WX1 = 60;
const WY0 = -5;
const WY1 = 135;

function px(x: number): number {
  return ((x - WX0) / (WX1 - WX0)) * W;
}
function py(y: number): number {
  return H - ((y - WY0) / (WY1 - WY0)) * H;
}

export function SkyCanvas({
  trails,
  bestIdx,
  playT,
  mode,
}: {
  trails: Trail[];
  bestIdx: number;
  playT: number;
  mode: "watch" | "fast";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 空と地面
    ctx.fillStyle = "#0d1220";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#1b2438";
    ctx.fillRect(0, py(0), W, H - py(0));
    // パッド
    ctx.fillStyle = "#e5c07b";
    ctx.fillRect(px(-PAD_HALF), py(0) - 3, px(PAD_HALF) - px(-PAD_HALF), 5);
    // 開始点
    ctx.fillStyle = "#8a90a6";
    ctx.beginPath();
    ctx.arc(px(-80), py(100), 3, 0, 2 * Math.PI);
    ctx.fill();

    const upto = (t: Trail): number =>
      mode === "fast"
        ? t.points.length
        : Math.min(t.points.length, Math.floor(playT / TRAIL_STEP) + 1);

    // 全機の軌跡(淡色)
    for (let i = 0; i < trails.length; i++) {
      if (i === bestIdx) continue;
      const t = trails[i];
      const n = upto(t);
      if (n < 2) continue;
      ctx.beginPath();
      ctx.moveTo(px(t.points[0][0]), py(t.points[0][1]));
      for (let j = 1; j < n; j++) {
        ctx.lineTo(px(t.points[j][0]), py(t.points[j][1]));
      }
      ctx.strokeStyle = "#3a4560";
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 最良の軌跡(金)
    const best = trails[bestIdx];
    if (best) {
      const n = upto(best);
      if (n >= 2) {
        ctx.beginPath();
        ctx.moveTo(px(best.points[0][0]), py(best.points[0][1]));
        for (let j = 1; j < n; j++) {
          ctx.lineTo(px(best.points[j][0]), py(best.points[j][1]));
        }
        ctx.strokeStyle = "#e5c07b";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    // 機体(再生中の現在位置)と着地マーカー
    for (let i = 0; i < trails.length; i++) {
      const t = trails[i];
      const n = upto(t);
      const done = n >= t.points.length;
      const last = t.points[Math.max(0, Math.min(n, t.points.length) - 1)];
      const [x, y] = last;
      if (done && t.landed) {
        ctx.fillStyle = t.soft ? "#2ea86b" : "#e66767";
        ctx.beginPath();
        ctx.arc(px(x), py(0), i === bestIdx ? 5 : 3.5, 0, 2 * Math.PI);
        ctx.fill();
      } else {
        ctx.fillStyle = i === bestIdx ? "#e5c07b" : "#8a90a6";
        ctx.beginPath();
        ctx.arc(px(x), py(y), i === bestIdx ? 4.5 : 2.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  }, [trails, bestIdx, playT, mode]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      role="img"
      aria-label="世代全機の飛行軌跡。金色が世代最良、緑の着地点が軟着陸、赤が墜落"
      style={{ width: "100%", height: "auto", display: "block", borderRadius: 6 }}
    />
  );
}
