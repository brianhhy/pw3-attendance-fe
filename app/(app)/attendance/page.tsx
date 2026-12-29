"use client";

import useAttendanceStore from "@/app/(shared)/(store)/attendanceStore";
import AttendanceHeading from "@/components/attendance/AttendanceHeading";
import LiveAttendance from "@/components/attendance/LiveAttendance";
import theme from "@/components/attendance/theme.module.css";
import styles from "./page.module.css";

export default function AttendancePage() {
  const date = useAttendanceStore((state) => state.selectedDate);
  const setDate = useAttendanceStore((state) => state.setSelectedDate);

  return (
    <div className={`${theme.theme} ${styles.screen}`} lang="ko">
      <AttendanceHeading date={date} onChange={setDate} />
      <div className={styles.board}>
        <LiveAttendance view="cards" />
      </div>
    </div>
  );
}
