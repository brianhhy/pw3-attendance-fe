"use client";

import { useCallback, useEffect, useState } from "react";
import { Moon, RotateCcw, Sun } from "lucide-react";
import dynamic from "next/dynamic";
import useThemeStore from "@/app/(shared)/(store)/themeStore";
import useAttendanceStore from "@/app/(shared)/(store)/attendanceStore";
import { getAttendanceSunday } from "@/app/(shared)/utils/dateUtil";
import AttendanceBoard from "@/components/attendance/AttendanceBoard";
import AttendanceHeading from "@/components/attendance/AttendanceHeading";
import theme from "@/components/attendance/theme.module.css";
import { sample, teachers, type Sample } from "./sample";
import styles from "./page.module.css";
import type { View } from "@/components/attendance/views";
import ViewPicker from "./ViewPicker";

const LiveAttendance = dynamic(() => import("@/components/attendance/LiveAttendance"), { ssr: false });

interface Props {
  live: boolean;
  today: string;
  initialView: View;
}

export default function AttendancePage({ live, today, initialView }: Props) {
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
  const markStudent = useCallback(async (id: number, classId: number, status: "ATTEND" | "LATE") =>
    updateSample((current) => ({
      ...current,
      classes: current.classes.map((room) => ({
        ...room,
        students: room.students.map((student) =>
          student.id === id && student.studentClassId === classId
            ? { ...student, status: status === "ATTEND" ? "attended" : "late" }
            : student
        ),
      })),
    })), [updateSample]);
  const markTeacher = useCallback(async (id: number, status: "ATTEND" | "LATE") =>
    updateSample((current) => ({
      ...current, statuses: { ...current.statuses, [id]: { status } },
    })), [updateSample]);

  return (
    <div className={`${theme.theme} ${styles.page}`} lang="ko" data-view={view}>
      <header className={styles.header}>
        <div className={styles.inner}>
          <div className={styles.brand}>
            <svg aria-hidden viewBox="0 0 40 36" width="39" fill="none" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 17 8 10L28 7" stroke="#81baff" />
              <path d="m14 17 8 10L36 7" stroke="#326fff" />
            </svg>
            PW3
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
      </header>
      <main className={styles.inner}>
        <AttendanceHeading date={date} onChange={setDate}>
          <span className={styles.badge} data-live={live}>{live ? "실제 출석" : "미리보기"}</span>
        </AttendanceHeading>
        {live ? <LiveAttendance view={view} /> : (
          <AttendanceBoard
            preview
            view={view}
            key={resetKey}
            classes={data.classes}
            teachers={teachers}
            statuses={data.statuses}
            onMarkStudent={markStudent}
            onMarkTeacher={markTeacher}
          />
        )}
      </main>
    </div>
  );
}
