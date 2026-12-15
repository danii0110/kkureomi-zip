"use client";

import { useState } from "react";

/**
 * 영역별 점수 추이.
 *
 * 축이 하나다. 영역 점수(0~495)와 총점(0~990)은 스케일이 달라 한 그래프에
 * 겹쳐 그리지 않는다. 총점은 아래 기록 목록에 숫자로 둔다.
 *
 * 모의와 실전은 섞지 않는다. 난이도가 통제된 추이는 모의끼리 이어야 의미가 있어서
 * 선은 모의만 잇고, 실전은 속이 빈 마커로만 찍는다.
 *
 * 색은 dataviz 기준 팔레트의 categorical 1, 2번(블루, 오렌지)이고
 * 라이트와 다크 양쪽에서 색각 이상 분리 검사를 통과한 조합이다.
 */

export type ChartMetric = { id: number; name: string; maxValue: number | null };
export type ChartPoint = {
  id: number;
  date: string; // YYYY-MM-DD
  type: "MOCK" | "REAL";
  values: Record<number, number>;
};

const SERIES = ["var(--series-1)", "var(--series-2)"];

const W = 640;
const H = 240;
const PAD = { top: 16, right: 56, bottom: 28, left: 40 };

export function ScoreChart({
  metrics,
  points,
  targetTotal,
}: {
  metrics: ChartMetric[];
  points: ChartPoint[];
  targetTotal: number | null;
}) {
  const [hover, setHover] = useState<number | null>(null);

  if (points.length === 0) return null;

  const max = Math.max(...metrics.map((m) => m.maxValue ?? 0), 1);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const x = (i: number) =>
    PAD.left +
    (points.length === 1 ? innerW / 2 : (innerW * i) / (points.length - 1));
  const y = (v: number) => PAD.top + innerH - (innerH * v) / max;

  const ticks = [0, max / 2, max];
  const band = innerW / Math.max(points.length, 1);

  return (
    <figure className="viz-root m-0">
      <figcaption className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        {metrics.map((m, i) => (
          <span key={m.id} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: SERIES[i % SERIES.length] }}
            />
            <span className="text-neutral-600 dark:text-neutral-300">
              {m.name}
            </span>
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-neutral-500">
          <span className="inline-block h-2 w-2 rounded-full border border-current" />
          실전
        </span>
      </figcaption>

      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label="영역별 점수 추이"
          onMouseLeave={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y(t)}
                y2={y(t)}
                stroke="currentColor"
                strokeWidth={1}
                className="text-neutral-200 dark:text-neutral-800"
              />
              <text
                x={PAD.left - 8}
                y={y(t) + 4}
                textAnchor="end"
                className="fill-neutral-400 text-[11px] tabular-nums"
              >
                {Math.round(t)}
              </text>
            </g>
          ))}

          {metrics.map((m, si) => {
            const mocks = points
              .map((p, i) => ({ p, i }))
              .filter(({ p }) => p.type === "MOCK" && p.values[m.id] != null);
            if (mocks.length < 2) return null;
            const d = mocks
              .map(
                ({ p, i }, k) =>
                  `${k === 0 ? "M" : "L"}${x(i)},${y(p.values[m.id])}`,
              )
              .join(" ");
            return (
              <path
                key={m.id}
                d={d}
                fill="none"
                stroke={SERIES[si % SERIES.length]}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {metrics.map((m, si) =>
            points.map((p, i) => {
              const v = p.values[m.id];
              if (v == null) return null;
              const real = p.type === "REAL";
              return (
                <circle
                  key={`${m.id}-${p.id}`}
                  cx={x(i)}
                  cy={y(v)}
                  r={real ? 5 : 4}
                  fill={real ? "var(--surface-1)" : SERIES[si % SERIES.length]}
                  stroke={SERIES[si % SERIES.length]}
                  strokeWidth={2}
                />
              );
            }),
          )}

          {metrics.map((m, si) => {
            const last = [...points]
              .reverse()
              .find((p) => p.values[m.id] != null);
            if (!last) return null;
            const i = points.indexOf(last);
            return (
              <text
                key={`l-${m.id}`}
                x={x(i) + 10}
                y={y(last.values[m.id]) + 4}
                className="fill-neutral-700 text-[11px] font-medium tabular-nums dark:fill-neutral-200"
              >
                {last.values[m.id]}
              </text>
            );
          })}

          {points.map((p, i) => {
            const show =
              points.length <= 4 || i === 0 || i === points.length - 1;
            if (!show) return null;
            return (
              <text
                key={`x-${p.id}`}
                x={x(i)}
                y={H - 8}
                textAnchor={
                  i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"
                }
                className="fill-neutral-400 text-[11px] tabular-nums"
              >
                {p.date.slice(5)}
              </text>
            );
          })}

          {hover !== null && (
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="currentColor"
              strokeWidth={1}
              className="text-neutral-300 dark:text-neutral-700"
            />
          )}
          {points.map((p, i) => (
            <rect
              key={`hit-${p.id}`}
              x={x(i) - band / 2}
              y={PAD.top}
              width={band}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          ))}
        </svg>

        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs shadow-sm dark:border-neutral-700 dark:bg-neutral-900"
            style={{
              left: `${(x(hover) / W) * 100}%`,
              transform: "translateX(-50%)",
            }}
          >
            <p className="mb-0.5 font-medium tabular-nums">
              {points[hover].date}
              {points[hover].type === "REAL" && (
                <span className="ml-1 font-normal text-neutral-500">실전</span>
              )}
            </p>
            {metrics.map((m, si) => {
              const v = points[hover].values[m.id];
              if (v == null) return null;
              return (
                <p key={m.id} className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-1.5 w-1.5 rounded-full"
                    style={{ background: SERIES[si % SERIES.length] }}
                  />
                  <span className="text-neutral-500">{m.name}</span>
                  <span className="tabular-nums">{v}</span>
                </p>
              );
            })}
          </div>
        )}
      </div>

      {targetTotal != null && (
        <p className="mt-2 text-xs text-neutral-500">
          눈금은 0 ~ {max} 입니다. 목표 총점 {targetTotal}점은 영역 합계라 이
          그래프와 스케일이 달라 선으로 긋지 않았습니다.
        </p>
      )}
    </figure>
  );
}
