import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS, initGA, nextGeneration } from "@/core/ga";
import type { GAState } from "@/core/types";

// T-100 / T-101 / T-102(G-03 / G-04 / G-05)
// 進化予算(T-101 の 80 世代)は較正実験の証拠つきで確定する

function evolve(seed: number, gens: number): GAState {
  let s = initGA(seed, DEFAULT_PARAMS);
  for (let g = 0; g < gens; g++) s = nextGeneration(s, DEFAULT_PARAMS);
  return s;
}

describe("進化ゲート", () => {
  // T-100 / G-03: 世代最良の単調非増加(定理)
  it("G-03: シード 1〜3 × 60 世代で世代最良コストが単調非増加", () => {
    for (const seed of [1, 2, 3]) {
      const s = evolve(seed, 60);
      expect(s.bestHistory.length).toBe(61); // 初期世代 + 60
      for (let i = 1; i < s.bestHistory.length; i++) {
        expect(s.bestHistory[i]).toBeLessThanOrEqual(
          s.bestHistory[i - 1] + 1e-9,
        );
      }
    }
  });

  // T-101 / G-04: 進化の成功(予算較正済み)
  it("G-04: シード 1・80 世代以内に軟着陸個体が出現する", () => {
    const s = evolve(1, 80);
    expect(s.firstSoftGen).not.toBeNull();
    expect(s.firstSoftGen!).toBeLessThanOrEqual(80);
  });

  // T-102 / G-05: 決定論
  it("G-05: 同一シードの 2 回の進化が深い等値", () => {
    const a = evolve(2, 20);
    const b = evolve(2, 20);
    expect(a.bestHistory).toEqual(b.bestHistory);
    expect(a.population.map((e) => e.cost)).toEqual(
      b.population.map((e) => e.cost),
    );
    expect(a.population[0].genome).toEqual(b.population[0].genome);
  });
});
