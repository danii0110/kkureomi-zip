/**
 * 계획과 주 목표. 화면과 서버 액션은 Prisma 를 직접 부르지 않고 여기를 거친다.
 */
import { prisma } from "./client";
import { addDays, toDateOnlyISO } from "../date";

/** 확정된 계획. 홈과 분배는 이것만 본다 */
export async function getActivePlan(goalId: number) {
  return prisma.plan.findFirst({
    where: { goalId, status: "ACTIVE" },
    include: {
      weeks: {
        orderBy: { weekNo: "asc" },
        include: {
          targets: { orderBy: { id: "asc" }, include: { material: true } },
        },
      },
    },
  });
}

/** 작성 중인 초안. 확정 전까지 홈에 영향을 주지 않는다 */
export async function getDraftPlan(goalId: number) {
  return prisma.plan.findFirst({
    where: { goalId, status: "DRAFT" },
    orderBy: { version: "desc" },
    include: {
      weeks: {
        orderBy: { weekNo: "asc" },
        include: {
          targets: { orderBy: { id: "asc" }, include: { material: true } },
        },
      },
    },
  });
}

/**
 * 시작일부터 시험일까지를 7일씩 끊어 주차를 만든다.
 * 마지막 주는 시험일에서 잘린다.
 */
export async function createDraftPlan(
  goalId: number,
  startDate: Date,
  endDate: Date,
) {
  const last = await prisma.plan.findFirst({
    where: { goalId },
    orderBy: { version: "desc" },
    select: { version: true },
  });

  const weeks: { weekNo: number; startDate: Date; endDate: Date }[] = [];
  let cursor = startDate;
  let n = 1;
  while (cursor <= endDate && n <= 104) {
    const weekEnd = addDays(cursor, 6);
    weeks.push({
      weekNo: n,
      startDate: cursor,
      endDate: weekEnd > endDate ? endDate : weekEnd,
    });
    cursor = addDays(cursor, 7);
    n += 1;
  }

  return prisma.plan.create({
    data: {
      goalId,
      version: (last?.version ?? 0) + 1,
      status: "DRAFT",
      source: "MANUAL",
      weeks: { create: weeks },
    },
  });
}

/** 확정. 기존 ACTIVE 는 ARCHIVED 로 내린다. 목표당 ACTIVE 는 하나뿐이다 */
export async function activatePlan(goalId: number, planId: number) {
  return prisma.$transaction(async (tx) => {
    const plan = await tx.plan.findFirst({ where: { id: planId, goalId } });
    if (!plan) return null;

    await tx.plan.updateMany({
      where: { goalId, status: "ACTIVE" },
      data: { status: "ARCHIVED" },
    });
    return tx.plan.update({
      where: { id: planId },
      data: { status: "ACTIVE", activatedAt: new Date() },
    });
  });
}

export async function updateWeekFocus(
  goalId: number,
  weekId: number,
  focus: string | null,
) {
  const w = await prisma.planWeek.findFirst({
    where: { id: weekId, plan: { goalId } },
    select: { id: true },
  });
  if (!w) return false;
  await prisma.planWeek.update({ where: { id: weekId }, data: { focus } });
  return true;
}

export async function addWeekTarget(
  goalId: number,
  planWeekId: number,
  data: {
    title: string;
    targetCount: number;
    unit: string | null;
    metricId: number | null;
    materialId: number | null;
  },
) {
  // 다른 목표의 주차나 축을 끼워 넣지 못하게 goalId 로 한 번 더 확인한다
  const w = await prisma.planWeek.findFirst({
    where: { id: planWeekId, plan: { goalId } },
    select: { id: true },
  });
  if (!w) return null;

  if (data.metricId != null) {
    const m = await prisma.metric.findFirst({
      where: { id: data.metricId, goalId },
      select: { id: true },
    });
    if (!m) return null;
  }

  if (data.materialId != null) {
    const mat = await prisma.material.findFirst({
      where: { id: data.materialId, goalId },
      select: { id: true },
    });
    if (!mat) return null;
  }

  return prisma.weekTarget.create({ data: { planWeekId, ...data } });
}

export async function deleteWeekTarget(goalId: number, id: number) {
  const r = await prisma.weekTarget.deleteMany({
    where: { id, planWeek: { plan: { goalId } } },
  });
  return r.count > 0;
}

/**
 * 주 목표를 그 주의 날짜 수로 균등 분배해 할 일을 만든다.
 * 나누어떨어지지 않는 나머지는 마지막 날에 붙인다.
 *
 * 이미 그 주에 만들어둔 할 일이 있으면 아무것도 하지 않는다.
 * "만들었는지"를 따로 저장하지 않고 할 일이 있는지로 판단한다.
 * 저장해두면 계획을 새 버전으로 만들었을 때 값이 비어 중복 생성된다.
 */
export async function distributeWeek(goalId: number, planWeekId: number) {
  const week = await prisma.planWeek.findFirst({
    where: { id: planWeekId, plan: { goalId } },
    include: { targets: { include: { material: true } } },
  });
  if (!week) return { ok: false as const, reason: "주차를 찾지 못했습니다." };
  if (week.targets.length === 0) {
    return { ok: false as const, reason: "이 주의 목표가 없습니다." };
  }

  const existing = await prisma.task.count({
    where: { goalId, date: { gte: week.startDate, lte: week.endDate } },
  });
  if (existing > 0) {
    return {
      ok: false as const,
      reason: `이 주에 이미 할 일 ${existing}건이 있습니다.`,
    };
  }

  const days: Date[] = [];
  for (
    let d = week.startDate;
    toDateOnlyISO(d) <= toDateOnlyISO(week.endDate);
    d = addDays(d, 1)
  ) {
    days.push(d);
  }

  const rows: {
    goalId: number;
    weekTargetId: number;
    metricId: number | null;
    date: Date;
    title: string;
    targetCount: number;
  }[] = [];

  for (const t of week.targets) {
    const base = Math.floor(t.targetCount / days.length);
    const rest = t.targetCount - base * days.length;
    days.forEach((d, i) => {
      const count = base + (i === days.length - 1 ? rest : 0);
      if (count <= 0) return;
      // 할 일만 보고도 무엇을 보고 하는지 알 수 있어야 실행이 된다
      const prefix = t.material ? `${t.material.name} · ` : "";
      rows.push({
        goalId,
        weekTargetId: t.id,
        metricId: t.metricId,
        date: d,
        title: `${prefix}${t.title} ${count}${t.unit ?? ""}`,
        targetCount: count,
      });
    });
  }

  if (rows.length === 0) {
    return { ok: false as const, reason: "분배할 양이 없습니다." };
  }

  await prisma.task.createMany({ data: rows });
  return { ok: true as const, created: rows.length };
}
