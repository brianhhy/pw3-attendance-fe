"use client";

import { useCallback, type ReactNode } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import { getTeacherList } from "@/app/(shared)/(api)/teacher";
import { useAttendanceWebSocket } from "@/app/(shared)/(hooks)/useAttendanceWebSocket";
import {
  type ClassData,
  useMarkStudentAttendance,
  useStudentAttendanceQuery,
} from "@/app/(shared)/(hooks)/useStudentAttendance";
import {
  type TeacherAttendanceStatuses,
  useMarkTeacherAttendance,
  useTeacherAttendanceQuery,
} from "@/app/(shared)/(hooks)/useTeacherAttendance";
import useAttendanceStore from "@/app/(shared)/(store)/attendanceStore";
import { getSchoolYear } from "@/app/(shared)/utils/dateUtil";
import AttendanceBoard, { type Teacher } from "./AttendanceBoard";
import type { Mark } from "./rosterData";
import type { View } from "./views";

const noClasses: ClassData[] = [];
const noTeachers: Teacher[] = [];
const noStatuses: TeacherAttendanceStatuses = {};

export default function LiveAttendance({ view, datePicker }: { view: View; datePicker?: ReactNode }) {
  const date = useAttendanceStore((state) => state.selectedDate);
  const classes = useStudentAttendanceQuery(date, { keepPrevious: true });
  const teachers = useQuery<Teacher[]>({
    queryKey: queryKeys.teachersList(date),
    queryFn: () => getTeacherList(date),
    placeholderData: keepPreviousData,
  });
  const statuses = useTeacherAttendanceQuery(date, { keepPrevious: true });
  const { mutateAsync: saveStudent } = useMarkStudentAttendance(date);
  const { mutateAsync: saveTeacher } = useMarkTeacherAttendance(date);
  useAttendanceWebSocket(date);

  const { refetch: refetchClasses } = classes;
  const { refetch: refetchTeachers } = teachers;
  const { refetch: refetchStatuses } = statuses;
  const retryStudent = useCallback(() => { void refetchClasses(); }, [refetchClasses]);
  const retryTeacher = useCallback(() => {
    void refetchTeachers();
    void refetchStatuses();
  }, [refetchTeachers, refetchStatuses]);
  const markStudent = useCallback((studentId: number, status: Mark) =>
    saveStudent({ studentId, status }), [saveStudent]);
  const markTeacher = useCallback((teacherId: number, status: Mark) =>
    saveTeacher({ teacherId, status }), [saveTeacher]);

  return (
    <AttendanceBoard
      view={view}
      datePicker={datePicker}
      classes={classes.data ?? noClasses}
      teachers={teachers.data ?? noTeachers}
      statuses={statuses.data ?? noStatuses}
      schoolYear={getSchoolYear(date)}
      studentLoading={classes.isPending}
      teacherLoading={teachers.isPending || statuses.isPending}
      studentSwitching={classes.isPlaceholderData}
      teacherSwitching={teachers.isPlaceholderData || statuses.isPlaceholderData}
      studentError={classes.isError}
      teacherError={teachers.isError || statuses.isError}
      onRetryStudent={retryStudent}
      onRetryTeacher={retryTeacher}
      onMarkStudent={markStudent}
      onMarkTeacher={markTeacher}
    />
  );
}
