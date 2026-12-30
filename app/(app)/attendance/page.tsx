"use client";

import { useMemo } from "react";
import useAttendanceStore from "@/app/(shared)/(store)/attendanceStore";
import AttendanceDate from "@/components/attendance/AttendanceDate";
import AttendanceHeading from "@/components/attendance/AttendanceHeading";
import LiveAttendance from "@/components/attendance/LiveAttendance";
import theme from "@/components/attendance/theme.module.css";
import styles from "./page.module.css";

export default function AttendancePage() {
  const date = useAttendanceStore((state) => state.selectedDate);
  const setDate = useAttendanceStore((state) => state.setSelectedDate);
  const datePicker = useMemo(() => <AttendanceDate date={date} onChange={setDate} />, [date, setDate]);

  return (
    <div className={`${theme.theme} ${styles.screen}`} lang="ko">
      <AttendanceHeading />
      <LiveAttendance view="cards" datePicker={datePicker} />
    </div>
  );
}
