import { eachDayOfInterval, parseISO, isValid, isWeekend, startOfWeek, addDays, format } from "date-fns";

export function daysInRange(start: string, end: string, includeWeekends: boolean): Date[] {
  if (!start || !end) return [];
  const s = parseISO(start); const e = parseISO(end);
  if (!isValid(s) || !isValid(e) || e < s) return [];
  const all = eachDayOfInterval({ start: s, end: e });
  return includeWeekends ? all : all.filter((d) => !isWeekend(d));
}

export type GridCell = { date: Date; key: string; inRange: boolean };
export type GridWeek = { cells: GridCell[]; label: string; index: number };

export function buildWeekGrid(start: string, end: string, includeWeekends: boolean): { weeks: GridWeek[]; rows: string[] } {
  const s = parseISO(start); const e = parseISO(end);
  if (!isValid(s) || !isValid(e) || e < s) return { weeks: [], rows: [] };
  const rowCount = includeWeekends ? 7 : 5;
  const firstMonday = startOfWeek(s, { weekStartsOn: 1 });
  const lastMonday = startOfWeek(e, { weekStartsOn: 1 });
  const inRange = new Set(eachDayOfInterval({ start: s, end: e }).map((d) => format(d, "yyyy-MM-dd")));
  const weeks: GridWeek[] = [];
  let weekStart = firstMonday; let idx = 0;
  while (weekStart <= lastMonday) {
    const cells: GridCell[] = [];
    for (let i = 0; i < rowCount; i++) {
      const day = addDays(weekStart, i);
      const key = format(day, "yyyy-MM-dd");
      cells.push({ date: day, key, inRange: inRange.has(key) });
    }
    if (cells.some((c) => c.inRange)) {
      const firstIn = cells.find((c) => c.inRange)!;
      const lastIn = [...cells].reverse().find((c) => c.inRange)!;
      weeks.push({ cells, index: idx, label: `${format(firstIn.date, "MMM d")} – ${format(lastIn.date, "MMM d")}` });
      idx++;
    }
    weekStart = addDays(weekStart, 7);
  }
  const rows = includeWeekends ? ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] : ["Mon","Tue","Wed","Thu","Fri"];
  return { weeks, rows };
}