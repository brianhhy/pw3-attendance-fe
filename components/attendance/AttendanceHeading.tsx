"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import DatePicker from "@/app/(shared)/(components)/DatePicker";
import { addDays, getAttendanceSunday } from "@/app/(shared)/utils/dateUtil";
import styles from "./heading.module.css";

interface Props {
  date: string;
  onChange: (date: string) => void;
  children?: ReactNode;
}

export default function AttendanceHeading({ date, onChange, children }: Props) {
  const thisSunday = getAttendanceSunday();
  return (
    <div className={styles.heading}>
      <h1>출석 체크 {children}</h1>
      <div className={styles.date}>
        <button type="button" aria-label="이전 주" onClick={() => onChange(addDays(date, -7))}><ChevronLeft size={18} /></button>
        <DatePicker value={date} onChange={onChange} className={styles.picker} />
        <button type="button" aria-label="다음 주" disabled={date >= thisSunday} onClick={() => onChange(addDays(date, 7))}><ChevronRight size={18} /></button>
        {date === thisSunday ? null : <button type="button" onClick={() => onChange(thisSunday)}>이번 주</button>}
      </div>
    </div>
  );
}
