/**
 * 날짜 계산.
 *
 * targetDate 는 @db.Date 라 시각이 없다. 그런데 JS Date 로 읽으면
 * 그 날짜의 UTC 자정이 들어온다. 로컬 자정과 비교하면 KST 기준으로 하루가 어긋난다.
 * 그래서 비교는 항상 "연-월-일 문자열"로 환산한 뒤에 한다.
 */

/** 로컬 시간대 기준 YYYY-MM-DD */
export function toLocalISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** @db.Date 로 읽어온 값의 YYYY-MM-DD. UTC 로 읽어야 날짜가 안 밀린다 */
export function toDateOnlyISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** 오늘부터 대상일까지 남은 일수. 오늘이면 0, 지났으면 음수 */
export function daysUntil(target: Date, today = new Date()): number {
  const t = Date.parse(`${toDateOnlyISO(target)}T00:00:00Z`);
  const n = Date.parse(`${toLocalISODate(today)}T00:00:00Z`);
  return Math.round((t - n) / 86_400_000);
}

/** D-14, D-DAY, D+3 */
export function formatDday(days: number): string {
  if (days === 0) return "D-DAY";
  return days > 0 ? `D-${days}` : `D+${-days}`;
}

/** UTC 기준으로 n일 더한다. @db.Date 값은 UTC 자정이라 이쪽으로 움직여야 안 밀린다 */
export function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}

/** "YYYY-MM-DD" → UTC 자정 Date. @db.Date 에 넣을 값 */
export function fromISODate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}
