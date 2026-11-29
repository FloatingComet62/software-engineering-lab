import { useState } from "react";

export type TypingBin = {
  second: number;
  hits: number;
  misses: number;
  correctInPassage: number;
};

function paceSamples(
  bins: TypingBin[],
  seconds: number,
  start: number,
  domain: number,
) {
  const bySecond = new Map(
    bins.map((bin) => [bin.second, bin.correctInPassage]),
  );
  let correct =
    bins.findLast((bin) => bin.second <= start)?.correctInPassage ?? 0;
  const points: { t: number; wpm: number }[] = [];
  for (
    let second = start + 1;
    second <= Math.min(domain, Math.ceil(seconds));
    second++
  ) {
    correct = bySecond.get(second) ?? correct;
    const t = Math.min(seconds, second);
    if (t >= 1) points.push({ t, wpm: Math.round((correct * 12) / t) });
  }
  return points;
}

export default function PracticeCharts({
  bins,
  previousRun,
  ended,
  elapsed,
  duration,
  hits,
  misses,
}: {
  bins: TypingBin[];
  previousRun: { bins: TypingBin[]; elapsed: number } | null;
  ended: boolean;
  elapsed: number;
  duration: number | null;
  hits: number;
  misses: number;
}) {
  const seconds = elapsed / 1000;
  const end = Math.ceil(seconds);
  const [inspection, setInspection] = useState<number | null>(null);
  const previousSeconds = (previousRun?.elapsed ?? 0) / 1000;
  const domain = Math.max(
    duration ?? Math.max(10, Math.ceil(end / 10) * 10),
    Math.min(120, Math.ceil(previousSeconds)),
  );
  const start = Math.max(0, domain - 120);
  const span = domain - start;
  const window = bins.filter((b) => b.second > start);
  const points = paceSamples(bins, seconds, start, domain);
  const previous = previousRun
    ? paceSamples(previousRun.bins, previousSeconds, start, domain)
    : [];
  const peak = Math.max(0, ...points.map((p) => p.wpm));
  const ceiling = Math.max(
    50,
    Math.ceil(Math.max(peak, ...previous.map((p) => p.wpm)) / 25) * 25,
  );
  const barMax = Math.max(5, ...window.map((b) => b.hits + b.misses));
  const width = 540,
    height = 94;
  const x = (t: number) => (width * (t - start)) / span;
  const y = (speed: number) => height * (1 - speed / ceiling);
  const last = points.at(-1);
  const first = points[0];
  const line = (samples: typeof points) =>
    samples
      .map((p, i) => `${i === 0 ? "M" : "L"} ${x(p.t)} ${y(p.wpm)}`)
      .join(" ");
  const path = line(points);
  const selected = inspection === null ? last : points[inspection];
  const comparison = selected && previous.find((p) => p.t === selected.t);
  const delta = selected && comparison ? selected.wpm - comparison.wpm : null;
  const axis = (
    <div className="chart-time" aria-hidden="true">
      <span>{start}s</span>
      <span>{start + span / 2}s</span>
      <span>{domain}s</span>
    </div>
  );
  return (
    <section className="practice-charts" aria-label="Practice run analysis">
      <figure>
        <figcaption>
          <h2>Pace over time</h2>
          <span>{last ? `${last.wpm} WPM` : "WPM"}</span>
        </figcaption>
        <div className="chart-row">
          <div className="chart-scale">
            <span>{ceiling}</span>
            <span>0</span>
          </div>
          <div className="chart-plot">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={
                last
                  ? `Running average speed. Latest ${last.wpm}, peak ${peak} words per minute.`
                  : "Speed samples appear after one second of typing."
              }
            >
              {previous.length > 0 && (
                <g stroke="var(--wine)">
                  <path
                    d={line(previous)}
                    fill="none"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle
                    cx={x(previous[previous.length - 1].t)}
                    cy={y(previous[previous.length - 1].wpm)}
                    r="2"
                    fill="var(--wine)"
                  />
                </g>
              )}
              {first && last && (
                <>
                  <path
                    d={`${path} L ${x(last.t)} ${height} L ${x(first.t)} ${height} Z`}
                    fill="currentColor"
                    opacity=".09"
                  />
                  <path
                    d={path}
                    stroke="currentColor"
                    strokeWidth="2"
                    fill="none"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle
                    cx={x(last.t)}
                    cy={y(last.wpm)}
                    r="3.4"
                    fill="currentColor"
                  />
                </>
              )}
              {inspection !== null && selected && (
                <g>
                  <line
                    x1={x(selected.t)}
                    x2={x(selected.t)}
                    y1="0"
                    y2={height}
                    stroke="var(--muted)"
                    strokeDasharray="2 3"
                    vectorEffect="non-scaling-stroke"
                  />
                  <circle
                    cx={x(selected.t)}
                    cy={y(selected.wpm)}
                    r="4"
                    fill="var(--accent)"
                  />
                </g>
              )}
            </svg>
            {axis}
          </div>
        </div>
        {previousRun && (
          <p className="pace-key">
            <span>This run</span>
            <span>Previous run</span>
          </p>
        )}
        {ended && selected && points.length > 1 && (
          <label className="pace-review">
            <span>Inspect pace</span>
            <input
              type="range"
              aria-label="Inspect pace"
              min={0}
              max={points.length - 1}
              value={inspection ?? points.length - 1}
              aria-valuetext={`${selected.t.toFixed(1)} seconds, ${selected.wpm} WPM`}
              onChange={(event) => setInspection(Number(event.target.value))}
            />
            <output>
              {selected.t.toFixed(1)}s · {selected.wpm} WPM
              {delta !== null &&
                ` (${delta > 0 ? "+" : ""}${delta} vs previous)`}
            </output>
          </label>
        )}
        <p>
          {last
            ? `Peak average · ${peak} WPM`
            : "Your average speed as you type"}
        </p>
      </figure>
      <figure>
        <figcaption>
          <h2>Keystrokes</h2>
          <span>{hits + misses} typed</span>
        </figcaption>
        <div className="chart-row">
          <div className="chart-scale">
            <span>{barMax}</span>
            <span>0</span>
          </div>
          <div className="chart-plot">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Characters entered per second. ${hits} correct and ${misses} incorrect, including errors later corrected.`}
            >
              {window.map((b) => {
                const left = x(b.second - 1) + 0.6;
                const w = Math.max(1, width / span - 1.2);
                const h = (b.hits / barMax) * height,
                  m = (b.misses / barMax) * height;
                return (
                  <g key={b.second}>
                    <title>
                      {b.second}s · {b.hits} correct · {b.misses} incorrect
                    </title>
                    <rect
                      x={left}
                      y={height - h}
                      width={w}
                      height={h}
                      fill="currentColor"
                      opacity=".82"
                    />
                    <rect
                      x={left}
                      y={height - h - m}
                      width={w}
                      height={m}
                      fill="var(--wine)"
                    />
                  </g>
                );
              })}
            </svg>
            {axis}
          </div>
        </div>
        <p className="chart-legend">
          <span>{hits} correct</span>
          <span>{misses} incorrect</span>
        </p>
      </figure>
    </section>
  );
}
