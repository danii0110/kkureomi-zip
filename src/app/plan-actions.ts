"use server";

import { revalidatePath } from "next/cache";
import { getActiveGoal } from "@/lib/db/goal";
import {
  activatePlan,
  addWeekTarget,
  createDraftPlan,
  deleteWeekTarget,
  distributeWeek,
  getDraftPlan,
  updateWeekFocus,
} from "@/lib/db/plan";
import { setTaskStatus } from "@/lib/db/task";
import { addMaterial, deleteMaterial } from "@/lib/db/material";
import { fromISODate, toLocalISODate } from "@/lib/date";

export type ActionState = { error?: string; ok?: boolean; message?: string };

function text(v: FormDataEntryValue | null): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}

function refresh() {
  revalidatePath("/");
  revalidatePath("/plan");
}

/** 오늘부터 시험일까지 주차를 끊어 초안을 만든다 */
export async function createPlan(): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal?.targetDate) return;

  const existing = await getDraftPlan(goal.id);
  if (existing) return;

  const today = fromISODate(toLocalISODate(new Date()));
  const start = today < goal.targetDate ? today : goal.targetDate;
  await createDraftPlan(goal.id, start, goal.targetDate);
  refresh();
}

export async function confirmPlan(formData: FormData): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal) return;
  const planId = Number(formData.get("planId"));
  if (!Number.isInteger(planId)) return;
  await activatePlan(goal.id, planId);
  refresh();
}

export async function saveWeekFocus(formData: FormData): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal) return;
  const weekId = Number(formData.get("weekId"));
  if (!Number.isInteger(weekId)) return;
  await updateWeekFocus(goal.id, weekId, text(formData.get("focus")));
  refresh();
}

export async function createWeekTarget(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const goal = await getActiveGoal();
  if (!goal) return { error: "목표를 찾지 못했습니다." };

  const planWeekId = Number(formData.get("planWeekId"));
  if (!Number.isInteger(planWeekId))
    return { error: "주차가 올바르지 않습니다." };

  const title = text(formData.get("title"));
  if (!title) return { error: "무엇을 할지 적어주세요." };

  const rawCount = text(formData.get("targetCount"));
  const count = Number(rawCount);
  if (!rawCount || !Number.isInteger(count) || count <= 0) {
    return { error: "수량은 1 이상의 정수여야 합니다." };
  }

  const rawMetric = text(formData.get("metricId"));
  const metricId = rawMetric ? Number(rawMetric) : null;
  if (metricId != null && !goal.metrics.some((m) => m.id === metricId)) {
    return { error: "이 목표의 축이 아닙니다." };
  }

  const rawMaterial = text(formData.get("materialId"));
  const materialId = rawMaterial ? Number(rawMaterial) : null;

  const created = await addWeekTarget(goal.id, planWeekId, {
    title,
    targetCount: count,
    unit: text(formData.get("unit")),
    metricId,
    materialId,
  });
  if (!created) return { error: "저장하지 못했습니다." };

  refresh();
  return { ok: true };
}

export async function removeWeekTarget(formData: FormData): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await deleteWeekTarget(goal.id, id);
  refresh();
}

export async function distribute(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const goal = await getActiveGoal();
  if (!goal) return { error: "목표를 찾지 못했습니다." };

  const weekId = Number(formData.get("weekId"));
  if (!Number.isInteger(weekId)) return { error: "주차가 올바르지 않습니다." };

  const r = await distributeWeek(goal.id, weekId);
  if (!r.ok) return { error: r.reason };

  refresh();
  return { ok: true, message: `할 일 ${r.created}건을 만들었습니다.` };
}

/** 체크. 같은 상태를 다시 누르면 TODO 로 되돌린다 */
export async function toggleTask(formData: FormData): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal) return;

  const id = Number(formData.get("id"));
  const next = String(formData.get("status"));
  const current = String(formData.get("current"));
  if (!Number.isInteger(id)) return;
  if (!["TODO", "PARTIAL", "DONE", "SKIPPED"].includes(next)) return;

  const target = next === current ? "TODO" : next;
  const rawDone = text(formData.get("doneCount"));
  const doneCount =
    target === "PARTIAL" && rawDone && Number.isInteger(Number(rawDone))
      ? Number(rawDone)
      : null;

  await setTaskStatus(
    goal.id,
    id,
    target as "TODO" | "PARTIAL" | "DONE" | "SKIPPED",
    doneCount,
  );
  refresh();
}

/* ───────────────── 교재 ───────────────── */

export async function createMaterial(formData: FormData): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal) return;
  const name = text(formData.get("name"));
  if (!name) return;
  await addMaterial(goal.id, name);
  refresh();
}

export async function removeMaterial(formData: FormData): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal) return;
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  await deleteMaterial(goal.id, id);
  refresh();
}
