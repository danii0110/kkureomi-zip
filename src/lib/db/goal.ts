/**
 * 목표 읽기와 쓰기. 화면과 서버 액션은 Prisma 를 직접 부르지 않고 여기를 거친다.
 * 나중에 다중 사용자로 가면 소유자 필터를 넣을 곳이 이 파일들로 끝나야 한다.
 */
import { prisma } from "./client";

/** 진행 중인 목표 하나와 측정 축. 1단계는 목표가 하나뿐이다 */
export async function getActiveGoal() {
  return prisma.goal.findFirst({
    where: { status: "ACTIVE" },
    include: { metrics: { orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "asc" },
  });
}

export type GoalSettings = {
  targetDate: Date | null;
  targetValue: number | null;
  scope: string | null;
  experience: string | null;
};

export async function updateGoalSettings(id: number, data: GoalSettings) {
  return prisma.goal.update({ where: { id }, data });
}

/** 가장 최근 측정. 현재 실력은 따로 저장하지 않고 언제나 여기서 읽는다 */
export async function getLatestCheckpoint(goalId: number) {
  return prisma.checkpoint.findFirst({
    where: { goalId },
    orderBy: [{ takenAt: "desc" }, { id: "desc" }],
    include: { values: { include: { metric: true } } },
  });
}

/** 시험 이름. 유니크라 같은 이름이 이미 있으면 실패한다 */
export async function renameGoal(id: number, name: string) {
  const dup = await prisma.goal.findFirst({
    where: { name, NOT: { id } },
    select: { id: true },
  });
  if (dup) return { ok: false as const, reason: "같은 이름이 이미 있습니다." };
  await prisma.goal.update({ where: { id }, data: { name } });
  return { ok: true as const };
}
