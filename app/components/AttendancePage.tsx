"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Moon, RotateCcw, Sun } from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import logo from "@/public/images/logo.png";
import useThemeStore from "@/app/(shared)/(store)/themeStore";
import useAttendanceStore from "@/app/(shared)/(store)/attendanceStore";
import { getAttendanceSunday, getSchoolYear } from "@/app/(shared)/utils/dateUtil";
import AttendanceBoard from "@/components/attendance/AttendanceBoard";
import AttendanceDate from "@/components/attendance/AttendanceDate";
import AttendanceHeading from "@/components/attendance/AttendanceHeading";
import theme from "@/components/attendance/theme.module.css";
import { sample, teachers, type Sample } from "./sample";
import styles from "./page.module.css";
import type { Mark } from "@/components/attendance/rosterData";
import type { View } from "@/components/attendance/views";
import ViewPicker from "./ViewPicker";

const LiveAttendance = dynamic(() => import("@/components/attendance/LiveAttendance"), { ssr: false });

const studentStatus = { ATTEND: "attended", LATE: "late", ABSENT: "absent", OTHER: "other" } as const;

interface Props {
  live: boolean;
  today: string;
  initialView: View;
  embedded?: boolean;
}

export default function AttendancePage({ live, today, initialView, embedded }: Props) {
  const [view, setView] = useState(initialView);
  const { isDark, syncTheme, toggleTheme } = useThemeStore();
  const selectedDate = useAttendanceStore((state) => state.selectedDate);
  const setSelectedDate = useAttendanceStore((state) => state.setSelectedDate);
  const thisSunday = getAttendanceSunday(today);
  const [sampleDate, setSampleDate] = useState(thisSunday);
  const [samples, setSamples] = useState<Record<string, Sample>>({});
  const [resetKey, setResetKey] = useState(0);
  const date = live ? selectedDate : sampleDate;
  const setDate = live ? setSelectedDate : setSampleDate;
  const data = samples[date] ?? sample;

  const datePicker = useMemo(() => <AttendanceDate date={date} onChange={setDate} />, [date, setDate]);

  useEffect(() => { syncTheme(); }, [syncTheme]);

  function selectView(next: View) {
    setView(next);
    const url = new URL(window.location.href);
    url.searchParams.set("view", next);
    window.history.replaceState(null, "", url);
  }

  const updateSample = useCallback((update: (current: Sample) => Sample) => {
    setSamples((prev) => ({ ...prev, [date]: update(prev[date] ?? sample) }));
  }, [date]);
  const markStudent = useCallback(async (id: number, status: Mark) =>
    updateSample((current) => ({
      ...current,
      classes: current.classes.map((room) => ({
        ...room,
        students: room.students.map((student) =>
          student.id === id
            ? { ...student, status: studentStatus[status] }
            : student
        ),
      })),
    })), [updateSample]);
  const markTeacher = useCallback(async (id: number, status: Mark) =>
    updateSample((current) => ({
      ...current, statuses: { ...current.statuses, [id]: { status } },
    })), [updateSample]);

  return (
    <div className={`${theme.theme} ${styles.page}`} lang="ko" data-view={view} data-embedded={embedded}>
      {!embedded && <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.brand}>
            <Image src={logo} alt="" width={36} height={36} priority />
            <span>Church<span className="text-gray-900 dark:text-white">Mate</span></span>
          </div>
          <span className={styles.ministry}>서빙고 파워웨이브 3부</span>
          <div className={styles.actions}>
            <ViewPicker view={view} onSelect={selectView} />
            {!live && (
              <button type="button" aria-label="미리보기 초기화" title="미리보기 초기화" onClick={() => {
                setSamples({});
                setSampleDate(thisSunday);
                setResetKey((prev) => prev + 1);
              }}>
                <RotateCcw size={18} />
              </button>
            )}
            <button type="button" aria-label={isDark ? "라이트 모드" : "다크 모드"} onClick={toggleTheme}>
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>
        </div>
      </header>}
      <main className={styles.inner}>
        <AttendanceHeading badge={<span className={styles.badge} data-live={live}>{live ? "실제 출석" : "미리보기"}</span>}>
          {view === "cards" ? null : datePicker}
        </AttendanceHeading>
        {live ? <LiveAttendance view={view} datePicker={datePicker} /> : (
          <AttendanceBoard
            preview
            view={view}
            datePicker={datePicker}
            key={resetKey}
            classes={data.classes}
            teachers={teachers}
            statuses={data.statuses}
            schoolYear={getSchoolYear(date)}
            onMarkStudent={markStudent}
            onMarkTeacher={markTeacher}
          />
        )}
      </main>
    </div>
  );
}
