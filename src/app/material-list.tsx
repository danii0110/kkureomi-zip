import { createMaterial, removeMaterial } from "./plan-actions";

/**
 * 교재 목록.
 *
 * 자유 텍스트 한 칸이던 것을 행으로 뺐다. 주 목표를 만들 때 여기서 골라야
 * 분배된 할 일에 "무엇을 보고 하는지"가 붙는다. 그게 없으면 "단어 42개" 만
 * 남아서 실행이 안 된다.
 */
export function MaterialList({
  materials,
}: {
  materials: { id: number; name: string }[];
}) {
  return (
    <div>
      {materials.length > 0 ? (
        <ul className="mb-3 flex flex-wrap gap-2">
          {materials.map((m) => (
            <li
              key={m.id}
              className="flex items-center gap-1.5 rounded-md border border-neutral-200 py-1 pr-1 pl-2.5 text-sm dark:border-neutral-800"
            >
              {m.name}
              <form action={removeMaterial}>
                <input type="hidden" name="id" value={m.id} />
                <button
                  type="submit"
                  aria-label={`${m.name} 삭제`}
                  className="px-1 text-neutral-400 transition hover:text-red-600 dark:hover:text-red-400"
                >
                  ×
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-3 text-sm text-neutral-400">
          아직 없습니다. 교재를 넣어두면 주 목표를 만들 때 고를 수 있습니다.
        </p>
      )}

      <form action={createMaterial} className="flex gap-2">
        <input
          name="name"
          placeholder="기출 5회 RC"
          className="flex-1 rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:border-neutral-300"
        />
        <button
          type="submit"
          className="rounded-md border border-neutral-300 px-3 text-sm transition hover:border-neutral-900 dark:border-neutral-700 dark:hover:border-neutral-300"
        >
          추가
        </button>
      </form>
    </div>
  );
}
