import Link from "next/link";
import { Suspense } from "react";
import { getActiveGoal } from "@/lib/db/goal";
import { getActivePlan, getDraftPlan } from "@/lib/db/plan";
import { getTasksInRange } from "@/lib/db/task";
import { listMaterials } from "@/lib/db/material";
import { toDateOnlyISO } from "@/lib/date";
import { confirmPlan, createPlan } from "../plan-actions";
import { WeekCard } from "./week-card";

export default function PlanPage() {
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
        <PlanView />
      </Suspense>
    </main>
  );
}

async function PlanView() {
  const goal = await getActiveGoal();
  if (!goal)
    return <p className="text-sm text-neutral-500">목표가 없습니다.</p>;

  if (!goal.targetDate) {
    return (
      <>
        <h1 className="mb-2 text-2xl font-semibold tracking-tight">계획</h1>
        <p className="text-sm text-neutral-500">
          시험일이 있어야 주차를 끊을 수 있습니다.{" "}
          <Link href="/" className="underline">
            홈에서 시험일
          </Link>
          을 먼저 정해주세요.
        </p>
      </>
    );
  }

  const materials = await listMaterials(goal.id);
  const active = await getActivePlan(goal.id);
  const draft = await getDraftPlan(goal.id);
  const plan = draft ?? active;

  // 주차별로 이미 만들어둔 할 일이 몇 건인지. "분배했는지"를 따로 저장하지 않고
  // 할 일이 있는지로 판단한다.
  const taskCountByWeek = new Map<number, number>();
  if (plan) {
    for (const w of plan.weeks) {
      const tasks = await getTasksInRange(
        goal.id,
        toDateOnlyISO(w.startDate),
        toDateOnlyISO(w.endDate),
      );
      taskCountByWeek.set(w.id, tasks.length);
    }
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">계획</h1>
      <p className="mb-10 text-sm text-neutral-500">
        주 목표를 정하면 그 주의 날짜로 나눠 할 일을 만듭니다. 확정하기 전까지는
        홈에 아무것도 뜨지 않습니다.
      </p>

      {!plan && (
        <form action={createPlan}>
          <p className="mb-4 text-sm text-neutral-500">
            오늘부터 시험일({toDateOnlyISO(goal.targetDate)})까지 7일씩 끊어
            주차를 만듭니다.
          </p>
          <button
            type="submit"
            className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
          >
            계획 만들기
          </button>
        </form>
      )}

      {plan && (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 px-4 py-3 dark:border-neutral-800">
            <p className="text-sm">
              <span className="font-medium">v{plan.version}</span>
              <span className="ml-2 text-neutral-500">
                {plan.status === "DRAFT" ? "초안" : "확정됨"} ·{" "}
                {plan.weeks.length}주
              </span>
            </p>

            {plan.status === "DRAFT" && (
              <form action={confirmPlan}>
                <input type="hidden" name="planId" value={plan.id} />
                <button
                  type="submit"
                  className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
                >
                  확정
                </button>
              </form>
            )}
          </div>

          {plan.status === "DRAFT" && (
            <p className="mb-6 text-sm text-neutral-500">
              주 목표를 채운 뒤 확정하세요. 확정해야 분배할 수 있고 홈에도
              뜹니다.
            </p>
          )}

          <div className="space-y-4">
            {plan.weeks.map((w) => (
              <WeekCard
                key={w.id}
                metrics={goal.metrics}
                materials={materials}
                editable={plan.status === "DRAFT"}
                taskCount={taskCountByWeek.get(w.id) ?? 0}
                week={{
                  id: w.id,
                  weekNo: w.weekNo,
                  startDate: toDateOnlyISO(w.startDate),
                  endDate: toDateOnlyISO(w.endDate),
                  focus: w.focus,
                  targets: w.targets,
                }}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
