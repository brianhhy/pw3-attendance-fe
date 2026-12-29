"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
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
import AttendanceBoard, { type Teacher } from "./AttendanceBoard";
import type { View } from "./views";

const noClasses: ClassData[] = [];
const noTeachers: Teacher[] = [];
const noStatuses: TeacherAttendanceStatuses = {};

export default function LiveAttendance({ view }: { view: View }) {
  const date = useAttendanceStore((state) => state.selectedDate);
  const classes = useStudentAttendanceQuery(date);
  const teachers = useQuery<Teacher[]>({
    queryKey: queryKeys.teachersList(),
    queryFn: getTeacherList,
  });
  const statuses = useTeacherAttendanceQuery(date);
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
  const markStudent = useCallback((studentId: number, studentClassId: number, status: "ATTEND" | "LATE") =>
    saveStudent({ studentId, studentClassId, status }), [saveStudent]);
  const markTeacher = useCallback((teacherId: number, status: "ATTEND" | "LATE") =>
    saveTeacher({ teacherId, status }), [saveTeacher]);

  return (
    <AttendanceBoard
      view={view}
      classes={classes.data ?? noClasses}
      teachers={teachers.data ?? noTeachers}
      statuses={statuses.data ?? noStatuses}
      studentLoading={classes.isPending}
      teacherLoading={teachers.isPending || statuses.isPending}
      studentError={classes.isError}
      teacherError={teachers.isError || statuses.isError}
      onRetryStudent={retryStudent}
      onRetryTeacher={retryTeacher}
      onMarkStudent={markStudent}
      onMarkTeacher={markTeacher}
    />
  );
}
