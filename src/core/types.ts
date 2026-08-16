// shinka-lander コア型定義。src/core は純関数のみ(AGENTS.md §4)

/** 遺伝子: セグメントごとの主推力 [0,1] と横推力 [-1,1](各 SEG 本) */
export interface Genome {
  main: number[];
  side: number[];
}

export interface FlightPoint {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** 飛行結果(厳密積分)。points はセグメント境界(+着地点)の状態列 */
export interface FlightResult {
  landed: boolean;
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuel: number;
  points: FlightPoint[];
}

export interface Evaluated {
  genome: Genome;
  flight: FlightResult;
  cost: number;
}

export interface GAParams {
  popSize: number;
  elite: number;
  tournament: number;
  mutationRate: number;
}

export interface GAState {
  rngState: number;
  population: Evaluated[];
  gen: number;
  /** 世代最良コストの履歴(初期世代を含む) */
  bestHistory: number[];
  medianHistory: number[];
  /** 軟着陸が初めて出た世代(未出現は null) */
  firstSoftGen: number | null;
}
