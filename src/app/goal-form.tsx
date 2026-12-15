"use client";

import { useActionState } from "react";
import { saveGoalSettings, type SaveState } from "./actions";

type Props = {
  defaults: {
    name: string;
    targetDate: string;
    targetValue: string;
    scope: string;
    experience: string;
  };
  maxValue: number | null;
};

const field =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm " +
  "outline-none transition focus:border-neutral-900 " +
  "dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-neutral-300";

const label = "mb-1.5 block text-sm font-medium";
const hint = "mt-1 text-xs text-neutral-500 dark:text-neutral-400";

export function GoalForm({ defaults, maxValue }: Props) {
  const [state, action, pending] = useActionState<SaveState, FormData>(
    saveGoalSettings,
    {},
  );

  return (
    <form action={action} className="space-y-5">
      <div>
        <label className={label} htmlFor="name">
          시험 이름
        </label>
        <input
          className={field}
          id="name"
          name="name"
          defaultValue={defaults.name}
          required
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="targetDate">
            시험일
          </label>
          <input
            className={field}
            id="targetDate"
            name="targetDate"
            type="date"
            defaultValue={defaults.targetDate}
          />
          <p className={hint}>아직 안 정했으면 비워둬도 됩니다.</p>
        </div>

        <div>
          <label className={label} htmlFor="targetValue">
            목표 점수
          </label>
          <input
            className={field}
            id="targetValue"
            name="targetValue"
            type="number"
            inputMode="numeric"
            min={0}
            max={maxValue ?? undefined}
            defaultValue={defaults.targetValue}
            placeholder={maxValue ? `0 ~ ${maxValue}` : ""}
          />
        </div>
      </div>

      <div>
        <label className={label} htmlFor="scope">
          공부 범위
        </label>
        <input
          className={field}
          id="scope"
          name="scope"
          defaultValue={defaults.scope}
          placeholder="Part 5·6 집중, LC는 Part 3만"
        />
        <p className={hint}>
          교재가 아니라 <strong>어디에 집중할지</strong>를 적습니다. 교재는 아래
          목록에서 따로 관리합니다.
        </p>
      </div>

      <div>
        <label className={label} htmlFor="experience">
          계획에 참고할 점
        </label>
        <textarea
          className={field}
          id="experience"
          name="experience"
          rows={3}
          defaultValue={defaults.experience}
          placeholder="Part 7에서 늘 시간이 모자람&#10;작년에 850, 그 뒤로 손 놓음"
        />
        <p className={hint}>
          점수만 봐서는 모르는 것을 적어주세요. 약한 파트, 지난 응시 경험 등.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
        >
          {pending ? "저장 중" : "저장"}
        </button>

        {state.error && (
          <span className="text-sm text-red-600 dark:text-red-400">
            {state.error}
          </span>
        )}
        {state.ok && !state.error && (
          <span className="text-sm text-neutral-500">저장했습니다.</span>
        )}
      </div>
    </form>
  );
}
