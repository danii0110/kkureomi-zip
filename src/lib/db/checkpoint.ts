/**
 * 측정 기록. 화면과 서버 액션은 Prisma 를 직접 부르지 않고 여기를 거친다.
 */
import { prisma } from "./client";

export type MetricInput = { metricId: number; value: number };

export async function createCheckpoint(input: {
  goalId: number;
  type: "MOCK" | "REAL";
  takenAt: Date;
  note: string | null;
  values: MetricInput[];
}) {
  return prisma.checkpoint.create({
    data: {
      goalId: input.goalId,
      type: input.type,
      takenAt: input.takenAt,
      note: input.note,
      values: { create: input.values },
    },
  });
}

/** 오래된 것부터. 추이 그래프가 왼쪽에서 오른쪽으로 흐르게 */
export async function listCheckpoints(goalId: number) {
  return prisma.checkpoint.findMany({
    where: { goalId },
    orderBy: [{ takenAt: "asc" }, { id: "asc" }],
    include: { values: true },
  });
}

/** 측정 하나를 지우면 그 측정의 점수도 같이 지워진다 (onDelete: Cascade) */
export async function deleteCheckpoint(goalId: number, id: number) {
  // goalId 를 조건에 넣어 다른 목표의 기록을 지우지 못하게 막는다
  const r = await prisma.checkpoint.deleteMany({ where: { id, goalId } });
  return r.count > 0;
}
