"use client";

// 進化ループフック(F-06 / N-03)。評価は瞬時(厳密解)、描画は時間再生。
// 観戦モード: 各世代の飛行を再生してから次世代へ / 早送りモード: 毎フレーム複数世代。
//
// 制約: シード変更時は呼び出し側が key で remount すること(フリート共通)。

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GAParams, GAState } from "@/core/types";
import { DEFAULT_PARAMS, initGA, nextGeneration } from "@/core/ga";
import { isSoft, sampleAt } from "@/core/physics";

export type Mode = "watch" | "fast";

export const PLAYBACK_SPEED = 4; // 観戦モード: 実 1 秒 = シミュ 4 秒
export const TRAIL_STEP = 0.1; // 軌跡サンプリング間隔(秒)
const GENS_PER_FRAME = 3; // 早送りモード

export interface Trail {
  points: Array<[number, number]>;
  landed: boolean;
  soft: boolean;
  maxT: number;
}

export interface Evolution {
  state: GAState;
  trails: Trail[];
  bestIdx: number;
  maxT: number;
  mode: Mode;
  playing: boolean;
  playT: number;
  play: () => void;
  pause: () => void;
  stepGen: () => void;
  reset: () => void;
  setMode: (m: Mode) => void;
}

export function useEvolution(
  seed: number,
  mutationRate: number,
): Evolution {
  const params: GAParams = useMemo(
    () => ({ ...DEFAULT_PARAMS, mutationRate }),
    [mutationRate],
  );
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const [state, setState] = useState<GAState>(() => initGA(seed, DEFAULT_PARAMS));
  const [mode, setMode] = useState<Mode>("watch");
  const [playing, setPlaying] = useState(false);
  const [playT, setPlayT] = useState(0);

  const modeRef = useRef(mode);
  modeRef.current = mode;

  // 現世代の軌跡を前計算(世代が変わったときだけ)
  const { trails, bestIdx, maxT } = useMemo(() => {
    let bi = 0;
    for (let i = 1; i < state.population.length; i++) {
      if (state.population[i].cost < state.population[bi].cost) bi = i;
    }
    let mt = 0;
    const ts: Trail[] = state.population.map((e) => {
      const pts: Array<[number, number]> = [];
      for (let t = 0; t <= e.flight.t + TRAIL_STEP; t += TRAIL_STEP) {
        const p = sampleAt(e.flight, e.genome, Math.min(t, e.flight.t));
        pts.push([p.x, p.y]);
      }
      mt = Math.max(mt, e.flight.t);
      return {
        points: pts,
        landed: e.flight.landed,
        soft: isSoft(e.flight),
        maxT: e.flight.t,
      };
    });
    return { trails: ts, bestIdx: bi, maxT: mt };
  }, [state.population]);

  const advanceGen = useCallback(() => {
    setState((cur) => nextGeneration(cur, paramsRef.current));
    setPlayT(0);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (modeRef.current === "fast") {
        setState((cur) => {
          let s = cur;
          for (let i = 0; i < GENS_PER_FRAME; i++) {
            s = nextGeneration(s, paramsRef.current);
          }
          return s;
        });
      } else {
        setPlayT((t) => {
          const next = t + dt * PLAYBACK_SPEED;
          if (next >= maxT + 0.5) {
            // 世代の再生が終わったら次世代へ
            advanceGen();
            return 0;
          }
          return next;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, maxT, advanceGen]);

  const play = useCallback(() => setPlaying(true), []);
  const pause = useCallback(() => setPlaying(false), []);
  const stepGen = useCallback(() => {
    setPlaying(false);
    advanceGen();
    setPlayT(Number.MAX_SAFE_INTEGER); // 全軌跡を表示
  }, [advanceGen]);
  const reset = useCallback(() => {
    setPlaying(false);
    setState(initGA(seed, paramsRef.current));
    setPlayT(0);
  }, [seed]);

  return {
    state,
    trails,
    bestIdx,
    maxT,
    mode,
    playing,
    playT,
    play,
    pause,
    stepGen,
    reset,
    setMode,
  };
}
