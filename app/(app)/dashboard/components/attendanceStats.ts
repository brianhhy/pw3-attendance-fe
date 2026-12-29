export type AttendanceStatus = "ATTEND" | "LATE" | "ABSENT" | "OTHER" | null;

export function countAttendance(statuses: AttendanceStatus[]) {
  const counts = { ATTEND: 0, LATE: 0, ABSENT: 0, OTHER: 0, unrecorded: 0 };
  for (const status of statuses) counts[status ?? "unrecorded"]++;

  // 지각도 온 사람이므로 출석률에 포함한다.
  const present = counts.ATTEND + counts.LATE;
  const rate = statuses.length ? Math.round((present / statuses.length) * 1000) / 10 : 0;
  return { ...counts, rate };
}
