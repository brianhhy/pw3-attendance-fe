"use client";

import { memo, useMemo } from "react";
import type { ClassData } from "@/app/(shared)/(hooks)/useStudentAttendance";
import Roster, { type PanelProps } from "./Roster";
import { classLabel, type Status } from "./rosterData";

type Student = ClassData["students"][number];

interface Props extends PanelProps {
  classes: ClassData[];
  onMark: (student: Student, classId: number) => Promise<boolean>;
}

// 결석·기타로 기록된 학생도 기존 출석 화면에서 다시 체크할 수 있다.
function getStatus(student: Student): Status {
  if (student.status === "attended") return "ATTEND";
  if (student.status === "late") return "LATE";
  return null;
}

export default memo(function StudentAttendance({ classes, onMark, ...panel }: Props) {
  const sections = useMemo(() => classes.map((room) => ({
    title: classLabel(room),
    teacher: room.teacherName === "담임 미지정" ? room.teacherName : `담임 ${room.teacherName}`,
    people: room.students.map((student, index) => ({
      id: student.id,
      name: student.name,
      status: getStatus(student),
      number: index + 1,
      onMark: () => onMark(student, student.studentClassId || room.id || 0),
    })),
  })), [classes, onMark]);

  return <Roster {...panel} type="student" sections={sections} />;
});
