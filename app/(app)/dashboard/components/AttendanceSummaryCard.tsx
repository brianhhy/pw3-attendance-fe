"use client";

import { ClipboardCheck } from "lucide-react";
import { useStudentAttendanceQuery } from "@/app/(shared)/(hooks)/useStudentAttendance";
import { getAttendanceSunday } from "@/app/(shared)/utils/dateUtil";
import AttendanceCard from "./AttendanceCard";

const statusCodes = { attended: "ATTEND", late: "LATE", absent: "ABSENT", other: "OTHER" } as const;

export default function AttendanceSummaryCard() {
  const sunday = getAttendanceSunday();
  const { data: classes = [], isPending, isError, refetch } = useStudentAttendanceQuery(sunday);
  const statuses = classes.flatMap(({ students }) =>
    students.map(({ status }) => status ? statusCodes[status] : null)
  );

  return (
    <AttendanceCard title="학생 출석 현황" Icon={ClipboardCheck} sunday={sunday} statuses={statuses}
      isPending={isPending} isError={isError} onRetry={() => { void refetch(); }} />
  );
}
