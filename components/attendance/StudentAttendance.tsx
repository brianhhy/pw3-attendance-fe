"use client";

import { memo, useMemo } from "react";
import type { ClassData } from "@/app/(shared)/(hooks)/useStudentAttendance";
import Roster, { type PanelProps } from "./Roster";
import { classLabel, gradeLabel, type Mark, type Status } from "./rosterData";

type Student = ClassData["students"][number];

interface Props extends PanelProps {
  classes: ClassData[];
  onMark: (student: Student, status?: Mark) => Promise<boolean>;
}

const recorded: Partial<Record<NonNullable<Student["status"]>, Mark>> = { absent: "ABSENT", other: "OTHER" };

// 결석·기타로 기록된 학생도 기존 출석 화면에서 다시 체크할 수 있다.
function getStatus(student: Student): Status {
  if (student.status === "attended") return "ATTEND";
  if (student.status === "late") return "LATE";
  return null;
}

export default memo(function StudentAttendance({ classes, onMark, ...panel }: Props) {
  const sections = useMemo(() => classes.map((room) => ({
    title: classLabel(room),
    grade: gradeLabel(room),
    teacher: room.teacherName === "담임 미지정" ? room.teacherName : `담임 ${room.teacherName}`,
    people: room.students.map((student, index) => ({
      id: student.id,
      name: student.name,
      status: getStatus(student),
      recorded: student.status && recorded[student.status],
      number: index + 1,
      longTermAbsent: student.longTermAbsent,
      lastAttendedDate: student.lastAttendedDate,
      attendanceStreak: student.attendanceStreak,
      lateStreak: student.lateStreak,
      onMark: (status?: Mark) => onMark(student, status),
    })),
  })), [classes, onMark]);

  return <Roster {...panel} type="student" sections={sections} />;
});
