"use client";

import { toggleTask } from "./plan-actions";

export type TaskRow = {
  id: number;
  date: string;
  title: string;
  status: "TODO" | "PARTIAL" | "DONE" | "SKIPPED";
  targetCount: number | null;
  doneCount: number | null;
};

const BTN =
  "rounded border px-2 py-1 text-xs transition border-neutral-300 " +
  "hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-neutral-300";
const ON =
  "border-neutral-900 bg-neutral-900 text-white " +
  "dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900";

/** 지난 일수. 둘 다 YYYY-MM-DD */
function daysLate(date: string, today: string) {
  return Math.round(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) /
      86_400_000,
  );
}

export function TodayList({
  todays,
  late,
  today,
}: {
  todays: TaskRow[];
  late: TaskRow[];
  today: string;
}) {
  if (todays.length === 0 && late.length === 0) {
    return (
      <p className="text-sm text-neutral-400">
        오늘 할 일이 없습니다. 계획에서 주 목표를 분배하면 여기에 뜹니다.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <Group
        title={`오늘 (${today.slice(5)})`}
        count={
          todays.length > 0
            ? todays.filter((t) => t.status !== "TODO").length
            : undefined
        }
        total={todays.length}
        tasks={todays}
        today={today}
      />
      {late.length > 0 && (
        <Group
          title="밀린 것"
          count={late.length}
          tasks={late}
          today={today}
          muted
        />
      )}
    </div>
  );
}

function Group({
  title,
  tasks,
  today,
  count,
  total,
  muted,
}: {
  title: string;
  tasks: TaskRow[];
  today: string;
  count?: number;
  total?: number;
  muted?: boolean;
}) {
  if (tasks.length === 0) {
    return (
      <div>
        <h3 className="mb-3 text-sm font-medium">{title}</h3>
        <p className="text-sm text-neutral-400">없습니다.</p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="mb-3 text-sm font-medium">
        {title}
        {count != null && (
          <span className="ml-1.5 font-normal text-neutral-500 tabular-nums">
            {total != null ? `${count}/${total}` : `${count}건`}
          </span>
        )}
      </h3>
      <ul className="divide-y divide-neutral-200 border-y border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
        {tasks.map((t) => (
          <li
            key={t.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5"
          >
            <span
              className={`text-sm ${t.status === "DONE" ? "text-neutral-400 line-through" : ""}`}
            >
              {t.title}
              {t.status === "PARTIAL" && t.doneCount != null && (
                <span className="ml-1.5 text-xs text-neutral-500 tabular-nums">
                  {t.doneCount}까지
                </span>
              )}
              {muted && (
                <span className="ml-2 text-xs text-neutral-400 tabular-nums">
                  {t.date.slice(5)} · {daysLate(t.date, today)}일 지남
                </span>
              )}
            </span>

            <div className="flex items-center gap-1.5">
              {t.status === "PARTIAL" && (
                <form action={toggleTask} className="flex items-center gap-1">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="status" value="PARTIAL" />
                  <input type="hidden" name="current" value="" />
                  <input
                    name="doneCount"
                    type="number"
                    min={0}
                    max={t.targetCount ?? undefined}
                    defaultValue={t.doneCount ?? ""}
                    className="w-14 rounded border border-neutral-300 px-1.5 py-1 text-xs tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
                    aria-label="어디까지 했는지"
                  />
                  <button type="submit" className={BTN}>
                    기록
                  </button>
                </form>
              )}

              {(
                [
                  ["DONE", "완료"],
                  ["PARTIAL", "일부만"],
                  ["SKIPPED", "포기"],
                ] as const
              ).map(([s, label]) => (
                <form key={s} action={toggleTask}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="status" value={s} />
                  <input type="hidden" name="current" value={t.status} />
                  <button
                    type="submit"
                    className={`${BTN} ${t.status === s ? ON : ""}`}
                  >
                    {label}
                  </button>
                </form>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
