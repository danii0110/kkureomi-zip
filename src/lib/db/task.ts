/**
 * 할 일. 화면과 서버 액션은 Prisma 를 직접 부르지 않고 여기를 거친다.
 */
import { prisma } from "./client";
import { fromISODate } from "../date";

const OPEN = ["TODO", "PARTIAL"] as const;

/**
 * 오늘 할 일과 밀린 것.
 *
 * 못 한 할 일을 다음 날로 옮기지 않는다. 옮기면 원래 날짜가 사라져
 * 달력에서 그날이 빈칸이 되고, 며칠 뒤에 체크하면 기록이 틀어진다.
 * 대신 date <= 오늘 이면서 미완료인 것을 같이 가져온다.
 */
export async function getHomeTasks(goalId: number, todayISO: string) {
  const today = fromISODate(todayISO);
  const [todays, late] = await Promise.all([
    // 오늘 치는 끝낸 것도 함께 보여준다. 체크하자마자 사라지면
    // 오늘 몇 개를 했는지 안 보이고 잘못 누른 것도 되돌릴 수 없다.
    prisma.task.findMany({
      where: { goalId, date: today },
      orderBy: { id: "asc" },
    }),
    // 지난 날짜는 미완료만. 끝낸 것까지 끌고 오면 목록이 계속 길어진다.
    prisma.task.findMany({
      where: { goalId, date: { lt: today }, status: { in: [...OPEN] } },
      orderBy: [{ date: "asc" }, { id: "asc" }],
    }),
  ]);
  return { todays, late };
}

/** 그날 끝낸 것까지 포함한 오늘 치 전부 */
export async function getTasksOn(goalId: number, dateISO: string) {
  const d = fromISODate(dateISO);
  return prisma.task.findMany({
    where: { goalId, date: d },
    orderBy: { id: "asc" },
  });
}

/** 달력용. 날짜 범위 안의 할 일 */
export async function getTasksInRange(
  goalId: number,
  fromISO: string,
  toISO: string,
) {
  return prisma.task.findMany({
    where: {
      goalId,
      date: { gte: fromISODate(fromISO), lte: fromISODate(toISO) },
    },
    orderBy: [{ date: "asc" }, { id: "asc" }],
    select: { id: true, date: true, status: true, title: true },
  });
}

export async function setTaskStatus(
  goalId: number,
  taskId: number,
  status: "TODO" | "PARTIAL" | "DONE" | "SKIPPED",
  doneCount: number | null,
) {
  const r = await prisma.task.updateMany({
    where: { id: taskId, goalId },
    data: {
      status,
      doneCount,
      completedAt: status === "DONE" ? new Date() : null,
    },
  });
  return r.count > 0;
}

/** 이번 주 진척률. 완료는 1, 하다 만 것은 0.5 로 센다 */
export async function getWeekProgress(
  goalId: number,
  fromISO: string,
  toISO: string,
) {
  const tasks = await getTasksInRange(goalId, fromISO, toISO);
  if (tasks.length === 0) return null;
  const done = tasks.filter((t) => t.status === "DONE").length;
  const partial = tasks.filter((t) => t.status === "PARTIAL").length;
  return {
    total: tasks.length,
    done,
    partial,
    ratio: (done + partial * 0.5) / tasks.length,
  };
}
