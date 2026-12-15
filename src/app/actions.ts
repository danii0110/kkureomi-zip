"use server";

import { revalidatePath } from "next/cache";
import { getActiveGoal, updateGoalSettings } from "@/lib/db/goal";
import { createCheckpoint, deleteCheckpoint } from "@/lib/db/checkpoint";

export type SaveState = { error?: string; ok?: boolean };

/** 빈 문자열은 "입력 안 함"으로 보고 null 로 저장한다 */
function textOrNull(v: FormDataEntryValue | null): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}

export async function saveGoalSettings(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const goal = await getActiveGoal();
  if (!goal) return { error: "목표를 찾지 못했습니다." };

  // 시험일: input[type=date] 는 YYYY-MM-DD 를 준다.
  // @db.Date 로 저장하므로 UTC 자정으로 만들어야 날짜가 밀리지 않는다.
  const rawDate = textOrNull(formData.get("targetDate"));
  let targetDate: Date | null = null;
  if (rawDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      return { error: "시험일 형식이 올바르지 않습니다." };
    }
    targetDate = new Date(`${rawDate}T00:00:00Z`);
    if (Number.isNaN(targetDate.getTime())) {
      return { error: "시험일이 올바르지 않습니다." };
    }
  }

  const rawValue = textOrNull(formData.get("targetValue"));
  let targetValue: number | null = null;
  if (rawValue) {
    const n = Number(rawValue);
    if (!Number.isInteger(n) || n < 0) {
      return { error: "목표 점수는 0 이상의 정수여야 합니다." };
    }
    if (goal.maxValue != null && n > goal.maxValue) {
      return { error: `목표 점수가 만점(${goal.maxValue})보다 큽니다.` };
    }
    targetValue = n;
  }

  await updateGoalSettings(goal.id, {
    targetDate,
    targetValue,
    scope: textOrNull(formData.get("scope")),
    resources: textOrNull(formData.get("resources")),
    experience: textOrNull(formData.get("experience")),
  });

  revalidatePath("/");
  return { ok: true };
}

/* ───────────────── 측정 기록 ───────────────── */

export async function addCheckpoint(
  _prev: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const goal = await getActiveGoal();
  if (!goal) return { error: "목표를 찾지 못했습니다." };

  const rawDate = textOrNull(formData.get("takenAt"));
  if (!rawDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return { error: "측정한 날짜를 입력하세요." };
  }
  const takenAt = new Date(`${rawDate}T00:00:00Z`);
  if (Number.isNaN(takenAt.getTime())) {
    return { error: "날짜가 올바르지 않습니다." };
  }

  const type = formData.get("type") === "REAL" ? "REAL" : "MOCK";

  // 축별 점수. 하나도 안 넣었으면 기록할 게 없다
  const values: { metricId: number; value: number }[] = [];
  for (const m of goal.metrics) {
    const raw = textOrNull(formData.get(`metric_${m.id}`));
    if (raw === null) continue;

    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0) {
      return { error: `${m.name} 점수는 0 이상의 정수여야 합니다.` };
    }
    if (m.maxValue != null && n > m.maxValue) {
      return { error: `${m.name} 점수가 만점(${m.maxValue})보다 큽니다.` };
    }
    values.push({ metricId: m.id, value: n });
  }

  if (values.length === 0) {
    return { error: "점수를 하나 이상 입력하세요." };
  }

  await createCheckpoint({
    goalId: goal.id,
    type,
    takenAt,
    note: textOrNull(formData.get("note")),
    values,
  });

  revalidatePath("/");
  revalidatePath("/record");
  return { ok: true };
}

export async function removeCheckpoint(formData: FormData): Promise<void> {
  const goal = await getActiveGoal();
  if (!goal) return;

  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;

  await deleteCheckpoint(goal.id, id);
  revalidatePath("/");
  revalidatePath("/record");
}
