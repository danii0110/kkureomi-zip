/**
 * 월간 달력.
 *
 * 하루를 한 칸으로 줄이는 규칙은 기호가 아니라 색으로 표현한다.
 * 기호는 한 칸씩 읽어야 하지만 색은 한 달치가 통째로 보이고,
 * "2주차에 많이 밀렸구나"가 한눈에 들어오는 게 달력을 넣는 이유다.
 *
 * 상태(저장된 값)와 지났는지(계산되는 값)는 축이 다르다.
 * 채움은 상태가, 빨간 테두리는 지났는지가 정한다.
 */
type DayTask = {
  date: string;
  status: "TODO" | "PARTIAL" | "DONE" | "SKIPPED";
};

type Cell = {
  iso: string;
  day: number;
  state: "none" | "done" | "partial" | "todo" | "skipped";
  overdue: boolean;
  isToday: boolean;
  isExam: boolean;
};

function buildCells(
  year: number,
  month: number, // 0-11
  tasks: DayTask[],
  todayISO: string,
  examISO: string | null,
): Cell[] {
  const byDate = new Map<string, DayTask[]>();
  for (const t of tasks) {
    const arr = byDate.get(t.date) ?? [];
    arr.push(t);
    byDate.set(t.date, arr);
  }

  const first = new Date(Date.UTC(year, month, 1));
  const lead = first.getUTCDay(); // 일요일 시작
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const cells: Cell[] = [];
  for (let i = 0; i < lead; i++) {
    cells.push({
      iso: "",
      day: 0,
      state: "none",
      overdue: false,
      isToday: false,
      isExam: false,
    });
  }

  for (let d = 1; d <= last; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const list = byDate.get(iso) ?? [];

    let state: Cell["state"] = "none";
    if (list.length > 0) {
      const done = list.filter((t) => t.status === "DONE").length;
      const skipped = list.filter((t) => t.status === "SKIPPED").length;
      const partial = list.filter((t) => t.status === "PARTIAL").length;
      if (done === list.length) state = "done";
      else if (skipped === list.length) state = "skipped";
      else if (done > 0 || partial > 0) state = "partial";
      else state = "todo";
    }

    cells.push({
      iso,
      day: d,
      state,
      overdue: state === "todo" && iso < todayISO,
      isToday: iso === todayISO,
      isExam: examISO === iso,
    });
  }

  return cells;
}

const FILL: Record<Cell["state"], string> = {
  none: "",
  done: "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900",
  partial: "bg-neutral-300 dark:bg-neutral-600",
  todo: "border border-neutral-300 dark:border-neutral-700",
  skipped: "bg-neutral-100 text-neutral-400 dark:bg-neutral-800",
};

export function MonthCalendar({
  tasks,
  todayISO,
  examISO,
}: {
  tasks: DayTask[];
  todayISO: string;
  examISO: string | null;
}) {
  const [y, m] = todayISO.split("-").map(Number);
  const cells = buildCells(y, m - 1, tasks, todayISO, examISO);

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-[11px] text-neutral-400">
        {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((c, i) =>
          c.day === 0 ? (
            <span key={`b${i}`} />
          ) : (
            <span
              key={c.iso}
              title={c.isExam ? `${c.iso} 시험일` : c.iso}
              className={[
                "flex aspect-square items-center justify-center rounded text-xs tabular-nums",
                FILL[c.state],
                c.state === "none"
                  ? "text-neutral-300 dark:text-neutral-600"
                  : "",
                c.overdue ? "ring-1 ring-red-500" : "",
                c.isToday ? "font-semibold underline underline-offset-2" : "",
                c.isExam ? "ring-2 ring-neutral-900 dark:ring-neutral-100" : "",
              ].join(" ")}
            >
              {c.day}
            </span>
          ),
        )}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-500">
        <Legend className={FILL.done}>전부 완료</Legend>
        <Legend className={FILL.partial}>일부만</Legend>
        <Legend className={FILL.todo}>아직 안 함</Legend>
        <Legend className={FILL.skipped}>포기</Legend>
        <Legend className="ring-1 ring-red-500">지났는데 미완료</Legend>
      </ul>
    </div>
  );
}

function Legend({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`inline-block h-3 w-3 rounded ${className}`} />
      {children}
    </li>
  );
}
