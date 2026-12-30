"use client";

import { useEffect, useMemo } from "react";
import useAttendanceStore from "../../../(shared)/(store)/attendanceStore";
import useStatisticStore from "../../../(shared)/(store)/statisticStore";
import AttendanceTrendChart, { type AttendancePoint } from "./AttendanceTrendChart";
import { toSundayLabels } from "./dateLabel";

const WEEKS_SHOWN = 8;

export default function OverallAttendance() {
  const { students, getStudents } = useAttendanceStore();
  const { sundaySummary, isLoading } = useStatisticStore();

  useEffect(() => {
    getStudents();
  }, [getStudents]);

  const sorted = useMemo(
    () =>
      [...sundaySummary].sort((a, b) => {
        const [ay, am, ad] = a.attendanceDate;
        const [by, bm, bd] = b.attendanceDate;
        return ay - by || am - bm || ad - bd;
      }),
    [sundaySummary]
  );

  const points: AttendancePoint[] = useMemo(
    () =>
      sorted.slice(-WEEKS_SHOWN).map((item) => ({
        ...toSundayLabels(item.attendanceDate),
        attended: Number(item.attendedCount) || 0,
        total: Number(item.totalCount) || 0,
      })),
    [sorted]
  );

  const latest = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const previous = sorted.length > 1 ? sorted[sorted.length - 2] : null;

  const totalStudents = students.length;
  const lastSundayRate = latest && latest.totalCount > 0 ? Math.round((latest.attendedCount / latest.totalCount) * 100) : 0;
  const previousRate =
    previous && previous.totalCount > 0 ? Math.round((previous.attendedCount / previous.totalCount) * 100) : null;
  const rateDelta = previousRate !== null ? lastSundayRate - previousRate : null;

  return (
    <div className="w-full h-full min-w-0 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 sm:p-6">
      <div className="mb-4">
        <h2 className="font-semibold text-foreground">전체 출석 현황</h2>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center text-sm text-gray-500 dark:text-gray-400">불러오는 중...</div>
      ) : (
        <>
          <dl className="mb-6 flex flex-wrap items-end gap-x-10 gap-y-4 tabular-nums">
            <div>
              <dt className="text-sm text-gray-500 dark:text-gray-400">최근 주일 출석률</dt>
              <dd className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-foreground">{lastSundayRate}%</span>
                {rateDelta !== null && (
                  <span className={`text-sm ${rateDelta > 0 ? "text-emerald-700 dark:text-emerald-400" : rateDelta < 0 ? "text-red-600 dark:text-red-400" : "text-gray-500 dark:text-gray-400"}`}>
                    직전 주일보다 {rateDelta > 0 ? "+" : ""}{rateDelta}%p
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500 dark:text-gray-400">출석</dt>
              <dd className="mt-1 text-lg text-gray-500 dark:text-gray-400">
                <strong className="font-semibold text-foreground">{latest?.attendedCount ?? 0}</strong>/{latest?.totalCount ?? 0}명
              </dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500 dark:text-gray-400">전체 학생</dt>
              <dd className="mt-1 text-lg text-gray-500 dark:text-gray-400">{totalStudents}명</dd>
            </div>
          </dl>
          <div className="h-56 w-full min-w-0 sm:h-72">
            <AttendanceTrendChart points={points} />
          </div>
        </>
      )}
    </div>
  );
}
