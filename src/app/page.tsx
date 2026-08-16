"use client";

import { useState } from "react";
import { CostCurve } from "@/components/CostCurve";
import { SkyCanvas } from "@/components/SkyCanvas";
import { isSoft } from "@/core/physics";
import { FOOTER_LINKS } from "@/lib/links";
import { useEvolution } from "@/lib/useEvolution";

export default function Home() {
  const [seed, setSeed] = useState(1);
  const [mutationRate, setMutationRate] = useState(0.1);

  return (
    <main className="app">
      <header className="header">
        <h1>shinka-lander</h1>
        <p className="subtitle">
          墜落の群れが、世代を重ねて軟着陸を覚える — 推力遺伝子の進化サンドボックス
        </p>
      </header>

      {/* key で remount してシード変更時に進化を作り直す */}
      <Sandbox
        key={seed}
        seed={seed}
        mutationRate={mutationRate}
        onMutationChange={setMutationRate}
        onReseed={() => setSeed((s) => s + 1)}
      />

      <footer className="footer">
        {FOOTER_LINKS.map((l, i) => (
          <span key={l.href}>
            {i > 0 && " ・ "}
            <a href={l.href} target="_blank" rel="noreferrer">
              {l.label}
            </a>
            {l.label === "MIT License" && " © 2026 坂田哲朗"}
          </span>
        ))}
      </footer>
    </main>
  );
}

function Sandbox({
  seed,
  mutationRate,
  onMutationChange,
  onReseed,
}: {
  seed: number;
  mutationRate: number;
  onMutationChange: (v: number) => void;
  onReseed: () => void;
}) {
  const evo = useEvolution(seed, mutationRate);
  const best = evo.state.population[evo.bestIdx];
  const soft = best !== undefined && isSoft(best.flight);
  const speed =
    best !== undefined
      ? Math.hypot(best.flight.vx, best.flight.vy)
      : 0;

  return (
    <div className="layout">
      <section className="board">
        <SkyCanvas
          trails={evo.trails}
          bestIdx={evo.bestIdx}
          playT={evo.playT}
          mode={evo.mode}
        />
        <div className="controls" aria-label="実行制御">
          <div className="control-row">
            {evo.playing ? (
              <button type="button" onClick={evo.pause}>
                ⏸ 一時停止
              </button>
            ) : (
              <button type="button" onClick={evo.play}>
                ▶ 進化開始
              </button>
            )}
            <button type="button" onClick={evo.stepGen}>
              1 世代
            </button>
            <button type="button" onClick={evo.reset}>
              リセット
            </button>
            <button type="button" onClick={onReseed}>
              別の初期集団
            </button>
          </div>
          <div className="control-row" role="group" aria-label="モード">
            <button
              type="button"
              className={evo.mode === "watch" ? "active" : ""}
              onClick={() => evo.setMode("watch")}
            >
              観戦(飛行を再生)
            </button>
            <button
              type="button"
              className={evo.mode === "fast" ? "active" : ""}
              onClick={() => evo.setMode("fast")}
            >
              早送り(結果だけ)
            </button>
          </div>
        </div>
      </section>

      <aside className="panel">
        <label className="param">
          <span className="param-label">
            突然変異率
            <span className="param-value">{mutationRate.toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={0.5}
            step={0.01}
            value={mutationRate}
            onChange={(e) => onMutationChange(Number(e.target.value))}
          />
        </label>

        <CostCurve
          best={evo.state.bestHistory}
          median={evo.state.medianHistory}
        />

        <div className="beststats">
          {evo.state.firstSoftGen !== null && (
            <div className="badge-soft">
              🏁 第 {evo.state.firstSoftGen} 世代で初の軟着陸
            </div>
          )}
          {best !== undefined && (
            <dl className="stats">
              <div>
                <dt>世代</dt>
                <dd>{evo.state.gen}</dd>
              </div>
              <div>
                <dt>最良コスト</dt>
                <dd>{best.cost.toFixed(1)}</dd>
              </div>
              <div>
                <dt>着地速さ</dt>
                <dd>
                  {best.flight.landed ? speed.toFixed(1) : "未着地"}
                  {soft && (
                    <strong style={{ color: "#2ea86b" }}> 軟着陸!</strong>
                  )}
                </dd>
              </div>
              <div>
                <dt>着地 x / 燃料</dt>
                <dd>
                  {best.flight.landed ? best.flight.x.toFixed(1) : "—"} /{" "}
                  {best.flight.fuel.toFixed(1)}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </aside>
    </div>
  );
}
