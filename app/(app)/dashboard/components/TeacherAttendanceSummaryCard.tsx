"use client";

import { Users } from "lucide-react";
import AttendanceCard from "./AttendanceCard";

export default function TeacherAttendanceSummaryCard() {
  return <AttendanceCard title="선생님 출석 현황" Icon={Users} group="teachers" />;
}
