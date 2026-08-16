// 遺伝的アルゴリズム(F-04)。すべて純関数・rng は状態で持ち回る。

import type { Evaluated, GAParams, GAState, Genome } from "./types";
import { SEG, cost, isSoft, simulate } from "./physics";
import { randInt, rngInit, rngNext } from "./prng";

export const DEFAULT_PARAMS: GAParams = {
  popSize: 40,
  elite: 2,
  tournament: 3,
  mutationRate: 0.1,
};

const MUT_MAIN = 0.2;
const MUT_SIDE = 0.3;

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** ランダムゲノム(初期集団用) */
export function randomGenome(
  rngState: number,
): { genome: Genome; state: number } {
  let state = rngState;
  const main: number[] = new Array(SEG);
  const side: number[] = new Array(SEG);
  for (let i = 0; i < SEG; i++) {
    const a = rngNext(state);
    state = a.state;
    main[i] = a.value;
    const b = rngNext(state);
    state = b.state;
    side[i] = b.value * 2 - 1;
  }
  return { genome: { main, side }, state };
}

/** 1 点交叉(T-030)。切断点は 1〜SEG−1(両端を含まない)・主/横同位置 */
export function crossover(
  a: Genome,
  b: Genome,
  rngState: number,
): { genome: Genome; state: number } {
  const r = randInt(rngState, 1, SEG - 1);
  const cut = r.value;
  return {
    genome: {
      main: [...a.main.slice(0, cut), ...b.main.slice(cut)],
      side: [...a.side.slice(0, cut), ...b.side.slice(cut)],
    },
    state: r.state,
  };
}

/** 突然変異(T-030)。遺伝子ごと確率 rate で一様摂動しクランプ */
export function mutate(
  g: Genome,
  rate: number,
  rngState: number,
): { genome: Genome; state: number } {
  let state = rngState;
  const main = [...g.main];
  const side = [...g.side];
  for (let i = 0; i < SEG; i++) {
    const r1 = rngNext(state);
    state = r1.state;
    if (r1.value < rate) {
      const d = rngNext(state);
      state = d.state;
      main[i] = clamp(main[i] + (d.value * 2 - 1) * MUT_MAIN, 0, 1);
    }
    const r2 = rngNext(state);
    state = r2.state;
    if (r2.value < rate) {
      const d = rngNext(state);
      state = d.state;
      side[i] = clamp(side[i] + (d.value * 2 - 1) * MUT_SIDE, -1, 1);
    }
  }
  return { genome: { main, side }, state };
}

function evaluate(genome: Genome): Evaluated {
  const flight = simulate(genome);
  return { genome, flight, cost: cost(flight) };
}

function record(state: GAState): GAState {
  const costs = state.population.map((e) => e.cost);
  const sorted = [...costs].sort((a, b) => a - b);
  const best = sorted[0];
  const median = sorted[Math.floor(sorted.length / 2)];
  const soft =
    state.firstSoftGen === null &&
    state.population.some((e) => isSoft(e.flight));
  return {
    ...state,
    bestHistory: [...state.bestHistory, best],
    medianHistory: [...state.medianHistory, median],
    firstSoftGen: soft ? state.gen : state.firstSoftGen,
  };
}

/** 初期集団の生成と評価 */
export function initGA(seed: number, params: GAParams): GAState {
  let state = rngInit(seed);
  const population: Evaluated[] = [];
  for (let i = 0; i < params.popSize; i++) {
    const r = randomGenome(state);
    state = r.state;
    population.push(evaluate(r.genome));
  }
  return record({
    rngState: state,
    population,
    gen: 0,
    bestHistory: [],
    medianHistory: [],
    firstSoftGen: null,
  });
}

/** トーナメント選択(k 個引いて最良) */
function tournament(
  population: Evaluated[],
  k: number,
  rngState: number,
): { pick: Evaluated; state: number } {
  let state = rngState;
  let best: Evaluated | null = null;
  for (let i = 0; i < k; i++) {
    const r = randInt(state, 0, population.length - 1);
    state = r.state;
    const cand = population[r.value];
    if (best === null || cand.cost < best.cost) best = cand;
  }
  return { pick: best!, state };
}

/** 1 世代進める(純関数)。エリート保存 → 選択・交叉・突然変異 → 評価 */
export function nextGeneration(s: GAState, params: GAParams): GAState {
  const byCost = [...s.population].sort((a, b) => a.cost - b.cost);
  const next: Evaluated[] = byCost.slice(0, params.elite);
  let state = s.rngState;
  while (next.length < params.popSize) {
    const pa = tournament(s.population, params.tournament, state);
    state = pa.state;
    const pb = tournament(s.population, params.tournament, state);
    state = pb.state;
    const c = crossover(pa.pick.genome, pb.pick.genome, state);
    state = c.state;
    const m = mutate(c.genome, params.mutationRate, state);
    state = m.state;
    next.push(evaluate(m.genome));
  }
  return record({
    ...s,
    rngState: state,
    population: next,
    gen: s.gen + 1,
  });
}
