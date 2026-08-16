import { describe, expect, it } from "vitest";
import {
  DT,
  GRAV,
  MAIN_ACCEL,
  PAD_HALF,
  SAFE_SPEED,
  SEG,
  SIDE_ACCEL,
  START,
  cost,
  isSoft,
  sampleAt,
  simulate,
  zeroGenome,
} from "@/core/physics";
import { randomGenome } from "@/core/ga";
import { rngInit } from "@/core/prng";

// T-010〜T-013 / T-020 / T-050(F-02 / F-03 / G-01 / G-02 / N-05)

describe("厳密積分物理", () => {
  // T-010 / G-01: 無推力の放物線閉形式との一致
  it("無推力ゲノムの着地が大域の閉形式と相対誤差 < 1e-9 で一致する", () => {
    const f = simulate(zeroGenome());
    expect(f.landed).toBe(true);
    // 独立再計算: y0 + vy0·t − ½g·t² = 0 → t = (vy0 + √(vy0² + 2g·y0)) / g
    const tStar =
      (START.vy + Math.sqrt(START.vy ** 2 + 2 * GRAV * START.y)) / GRAV;
    const xStar = START.x + START.vx * tStar;
    const vyStar = START.vy - GRAV * tStar;
    const rel = (a: number, b: number): number =>
      Math.abs(a - b) / Math.max(1e-12, Math.abs(a) + Math.abs(b));
    expect(rel(f.t, tStar)).toBeLessThan(1e-9);
    expect(rel(f.x, xStar)).toBeLessThan(1e-9);
    expect(rel(f.vy, vyStar)).toBeLessThan(1e-9);
    expect(f.fuel).toBe(0);
  });

  // T-011: 1 セグメントの手計算
  it("主推力 1・横推力 0.5 の最初の 0.25s が手計算と一致する", () => {
    const g = zeroGenome();
    g.main[0] = 1;
    g.side[0] = 0.5;
    const f = simulate(g);
    // 独立再計算: ax = 0.5·SIDE_ACCEL = 4, ay = MAIN_ACCEL − GRAV = 10
    // v' = v + a·dt、p' = p + v·dt + ½a·dt²
    const p1 = f.points[1];
    expect(p1.vx).toBeCloseTo(START.vx + 4 * DT, 12);
    expect(p1.vy).toBeCloseTo(START.vy + 10 * DT, 12);
    expect(p1.x).toBeCloseTo(START.x + START.vx * DT + 0.5 * 4 * DT * DT, 12);
    expect(p1.y).toBeCloseTo(START.y + 0.5 * 10 * DT * DT, 12);
  });

  // T-012 / G-02: ランダムゲノムの着地の厳密性
  it("ランダム 20 ゲノム: 着地したものは高度 |y| < 1e-9・時刻はセグメント内", () => {
    let state = rngInit(7);
    let landedCount = 0;
    for (let i = 0; i < 20; i++) {
      const r = randomGenome(state);
      state = r.state;
      const f = simulate(r.genome);
      if (f.landed) {
        landedCount++;
        expect(Math.abs(f.y)).toBeLessThan(1e-9);
        expect(f.t).toBeGreaterThan(0);
        expect(f.t).toBeLessThanOrEqual(SEG * DT + 1e-12);
      } else {
        expect(f.t).toBeCloseTo(SEG * DT, 12);
      }
      expect(Number.isFinite(f.x)).toBe(true);
      expect(Number.isFinite(f.vy)).toBe(true);
    }
    expect(landedCount).toBeGreaterThan(0);
  });

  // T-013 / N-05: 未着地の打ち切り
  it("上昇し続けるゲノムは 10 秒で打ち切られ landed=false", () => {
    const g = zeroGenome();
    g.main.fill(1); // 常時全開 → ay = +10 で上昇
    const f = simulate(g);
    expect(f.landed).toBe(false);
    expect(f.t).toBeCloseTo(SEG * DT, 12);
    expect(f.y).toBeGreaterThan(START.y);
  });

  // T-020: コストの手計算と軟着陸判定
  it("コストが手計算と一致し、軟着陸判定が境界を含めて正しい", () => {
    // 軟着陸例: 速さ 4(≤5)・x=3・燃料 2 → コスト = 0 + 3 + 0.5·2 = 4
    const soft = {
      landed: true,
      t: 5,
      x: 3,
      y: 0,
      vx: 0,
      vy: -4,
      fuel: 2,
      points: [],
    };
    expect(cost(soft)).toBeCloseTo(4, 12);
    expect(isSoft(soft)).toBe(true);
    // 墜落例: 速さ 9 → 2·(9−5)² = 32、x=−6、燃料 1 → 32 + 6 + 0.5 = 38.5
    const crash = { ...soft, vy: -9, x: -6, fuel: 1 };
    expect(cost(crash)).toBeCloseTo(38.5, 12);
    expect(isSoft(crash)).toBe(false);
    // 境界: 速さ = SAFE_SPEED・|x| = PAD_HALF は軟着陸
    const edge = { ...soft, vy: -SAFE_SPEED, x: PAD_HALF, fuel: 0 };
    expect(isSoft(edge)).toBe(true);
    // 未着地: 1000 + 終端高度
    const air = { ...soft, landed: false, y: 42 };
    expect(cost(air)).toBeGreaterThanOrEqual(1042);
  });

  // T-050 / N-03: 軌跡サンプリング
  it("sampleAt は厳密軌道上の点を返し、着地後は着地点に張り付く", () => {
    const g = zeroGenome();
    const f = simulate(g);
    // 中間時刻: 閉形式と一致
    const t = f.t / 2;
    const p = sampleAt(f, g, t);
    expect(p.x).toBeCloseTo(START.x + START.vx * t, 9);
    expect(p.y).toBeCloseTo(START.y - 0.5 * GRAV * t * t, 9);
    // 着地後
    const after = sampleAt(f, g, f.t + 3);
    expect(after.x).toBeCloseTo(f.x, 12);
    expect(after.y).toBeCloseTo(0, 12);
  });

  it("定数が仕様どおり(前提の固定)", () => {
    expect(SEG).toBe(40);
    expect(DT).toBe(0.25);
    expect(GRAV).toBe(10);
    expect(MAIN_ACCEL).toBe(20);
    expect(SIDE_ACCEL).toBe(8);
  });
});
