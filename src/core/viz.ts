// 可視化用の純関数(F-08)。

/** コスト曲線の SVG points(T-051)。対数軸・フリート共通契約 */
export function costCurvePoints(
  vals: number[],
  width: number,
  height: number,
): string {
  if (vals.length === 0) return "";
  const logs = vals.map((v) => {
    if (v <= 0) throw new Error(`costCurvePoints: 非正値 ${v}`);
    return Math.log10(v);
  });
  const min = Math.min(...logs);
  const max = Math.max(...logs);
  const span = max - min;
  const dx = logs.length > 1 ? width / (logs.length - 1) : 0;
  return logs
    .map((v, i) => {
      const t = span === 0 ? 0.5 : (v - min) / span;
      return `${i * dx},${(1 - t) * height}`;
    })
    .join(" ");
}
