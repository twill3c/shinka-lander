// 厳密積分物理(F-02 / F-03)。セグメント内は加速度一定なので閉形式で更新し、
// 着地はセグメント内の二次(退化時は一次)方程式の厳密解で求める。数値積分は使わない。

import type { FlightPoint, FlightResult, Genome } from "./types";

export const SEG = 40;
export const DT = 0.25;
export const GRAV = 10;
export const MAIN_ACCEL = 20;
export const SIDE_ACCEL = 8;
export const START: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number } = {
  x: -80,
  y: 100,
  vx: 12,
  vy: 0,
};
export const SAFE_SPEED = 5;
export const PAD_HALF = 10;

export function zeroGenome(): Genome {
  return { main: new Array(SEG).fill(0), side: new Array(SEG).fill(0) };
}

/**
 * セグメント内の着地時刻: y + vy·t + ½ay·t² = 0 の最小の正根(t ≤ dt)。
 * なければ null
 */
function touchdownTime(
  y: number,
  vy: number,
  ay: number,
  dt: number,
): number | null {
  const candidates: number[] = [];
  if (Math.abs(ay) < 1e-15) {
    if (Math.abs(vy) > 1e-15) candidates.push(-y / vy);
  } else {
    const disc = vy * vy - 2 * ay * y; // (vy)² − 4·(ay/2)·y
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      candidates.push((-vy - sq) / ay, (-vy + sq) / ay);
    }
  }
  let best: number | null = null;
  for (const t of candidates) {
    if (t > 1e-15 && t <= dt + 1e-12 && (best === null || t < best)) best = t;
  }
  return best;
}

/** 飛行の厳密シミュレーション(純関数・決定論) */
export function simulate(genome: Genome): FlightResult {
  let { x, y, vx, vy } = START;
  let fuel = 0;
  const points: FlightPoint[] = [{ t: 0, x, y, vx, vy }];

  for (let i = 0; i < SEG; i++) {
    const ax = genome.side[i] * SIDE_ACCEL;
    const ay = genome.main[i] * MAIN_ACCEL - GRAV;
    const tStar = touchdownTime(y, vy, ay, DT);
    if (tStar !== null) {
      const lx = x + vx * tStar + 0.5 * ax * tStar * tStar;
      const lvx = vx + ax * tStar;
      const lvy = vy + ay * tStar;
      const t = i * DT + tStar;
      fuel += genome.main[i] * tStar;
      points.push({ t, x: lx, y: 0, vx: lvx, vy: lvy });
      return { landed: true, t, x: lx, y: 0, vx: lvx, vy: lvy, fuel, points };
    }
    const nx = x + vx * DT + 0.5 * ax * DT * DT;
    const ny = y + vy * DT + 0.5 * ay * DT * DT;
    vx += ax * DT;
    vy += ay * DT;
    x = nx;
    y = ny;
    fuel += genome.main[i] * DT;
    points.push({ t: (i + 1) * DT, x, y, vx, vy });
  }
  return { landed: false, t: SEG * DT, x, y, vx, vy, fuel, points };
}

/** コスト(F-03・小さいほど良い) */
export function cost(f: FlightResult): number {
  if (!f.landed) return 1000 + Math.max(0, f.y);
  const speed = Math.hypot(f.vx, f.vy);
  return (
    2 * Math.max(0, speed - SAFE_SPEED) ** 2 + Math.abs(f.x) + 0.5 * f.fuel
  );
}

/** 軟着陸判定(境界を含む) */
export function isSoft(f: FlightResult): boolean {
  return (
    f.landed &&
    Math.hypot(f.vx, f.vy) <= SAFE_SPEED + 1e-12 &&
    Math.abs(f.x) <= PAD_HALF + 1e-12
  );
}

/**
 * 軌跡サンプリング(T-050)。時刻 t の位置を厳密軌道上で返す。
 * 着地後(または打ち切り後)は終端状態に張り付く
 */
export function sampleAt(
  f: FlightResult,
  genome: Genome,
  t: number,
): { x: number; y: number } {
  if (t >= f.t) return { x: f.x, y: f.y };
  if (t <= 0) return { x: START.x, y: START.y };
  const i = Math.min(Math.floor(t / DT), SEG - 1);
  const base = f.points[i];
  const tau = t - base.t;
  const ax = genome.side[i] * SIDE_ACCEL;
  const ay = genome.main[i] * MAIN_ACCEL - GRAV;
  return {
    x: base.x + base.vx * tau + 0.5 * ax * tau * tau,
    y: base.y + base.vy * tau + 0.5 * ay * tau * tau,
  };
}
