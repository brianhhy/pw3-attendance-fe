"use client";

import { useMemo, useState } from "react";
import useStatisticStore, { type GradeData } from "../../../(shared)/(store)/statisticStore";
import AttendanceTrendChart, { type AttendancePoint } from "./AttendanceTrendChart";
import { toSundayLabels } from "./dateLabel";

const WEEKS_SHOWN = 8;

type GradeKey = "MIDDLE-1" | "MIDDLE-2" | "MIDDLE-3" | "HIGH-1" | "HIGH-2" | "HIGH-3";

const GRADE_ITEMS: Array<{ key: GradeKey; schoolType: "MIDDLE" | "HIGH"; label: string; fullLabel: string }> = [
  { key: "MIDDLE-1", schoolType: "MIDDLE", label: "중1", fullLabel: "중학교 1학년" },
  { key: "MIDDLE-2", schoolType: "MIDDLE", label: "중2", fullLabel: "중학교 2학년" },
  { key: "MIDDLE-3", schoolType: "MIDDLE", label: "중3", fullLabel: "중학교 3학년" },
  { key: "HIGH-1", schoolType: "HIGH", label: "고1", fullLabel: "고등학교 1학년" },
  { key: "HIGH-2", schoolType: "HIGH", label: "고2", fullLabel: "고등학교 2학년" },
  { key: "HIGH-3", schoolType: "HIGH", label: "고3", fullLabel: "고등학교 3학년" },
];

function gradeKeyOf(g: GradeData): GradeKey | null {
  const schoolType = String(g.schoolType).toUpperCase();
  if ((schoolType === "MIDDLE" || schoolType === "HIGH") && (g.grade === 1 || g.grade === 2 || g.grade === 3)) {
    return `${schoolType}-${g.grade}` as GradeKey;
  }
  return null;
}

export default function GradeAttendance() {
  const { gradeSundayStats, isLoading } = useStatisticStore();
  const [picked, setPicked] = useState<GradeKey | null>(null);

  const byKey = useMemo(() => {
    const map = new Map<GradeKey, GradeData>();
    gradeSundayStats.forEach((g) => {
      const key = gradeKeyOf(g);
      if (key) map.set(key, g);
    });
    return map;
  }, [gradeSundayStats]);

  const tileStats = useMemo(() => {
    const result = new Map<GradeKey, { total: number; rate: number }>();
    GRADE_ITEMS.forEach((item) => {
      const g = byKey.get(item.key);
      if (!g || g.sundayStats.length === 0) {
        result.set(item.key, { total: 0, rate: 0 });
        return;
      }
      const sorted = [...g.sundayStats].sort((a, b) => {
        const [ay, am, ad] = a.sunday;
        const [by, bm, bd] = b.sunday;
        return ay - by || am - bm || ad - bd;
      });
      const latest = sorted[sorted.length - 1];
      const recent5 = sorted.slice(-5);
      const avgRate = Math.round(recent5.reduce((sum, s) => sum + s.attendanceRate, 0) / recent5.length);
      result.set(item.key, { total: latest.totalCount, rate: avgRate });
    });
    return result;
  }, [byKey]);

  // 고른 학년이 없으면 기록이 있는 첫 학년을 보여준다.
  const activeKey = picked ?? GRADE_ITEMS.find((item) => byKey.get(item.key)?.sundayStats.length)?.key ?? null;
  const activeItem = GRADE_ITEMS.find((item) => item.key === activeKey) ?? null;

  const activePoints: AttendancePoint[] = useMemo(() => {
    if (!activeKey) return [];
    const g = byKey.get(activeKey);
    if (!g) return [];
    return [...g.sundayStats]
      .sort((a, b) => {
        const [ay, am, ad] = a.sunday;
        const [by, bm, bd] = b.sunday;
        return ay - by || am - bm || ad - bd;
      })
      .slice(-WEEKS_SHOWN)
      .map((s) => ({
        ...toSundayLabels(s.sunday),
        attended: s.attendedCount,
        total: s.totalCount,
      }));
  }, [activeKey, byKey]);

  return (
    <div className="w-full h-full min-w-0 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900 sm:p-6">
      <div className="mb-4">
        <h2 className="font-semibold text-foreground">학년별 통계</h2>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center text-sm text-gray-500 dark:text-gray-400">불러오는 중...</div>
      ) : (
        <div className="flex flex-col gap-8 lg:flex-row">
          <div className="lg:w-72 lg:shrink-0">
            <div className="grid grid-cols-[1fr_4rem_5rem] px-3 pb-2 text-xs text-gray-500 dark:text-gray-400">
              <span>학년</span>
              <span className="text-right">전체</span>
              <span className="text-right" title="최근 5주 평균">평균 출석률</span>
            </div>
            {GRADE_ITEMS.map((item) => {
              const stats = tileStats.get(item.key) ?? { total: 0, rate: 0 };
              const isActive = activeKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setPicked(item.key)}
                  className={`grid h-10 w-full grid-cols-[1fr_4rem_5rem] items-center rounded-lg px-3 text-left text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                    isActive ? "bg-brand-soft text-brand-text" : "text-foreground hover:bg-gray-50 dark:hover:bg-gray-800"
                  }`}
                >
                  <span className="font-medium">{item.fullLabel}</span>
                  <span className={`text-right ${isActive ? "" : "text-gray-500 dark:text-gray-400"}`}>{stats.total}명</span>
                  <span className="text-right font-medium">{stats.rate}%</span>
                </button>
              );
            })}
          </div>

          <div className="flex h-60 min-w-0 flex-col lg:h-auto lg:flex-1">
            {activeItem && <h3 className="mb-2 text-sm text-gray-500 dark:text-gray-400">{activeItem.fullLabel} 출석 추이</h3>}
            <div className="min-h-0 flex-1">
              <AttendanceTrendChart points={activePoints} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
