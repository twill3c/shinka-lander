import { describe, expect, it } from "vitest";
import { costCurvePoints } from "@/core/viz";

// T-051(F-08): コスト曲線(対数軸・フリート共通契約)

describe("viz", () => {
  it("costCurvePoints は正値のみ受理し対数で単調写像する", () => {
    expect(costCurvePoints([], 100, 50)).toBe("");
    const pts = costCurvePoints([1000, 100, 10], 100, 50)
      .split(" ")
      .map((p) => p.split(",").map(Number));
    expect(pts.map((p) => p[0])).toEqual([0, 50, 100]);
    expect(pts[0][1]).toBeCloseTo(0, 6);
    expect(pts[1][1]).toBeCloseTo(25, 6);
    expect(pts[2][1]).toBeCloseTo(50, 6);
    expect(() => costCurvePoints([1, 0], 100, 50)).toThrow();
  });
});
