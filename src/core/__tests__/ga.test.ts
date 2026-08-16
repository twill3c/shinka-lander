import { describe, expect, it } from "vitest";
import {
  DEFAULT_PARAMS,
  crossover,
  initGA,
  mutate,
  nextGeneration,
} from "@/core/ga";
import { SEG } from "@/core/physics";
import { rngInit } from "@/core/prng";

// T-030 / T-031(F-04 / G-03)

describe("GA 演算子", () => {
  // T-030: 交叉と突然変異
  it("1 点交叉は左右が両親由来・突然変異後も遺伝子域内・非破壊", () => {
    const a = {
      main: new Array(SEG).fill(0),
      side: new Array(SEG).fill(-1),
    };
    const b = {
      main: new Array(SEG).fill(1),
      side: new Array(SEG).fill(1),
    };
    const r = crossover(a, b, rngInit(3));
    const child = r.genome;
    // 切断点より左は親 A(0/-1)、右は親 B(1/1)
    let cut = -1;
    for (let i = 0; i < SEG; i++) {
      if (child.main[i] === 1) {
        cut = i;
        break;
      }
    }
    expect(cut).toBeGreaterThan(0); // 両端を含まない切断
    for (let i = 0; i < SEG; i++) {
      expect(child.main[i]).toBe(i < cut ? 0 : 1);
      expect(child.side[i]).toBe(i < cut ? -1 : 1);
    }
    // 非破壊
    expect(a.main.every((v) => v === 0)).toBe(true);
    expect(b.main.every((v) => v === 1)).toBe(true);

    // 突然変異: 域内クランプ・非破壊・決定論
    const m1 = mutate(child, 0.5, rngInit(5));
    const m2 = mutate(child, 0.5, rngInit(5));
    expect(m1.genome).toEqual(m2.genome);
    for (let i = 0; i < SEG; i++) {
      expect(m1.genome.main[i]).toBeGreaterThanOrEqual(0);
      expect(m1.genome.main[i]).toBeLessThanOrEqual(1);
      expect(m1.genome.side[i]).toBeGreaterThanOrEqual(-1);
      expect(m1.genome.side[i]).toBeLessThanOrEqual(1);
    }
    expect(m1.genome).not.toEqual(child); // rate 0.5 なら必ずどこか変わる(確率的にほぼ確実)
  });

  // T-031 / G-03: エリート保存
  it("次世代の最良コストは前世代を上回らない(エリート保存)", () => {
    let s = initGA(1, DEFAULT_PARAMS);
    for (let g = 0; g < 10; g++) {
      const prevBest = Math.min(...s.population.map((e) => e.cost));
      s = nextGeneration(s, DEFAULT_PARAMS);
      const nextBest = Math.min(...s.population.map((e) => e.cost));
      expect(nextBest).toBeLessThanOrEqual(prevBest + 1e-9);
      // 前世代最良のコスト値が次世代にも存在する(エリートが残っている)
      expect(
        s.population.some((e) => Math.abs(e.cost - Math.min(prevBest, nextBest)) < 1e-12),
      ).toBe(true);
    }
  });
});
