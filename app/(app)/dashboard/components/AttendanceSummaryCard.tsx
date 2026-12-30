"use client";

import { ClipboardCheck } from "lucide-react";
import AttendanceCard from "./AttendanceCard";

export default function AttendanceSummaryCard() {
  return <AttendanceCard title="학생 출석 현황" Icon={ClipboardCheck} group="students" />;
}
