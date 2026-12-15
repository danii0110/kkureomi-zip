"use client";

import { useActionState } from "react";
import { createMetric, removeMetric, saveMetric } from "./actions";
import type { SaveState } from "./actions";

/**
 * 측정 축 관리.
 *
 * 축을 컬럼이 아니라 행으로 둔 덕분에 여기서 늘리고 줄여도 스키마를 안 건드린다.
 * 기록이 남아 있는 축은 지워지지 않는다. 지워지면 과거 측정값이 조용히 사라진다.
 */
type Metric = {
  id: number;
  name: string;
  unit: string | null;
  maxValue: number | null;
  higherIsBetter: boolean;
};

const field =
  "rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-sm " +
  "outline-none transition focus:border-neutral-900 " +
  "dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-neutral-300";

export function MetricList({ metrics }: { metrics: Metric[] }) {
  const [addState, addAction, adding] = useActionState<SaveState, FormData>(
    createMetric,
    {},
  );

  return (
    <div className="space-y-2">
      {metrics.map((m) => (
        <MetricRow key={m.id} metric={m} />
      ))}

      <form
        action={addAction}
        className="flex flex-wrap items-center gap-2 pt-1"
      >
        <input className={`${field} w-28`} name="name" placeholder="새 축" />
        <input className={`${field} w-16`} name="unit" placeholder="점" />
        <input
          className={`${field} w-20`}
          name="maxValue"
          type="number"
          min={1}
          placeholder="만점"
        />
        <label className="flex items-center gap-1.5 text-xs text-neutral-500">
          <input
            type="checkbox"
            name="higherIsBetter"
            value="true"
            defaultChecked
          />
          높을수록 좋음
        </label>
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
    </div>
  );
}

function MetricRow({ metric }: { metric: Metric }) {
  const [saveState, saveAction, saving] = useActionState<SaveState, FormData>(
    saveMetric,
    {},
  );
  const [delState, delAction] = useActionState<SaveState, FormData>(
    removeMetric,
    {},
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <form action={saveAction} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="id" value={metric.id} />
        <input
          className={`${field} w-28`}
          name="name"
          defaultValue={metric.name}
        />
        <input
          className={`${field} w-16`}
          name="unit"
          defaultValue={metric.unit ?? ""}
          placeholder="단위"
        />
        <input
          className={`${field} w-20`}
          name="maxValue"
          type="number"
          min={1}
          defaultValue={metric.maxValue ?? ""}
          placeholder="만점"
        />
        <label className="flex items-center gap-1.5 text-xs text-neutral-500">
          <input
            type="checkbox"
            name="higherIsBetter"
            value="true"
            defaultChecked={metric.higherIsBetter}
          />
          높을수록 좋음
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded-md border border-neutral-300 px-2.5 py-1.5 text-xs transition hover:border-neutral-900 disabled:opacity-50 dark:border-neutral-700 dark:hover:border-neutral-300"
        >
          저장
        </button>
      </form>

      <form action={delAction}>
        <input type="hidden" name="id" value={metric.id} />
        <button
          type="submit"
          className="px-1 text-xs text-neutral-400 transition hover:text-red-600 dark:hover:text-red-400"
        >
          삭제
        </button>
      </form>

      {(saveState.error || delState.error) && (
        <span className="w-full text-xs text-red-600 dark:text-red-400">
          {saveState.error ?? delState.error}
        </span>
      )}
    </div>
  );
}
