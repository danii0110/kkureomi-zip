/**
 * 측정 축. 토익이면 LC, RC. 축이 없는 목표는 "전체" 한 행.
 */
import { prisma } from "./client";

export async function listMetrics(goalId: number) {
  return prisma.metric.findMany({
    where: { goalId },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
}

export type MetricInput = {
  name: string;
  unit: string | null;
  maxValue: number | null;
  higherIsBetter: boolean;
};

export async function addMetric(goalId: number, data: MetricInput) {
  const last = await prisma.metric.findFirst({
    where: { goalId },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  return prisma.metric.create({
    data: { goalId, ...data, sortOrder: (last?.sortOrder ?? -1) + 1 },
  });
}

export async function updateMetric(
  goalId: number,
  id: number,
  data: MetricInput,
) {
  const r = await prisma.metric.updateMany({ where: { id, goalId }, data });
  return r.count > 0;
}

/**
 * 기록이 남아 있는 축은 지우지 못한다 (MetricValue 쪽 onDelete: Restrict).
 * 지워지면 과거 측정값이 조용히 사라지기 때문이다.
 */
export async function deleteMetric(goalId: number, id: number) {
  const used = await prisma.metricValue.count({ where: { metricId: id } });
  if (used > 0) {
    return { ok: false as const, used };
  }
  const r = await prisma.metric.deleteMany({ where: { id, goalId } });
  return { ok: r.count > 0 } as const;
}
