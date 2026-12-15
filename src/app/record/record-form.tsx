"use client";

import { useActionState } from "react";
import { addCheckpoint } from "../actions";
import type { SaveState } from "../actions";

type Metric = { id: number; name: string; maxValue: number | null };

const field =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm " +
  "outline-none transition focus:border-neutral-900 " +
  "dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-neutral-300";
const label = "mb-1.5 block text-sm font-medium";

export function RecordForm({
  metrics,
  today,
}: {
  metrics: Metric[];
  today: string;
}) {
  const [state, action, pending] = useActionState<SaveState, FormData>(
    addCheckpoint,
    {},
  );

  return (
    <form action={action} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="takenAt">
            본 날짜
          </label>
          <input
            className={field}
            id="takenAt"
            name="takenAt"
            type="date"
            defaultValue={today}
            required
          />
        </div>

        <div>
          <label className={label} htmlFor="type">
            종류
          </label>
          <select className={field} id="type" name="type" defaultValue="MOCK">
            <option value="MOCK">모의</option>
            <option value="REAL">실전</option>
          </select>
        </div>
      </div>

      <div
        className="grid gap-5"
        style={{
          gridTemplateColumns: `repeat(${Math.min(metrics.length, 3)}, minmax(0, 1fr))`,
        }}
      >
        {metrics.map((m) => (
          <div key={m.id}>
            <label className={label} htmlFor={`metric_${m.id}`}>
              {m.name}
            </label>
            <input
              className={field}
              id={`metric_${m.id}`}
              name={`metric_${m.id}`}
              type="number"
              inputMode="numeric"
              min={0}
              max={m.maxValue ?? undefined}
              placeholder={m.maxValue ? `0 ~ ${m.maxValue}` : ""}
            />
          </div>
        ))}
      </div>

      <div>
        <label className={label} htmlFor="note">
          메모
        </label>
        <input
          className={field}
          id="note"
          name="note"
          placeholder="시간 모자라서 마지막 10문제 찍음"
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          {pending ? "기록 중" : "기록"}
        </button>

        {state.error && (
          <span className="text-sm text-red-600 dark:text-red-400">
            {state.error}
          </span>
        )}
        {state.ok && !state.error && (
          <span className="text-sm text-neutral-500">기록했습니다.</span>
        )}
      </div>
    </form>
  );
}
