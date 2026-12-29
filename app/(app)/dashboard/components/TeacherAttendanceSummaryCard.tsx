"use client";

import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { getTeacherAttendanceStatus, useTeacherAttendanceQuery } from "@/app/(shared)/(hooks)/useTeacherAttendance";
import { getTeacherList } from "@/app/(shared)/(api)/teacher";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import { getAttendanceSunday } from "@/app/(shared)/utils/dateUtil";
import AttendanceCard from "./AttendanceCard";

export default function TeacherAttendanceSummaryCard() {
  const sunday = getAttendanceSunday();
  const teachers = useQuery<{ id: number }[]>({
    queryKey: queryKeys.teachersList(),
    queryFn: getTeacherList,
  });
  const attendance = useTeacherAttendanceQuery(sunday);
  const records = attendance.data ?? {};
  const statuses = (teachers.data ?? []).map(({ id }) => getTeacherAttendanceStatus(records, id));

  return (
    <AttendanceCard title="선생님 출석 현황" Icon={Users} sunday={sunday} statuses={statuses}
      isPending={teachers.isPending || attendance.isPending}
      isError={teachers.isError || attendance.isError}
      onRetry={() => {
        if (teachers.isError) void teachers.refetch();
        if (attendance.isError) void attendance.refetch();
      }} />
  );
}
