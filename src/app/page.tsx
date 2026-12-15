import Link from "next/link";
import { Suspense } from "react";
import { getActiveGoal, getLatestCheckpoint } from "@/lib/db/goal";
import { getHomeTasks, getTasksInRange, getWeekProgress } from "@/lib/db/task";
import {
  daysUntil,
  formatDday,
  toDateOnlyISO,
  toLocalISODate,
} from "@/lib/date";
import { GoalForm } from "./goal-form";
import { TodayList, type TaskRow } from "./today-list";
import { MonthCalendar } from "./month-calendar";
import { MaterialList } from "./material-list";
import { MetricList } from "./metric-list";
import { listMaterials } from "@/lib/db/material";

// Next 16 의 Cache Components 에서는 페이지가 기본적으로 정적이다.
// DB 를 읽는 부분은 Suspense 안에 두어야 요청 시점에 실행된다.
// (예전처럼 export const dynamic = "force-dynamic" 을 쓰면 빌드가 막힌다)
export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <header className="mb-10">
        <p className="mb-2 font-mono text-xs tracking-widest text-neutral-500 uppercase">
          꾸러미집
        </p>
        <Suspense fallback={<TitleSkeleton />}>
          <GoalView />
        </Suspense>
      </header>
    </main>
  );
}

async function GoalView() {
  const goal = await getActiveGoal();

  if (!goal) {
    return (
      <p className="text-sm text-neutral-500">
        목표가 없습니다. <code>npx prisma db seed</code> 를 실행하세요.
      </p>
    );
  }

  const latest = await getLatestCheckpoint(goal.id);
  const dday = goal.targetDate ? daysUntil(goal.targetDate) : null;

  const today = toLocalISODate(new Date());
  const [y, m] = today.split("-").map(Number);
  const monthFrom = `${y}-${String(m).padStart(2, "0")}-01`;
  const monthTo = toDateOnlyISO(new Date(Date.UTC(y, m, 0)));

  const materials = await listMaterials(goal.id);
  const home = await getHomeTasks(goal.id, today);
  const monthTasks = await getTasksInRange(goal.id, monthFrom, monthTo);

  // 이번 주는 일요일 시작
  const todayDow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const weekFrom = toDateOnlyISO(
    new Date(Date.parse(`${today}T00:00:00Z`) - todayDow * 86_400_000),
  );
  const weekTo = toDateOnlyISO(
    new Date(Date.parse(`${weekFrom}T00:00:00Z`) + 6 * 86_400_000),
  );
  const progress = await getWeekProgress(goal.id, weekFrom, weekTo);

  const toRow = (t: (typeof home.todays)[number]): TaskRow => ({
    id: t.id,
    date: toDateOnlyISO(t.date),
    title: t.title,
    status: t.status,
    targetCount: t.targetCount,
    doneCount: t.doneCount,
  });
  const todayRows: TaskRow[] = home.todays.map(toRow);
  const lateRows: TaskRow[] = home.late.map(toRow);

  // 현재 실력은 저장하지 않는다. 언제나 가장 최근 측정에서 읽는다.
  const currentTotal =
    latest && latest.values.length > 0
      ? latest.values.reduce((sum, v) => sum + v.value, 0)
      : null;

  return (
    <>
      <h1 className="mb-10 text-3xl font-semibold tracking-tight">
        {goal.name}
      </h1>

      <section className="mb-10 grid gap-px overflow-hidden rounded-lg border border-neutral-200 bg-neutral-200 sm:grid-cols-3 dark:border-neutral-800 dark:bg-neutral-800">
        <Tile
          label="남은 날짜"
          sub={goal.targetDate ? toDateOnlyISO(goal.targetDate) : undefined}
        >
          {dday === null ? (
            <span className="text-neutral-400">시험일 미정</span>
          ) : (
            <span className={dday < 0 ? "text-neutral-400" : undefined}>
              {formatDday(dday)}
            </span>
          )}
        </Tile>

        <Tile label="목표">
          {goal.targetValue != null ? (
            <Score value={goal.targetValue} />
          ) : (
            <span className="text-neutral-400">미설정</span>
          )}
        </Tile>

        <Tile label="최근 점수">
          {currentTotal != null ? (
            <Score value={currentTotal} />
          ) : (
            <span className="text-neutral-400">기록 없음</span>
          )}
        </Tile>
      </section>

      {!goal.targetDate && (
        <p className="mb-12 text-sm text-neutral-500">
          시험일을 정하면 남은 날짜가 표시됩니다.
        </p>
      )}

      <section className="mb-12 grid gap-10 sm:grid-cols-[minmax(0,260px)_1fr]">
        <div>
          <h2 className="mb-4 text-lg font-semibold">
            {m}월
            {progress && (
              <span className="ml-2 text-sm font-normal text-neutral-500 tabular-nums">
                이번 주 {Math.round(progress.ratio * 100)}%
              </span>
            )}
          </h2>
          <MonthCalendar
            tasks={monthTasks.map((t) => ({
              date: toDateOnlyISO(t.date),
              status: t.status,
            }))}
            todayISO={today}
            examISO={goal.targetDate ? toDateOnlyISO(goal.targetDate) : null}
          />
        </div>

        <div>
          <h2 className="mb-4 text-lg font-semibold">할 일</h2>
          <TodayList todays={todayRows} late={lateRows} today={today} />
          <Link
            href="/plan"
            className="mt-4 inline-block text-sm text-neutral-500 underline transition hover:text-neutral-900 dark:hover:text-neutral-200"
          >
            계획 보기
          </Link>
        </div>
      </section>

      <section className="mb-12">
        <h2 className="mb-1 text-lg font-semibold">측정 기록</h2>
        <p className="mb-4 text-sm text-neutral-500">
          모의고사 결과를 영역별로 남기면 추이가 그려집니다.
        </p>
        <Link
          href="/record"
          className="inline-block rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium transition hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-neutral-300"
        >
          기록 보기 및 입력
        </Link>
      </section>

      <section className="mb-12">
        <h2 className="mb-1 text-lg font-semibold">측정 축</h2>
        <p className="mb-4 text-sm text-neutral-500">
          점수를 나눠 기록할 영역입니다. 기록이 남아 있는 축은 지워지지
          않습니다.
        </p>
        <MetricList metrics={goal.metrics} />
      </section>

      <section className="mb-12">
        <h2 className="mb-1 text-lg font-semibold">교재</h2>
        <p className="mb-4 text-sm text-neutral-500">
          주 목표를 만들 때 여기서 고릅니다. 그래야 할 일에 무엇을 보고 하는지가
          붙습니다.
        </p>
        <MaterialList materials={materials} />
      </section>

      <section>
        <h2 className="mb-1 text-lg font-semibold">목표 설정</h2>
        <p className="mb-6 text-sm text-neutral-500">
          시험일과 목표 점수만 있으면 시작할 수 있습니다. 나머지는 계획을 만들
          때 쓰입니다.
        </p>
        <GoalForm
          maxValue={goal.maxValue}
          defaults={{
            name: goal.name,
            targetDate: goal.targetDate ? toDateOnlyISO(goal.targetDate) : "",
            targetValue: goal.targetValue?.toString() ?? "",
            scope: goal.scope ?? "",
            experience: goal.experience ?? "",
          }}
        />
      </section>
    </>
  );
}

function Score({ value }: { value: number }) {
  return (
    <>
      {value}
      <span className="ml-0.5 text-base font-normal text-neutral-500">점</span>
    </>
  );
}

function Tile({
  label,
  sub,
  children,
}: {
  label: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white px-5 py-4 dark:bg-neutral-950">
      <p className="mb-1 text-xs text-neutral-500">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">{children}</p>
      {sub && (
        <p className="mt-0.5 text-xs text-neutral-400 tabular-nums">{sub}</p>
      )}
    </div>
  );
}

function TitleSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-10 h-9 w-40 rounded bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-24 rounded-lg bg-neutral-100 dark:bg-neutral-900" />
    </div>
  );
}
