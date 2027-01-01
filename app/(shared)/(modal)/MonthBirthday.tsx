"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getBirthdays, BirthdayStudent, BirthdayTeacher } from "../(api)/birth";
import { queryKeys } from "../(api)/queryKeys";

interface MonthBirthdayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialMonth?: number;
}

interface DayGroup {
  day: number;
  students: BirthdayStudent[];
  teachers: BirthdayTeacher[];
}

type PersonFilter = "all" | "students" | "teachers";

const FILTERS: { value: PersonFilter; label: string }[] = [
  { value: "all", label: "전체" },
  { value: "students", label: "학생" },
  { value: "teachers", label: "선생님" },
];

const EMPTY_SUBJECT: Record<PersonFilter, string> = {
  all: "사람이",
  students: "학생이",
  teachers: "선생님이",
};

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

export default function MonthBirthday({ open, onOpenChange, initialMonth }: MonthBirthdayProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => initialMonth ?? new Date().getMonth() + 1);

  const [filter, setFilter] = useState<PersonFilter>("all");

  useEffect(() => {
    if (open) setFilter("all");
    if (open && initialMonth != null) {
      setSelectedMonth(initialMonth);
    } else if (open) {
      setSelectedMonth(new Date().getMonth() + 1);
    }
  }, [open, initialMonth]);

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.birthdays(selectedMonth),
    queryFn: () => getBirthdays(selectedMonth),
    enabled: open,
  });

  const dayGroups = useMemo<DayGroup[]>(() => {
    if (!data) return [];
    const map = new Map<number, DayGroup>();
    if (filter !== "teachers") data.students.forEach((s) => {
      const day = s.birth[2];
      if (!map.has(day)) map.set(day, { day, students: [], teachers: [] });
      map.get(day)!.students.push(s);
    });
    if (filter !== "students") data.teachers.forEach((t) => {
      const day = t.birth[2];
      if (!map.has(day)) map.set(day, { day, students: [], teachers: [] });
      map.get(day)!.teachers.push(t);
    });
    return Array.from(map.values()).sort((a, b) => a.day - b.day);
  }, [data, filter]);

  const studentCount = data?.students.length ?? 0;
  const teacherCount = data?.teachers.length ?? 0;
  const counts: Record<PersonFilter, number> = {
    all: studentCount + teacherCount,
    students: studentCount,
    teachers: teacherCount,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex flex-col gap-0 overflow-hidden sm:max-h-[85vh] sm:max-w-[460px] sm:p-0">
        <div className="shrink-0 border-b border-gray-200 pb-4 dark:border-gray-700 sm:p-6 sm:pb-4">
          <DialogTitle className="flex items-baseline gap-2">
            {selectedMonth}월 생일
            {!isLoading && <span className="text-sm font-normal tabular-nums text-gray-500 dark:text-gray-400">{counts[filter]}명</span>}
          </DialogTitle>
          <div className="mt-4 grid grid-cols-6 gap-1">
            {MONTHS.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={selectedMonth === m}
                onClick={() => setSelectedMonth(m)}
                className={`h-9 rounded-lg text-sm font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                  selectedMonth === m
                    ? "bg-brand-soft text-brand-text"
                    : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800"
                }`}
              >
                {m}월
              </button>
            ))}
          </div>
          <div role="group" aria-label="생일 명단 구분" className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
            {FILTERS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
                className={`h-10 rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                  filter === value
                    ? "bg-white text-brand-text shadow-sm dark:bg-gray-900"
                    : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                }`}
              >
                {label}
                {!isLoading && <span className="ml-1 tabular-nums">{counts[value]}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="scrollbar-transparent-track min-h-0 flex-1 overflow-y-auto sm:px-6">
          {isLoading || dayGroups.length === 0 ? (
            <p role="status" className="py-16 text-center text-sm text-gray-500 dark:text-gray-400">
              {isLoading ? "생일을 불러오고 있습니다." : `${selectedMonth}월에 생일인 ${EMPTY_SUBJECT[filter]} 없습니다`}
            </p>
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
              {dayGroups.map((group) => (
                <li key={group.day} className="flex gap-4 py-3 text-sm">
                  <span className="w-10 shrink-0 tabular-nums leading-7 text-gray-500 dark:text-gray-400">{group.day}일</span>
                  <ul className="min-w-0 flex-1">
                    {[
                      ...group.students.map((s) => ({ key: `s-${s.id}`, name: s.name, label: s.className })),
                      ...group.teachers.map((t) => ({ key: `t-${t.id}`, name: t.name, label: "선생님" })),
                    ].map((person) => (
                      <li key={person.key} className="flex justify-between gap-4 leading-7">
                        <span className="font-medium text-foreground">{person.name}</span>
                        <span className="text-right text-gray-500 dark:text-gray-400">{person.label}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
