import Link from "next/link";
import { Suspense } from "react";
import { getActiveGoal } from "@/lib/db/goal";
import { listCheckpoints } from "@/lib/db/checkpoint";
import { toDateOnlyISO, toLocalISODate } from "@/lib/date";
import { removeCheckpoint } from "../actions";
import { RecordForm } from "./record-form";
import { ScoreChart, type ChartPoint } from "./score-chart";

export default function RecordPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <Link
        href="/"
        className="mb-8 inline-block text-sm text-neutral-500 transition hover:text-neutral-900 dark:hover:text-neutral-200"
      >
        ← 홈
      </Link>
      <Suspense
        fallback={<p className="text-sm text-neutral-400">불러오는 중</p>}
      >
        <RecordView />
      </Suspense>
    </main>
  );
}

async function RecordView() {
  const goal = await getActiveGoal();
  if (!goal) {
    return <p className="text-sm text-neutral-500">목표가 없습니다.</p>;
  }

  const checkpoints = await listCheckpoints(goal.id);

  const points: ChartPoint[] = checkpoints.map((c) => ({
    id: c.id,
    date: toDateOnlyISO(c.takenAt),
    type: c.type,
    values: Object.fromEntries(c.values.map((v) => [v.metricId, v.value])),
  }));

  // 총점은 저장하지 않는다. 영역 점수의 합으로 계산한다.
  const totalOf = (p: ChartPoint) =>
    Object.values(p.values).reduce((a, b) => a + b, 0);

  const metricName = new Map(goal.metrics.map((m) => [m.id, m.name]));

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">측정 기록</h1>
      <p className="mb-10 text-sm text-neutral-500">
        모의고사와 실전 결과를 영역별로 남깁니다. 현재 실력은 따로 저장하지 않고
        가장 최근 기록에서 읽습니다.
      </p>

      {points.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 text-lg font-semibold">추이</h2>
          <ScoreChart
            metrics={goal.metrics}
            points={points}
            targetTotal={goal.targetValue}
          />
        </section>
      )}

      <section className="mb-12">
        <h2 className="mb-4 text-lg font-semibold">새 기록</h2>
        <RecordForm metrics={goal.metrics} today={toLocalISODate(new Date())} />
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">
          기록 목록
          <span className="ml-2 text-sm font-normal text-neutral-500">
            {checkpoints.length}건
          </span>
        </h2>

        {checkpoints.length === 0 ? (
          <p className="text-sm text-neutral-400">
            아직 기록이 없습니다. 위에서 첫 점수를 넣으면 추이가 그려집니다.
          </p>
        ) : (
          <ul className="divide-y divide-neutral-200 border-y border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
            {[...points].reverse().map((p) => {
              const c = checkpoints.find((x) => x.id === p.id)!;
              return (
                <li
                  key={p.id}
                  className="flex items-start justify-between gap-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm tabular-nums">
                      {p.date}
                      <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        {p.type === "REAL" ? "실전" : "모의"}
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-neutral-500 tabular-nums">
                      {Object.entries(p.values)
                        .map(
                          ([id, v]) =>
                            `${metricName.get(Number(id)) ?? id} ${v}`,
                        )
                        .join(" · ")}
                      <span className="ml-2 font-medium text-neutral-800 dark:text-neutral-200">
                        합계 {totalOf(p)}
                      </span>
                    </p>
                    {c.note && (
                      <p className="mt-1 text-sm break-words text-neutral-400">
                        {c.note}
                      </p>
                    )}
                  </div>

                  <form action={removeCheckpoint}>
                    <input type="hidden" name="id" value={p.id} />
                    <button
                      type="submit"
                      className="shrink-0 text-xs text-neutral-400 transition hover:text-red-600 dark:hover:text-red-400"
                    >
                      삭제
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
