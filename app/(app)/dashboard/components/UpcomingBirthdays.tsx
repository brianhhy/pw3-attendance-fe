"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { getBirthdays, type BirthdayResponse } from "@/app/(shared)/(api)/birth";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import SpotlightCard from "@/app/(shared)/(components)/SpotlightCard";

const MonthBirthday = dynamic(() => import("@/app/(shared)/(modal)/MonthBirthday"), { ssr: false });

type Group = "students" | "teachers";

interface BirthdayEntry {
  id: number;
  name: string;
  label: string;
  day: number;
  month: number;
}

const toEntries = (data: BirthdayResponse, month: number, group: Group): BirthdayEntry[] =>
  (group === "students"
    ? data.students.map((s) => ({ id: s.id, name: s.name, label: s.className, day: s.birth[2], month }))
    : data.teachers.map((t) => ({ id: t.id, name: t.name, label: "선생님", day: t.birth[2], month }))
  ).sort((a, b) => a.day - b.day);

export default function UpcomingBirthdays() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <BirthdayCard title="학생" group="students" onShowAll={() => setIsModalOpen(true)} />
        <BirthdayCard title="선생님" group="teachers" onShowAll={() => setIsModalOpen(true)} />
      </div>

      <MonthBirthday open={isModalOpen} onOpenChange={setIsModalOpen} initialMonth={new Date().getMonth() + 1} />
    </>
  );
}

// 이번 달에 남은 생일을 최대 3명 보여준다. 없으면 다음 달 생일을 보여준다.
function BirthdayCard({ title, group, onShowAll }: { title: string; group: Group; onShowAll: () => void }) {
  const today = new Date();
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();
  const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;

  const { data: currentData, isLoading: isCurrentLoading } = useQuery({
    queryKey: queryKeys.birthdays(currentMonth),
    queryFn: () => getBirthdays(currentMonth),
  });
  const upcoming = currentData
    ? toEntries(currentData, currentMonth, group).filter((e) => e.day >= currentDay)
    : [];

  const { data: nextData, isLoading: isNextLoading } = useQuery({
    queryKey: queryKeys.birthdays(nextMonth),
    queryFn: () => getBirthdays(nextMonth),
    enabled: !!currentData && upcoming.length === 0,
  });
  const next = nextData ? toEntries(nextData, nextMonth, group) : [];
  const entries = (upcoming.length > 0 ? upcoming : next).slice(0, 3);
  const isLoading = isCurrentLoading || (upcoming.length === 0 && isNextLoading);

  const formatDate = (month: number, day: number) => {
    const t = new Date();
    if (month === t.getMonth() + 1 && day === t.getDate()) return "오늘";
    if (month === t.getMonth() + 1 && day === t.getDate() + 1) return "내일";
    return `${month}월 ${day}일`;
  };

  return (
    <SpotlightCard className="min-w-0 p-6" spotlightColor="rgba(44, 121, 255, 0.15)">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="whitespace-nowrap text-lg font-bold text-gray-800 dark:text-gray-100">🎂 {title} 생일</h2>
        <button
          type="button"
          aria-label="생일 모두 보기"
          onClick={onShowAll}
          className="px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors whitespace-nowrap"
        >
          모두 보기
        </button>
      </div>
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 animate-pulse">
              <div className="flex-1 flex flex-col gap-1.5">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-full w-24" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full w-16" />
              </div>
              <div className="h-6 w-14 bg-gray-200 dark:bg-gray-700 rounded-full" />
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">다가오는 {title} 생일이 없습니다</p>
      ) : (
        <div className="flex flex-col gap-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <p className="font-bold text-gray-800 dark:text-gray-100">{entry.name}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">{entry.label}</p>
              </div>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full whitespace-nowrap">
                {formatDate(entry.month, entry.day)}
              </span>
            </div>
          ))}
        </div>
      )}
    </SpotlightCard>
  );
}
