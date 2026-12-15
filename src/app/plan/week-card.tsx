"use client";

import { useActionState } from "react";
import {
  createWeekTarget,
  distribute,
  removeWeekTarget,
  saveWeekFocus,
  type ActionState,
} from "../plan-actions";

type Metric = { id: number; name: string };
type Material = { id: number; name: string };
type Target = {
  id: number;
  title: string;
  targetCount: number;
  unit: string | null;
  metricId: number | null;
  materialId: number | null;
  material: { name: string } | null;
};

const field =
  "rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm " +
  "outline-none transition focus:border-neutral-900 " +
  "dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-neutral-300";

export function WeekCard({
  week,
  metrics,
  materials,
  taskCount,
  editable,
}: {
  week: {
    id: number;
    weekNo: number;
    startDate: string;
    endDate: string;
    focus: string | null;
    targets: Target[];
  };
  metrics: Metric[];
  materials: Material[];
  taskCount: number;
  editable: boolean;
}) {
  const [addState, addAction, adding] = useActionState<ActionState, FormData>(
    createWeekTarget,
    {},
  );
  const [distState, distAction, distributing] = useActionState<
    ActionState,
    FormData
  >(distribute, {});

  const metricName = new Map(metrics.map((m) => [m.id, m.name]));

  return (
    <section className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {week.weekNo}주차
          <span className="ml-2 text-sm font-normal text-neutral-500 tabular-nums">
            {week.startDate.slice(5)} ~ {week.endDate.slice(5)}
          </span>
        </h3>
        {taskCount > 0 && (
          <span className="text-xs text-neutral-500">할 일 {taskCount}건</span>
        )}
      </header>

      <form action={saveWeekFocus} className="mb-4 flex gap-2">
        <input type="hidden" name="weekId" value={week.id} />
        <input
          className={`${field} flex-1`}
          name="focus"
          defaultValue={week.focus ?? ""}
          placeholder="이 주의 방향. RC 장문 독해 집중"
        />
        <button
          type="submit"
          className="rounded-md border border-neutral-300 px-3 text-sm transition hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-neutral-300"
        >
          저장
        </button>
      </form>

      {week.targets.length > 0 && (
        <ul className="mb-4 space-y-1.5">
          {week.targets.map((t) => (
            <li
              key={t.id}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span>
                {t.material && (
                  <span className="mr-1.5 text-neutral-500">
                    {t.material.name} ·
                  </span>
                )}
                {t.metricId != null && (
                  <span className="mr-1.5 rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                    {metricName.get(t.metricId)}
                  </span>
                )}
                {t.title}
                <span className="ml-1.5 tabular-nums text-neutral-500">
                  {t.targetCount}
                  {t.unit ?? ""}
                </span>
              </span>
              {editable && (
                <form action={removeWeekTarget}>
                  <input type="hidden" name="id" value={t.id} />
                  <button
                    type="submit"
                    className="text-xs text-neutral-400 transition hover:text-red-600 dark:hover:text-red-400"
                  >
                    삭제
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <form action={addAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="planWeekId" value={week.id} />
          <input
            className={`${field} min-w-[8rem] flex-1`}
            name="title"
            placeholder="Part 7 지문"
          />
          <input
            className={`${field} w-20`}
            name="targetCount"
            type="number"
            min={1}
            placeholder="300"
          />
          <input className={`${field} w-16`} name="unit" placeholder="개" />
          <select className={field} name="materialId" defaultValue="">
            <option value="">교재 없음</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <select className={field} name="metricId" defaultValue="">
            <option value="">축 없음</option>
            {metrics.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={adding}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm transition hover:border-neutral-900 disabled:opacity-50 dark:border-neutral-700 dark:hover:border-neutral-300"
          >
            추가
          </button>
          {addState.error && (
            <span className="w-full text-xs text-red-600 dark:text-red-400">
              {addState.error}
            </span>
          )}
        </form>
      )}

      {!editable && week.targets.length > 0 && (
        <form action={distAction} className="flex items-center gap-3">
          <input type="hidden" name="weekId" value={week.id} />
          <button
            type="submit"
            disabled={distributing || taskCount > 0}
            className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
          >
            {taskCount > 0
              ? "분배됨"
              : distributing
                ? "분배 중"
                : "일별로 분배"}
          </button>
          {distState.error && (
            <span className="text-xs text-red-600 dark:text-red-400">
              {distState.error}
            </span>
          )}
          {distState.message && !distState.error && (
            <span className="text-xs text-neutral-500">
              {distState.message}
            </span>
          )}
        </form>
      )}
    </section>
  );
}
