"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import DatePicker from "@/app/(shared)/(components)/DatePicker";
import { addDays, getAttendanceSunday } from "@/app/(shared)/utils/dateUtil";
import styles from "./heading.module.css";

interface Props {
  date: string;
  onChange: (date: string) => void;
}

export default function AttendanceDate({ date, onChange }: Props) {
  return (
    <div className={styles.date}>
      <button type="button" aria-label="이전 주" onClick={() => onChange(addDays(date, -7))}><ChevronLeft size={18} /></button>
      <DatePicker value={date} onChange={onChange} className={styles.picker} />
      <button type="button" aria-label="다음 주" disabled={date >= getAttendanceSunday()} onClick={() => onChange(addDays(date, 7))}><ChevronRight size={18} /></button>
    </div>
  );
}
