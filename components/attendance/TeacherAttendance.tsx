"use client";

import { memo, useMemo } from "react";
import {
  getTeacherAttendanceStatus,
  type TeacherAttendanceStatuses,
} from "@/app/(shared)/(hooks)/useTeacherAttendance";
import Roster, { type PanelProps } from "./Roster";
import { classLabel, type Mark } from "./rosterData";

export interface Teacher {
  id: number;
  name: string;
  teacherType?: string | null;
  hasFaceImage?: boolean;
  deletedAt?: string | null;
  classesByYear?: Record<string, { schoolType: string; grade: number; classNumber: number }[]>;
}

interface Props extends PanelProps {
  teachers: Teacher[];
  statuses: TeacherAttendanceStatuses;
  schoolYear: number;
  onMark: (teacher: Teacher, status?: Mark) => Promise<boolean>;
}

function teacherInfo(teacher: Teacher, schoolYear: number) {
  const classes = teacher.classesByYear?.[schoolYear];
  if (classes?.length) {
    return { role: "담임", description: classes.map((room) => `${classLabel(room)} 담임`).join(", ") };
  }
  const role = teacher.teacherType === "HELPER" ? "헬퍼" : teacher.teacherType === "PASTOR" ? "교역자" : "교사";
  return { role, description: role };
}

export default memo(function TeacherAttendance({ teachers, statuses, schoolYear, onMark, ...panel }: Props) {
  const sections = useMemo(() => teachers.length ? [{
    title: "전체 선생님",
    people: teachers.map((teacher) => ({
      id: teacher.id,
      name: teacher.name,
      hasFaceImage: teacher.hasFaceImage,
      deleted: !!teacher.deletedAt,
      ...teacherInfo(teacher, schoolYear),
      status: getTeacherAttendanceStatus(statuses, teacher.id),
      onMark: (status?: Mark) => onMark(teacher, status),
    })),
  }] : [], [teachers, statuses, schoolYear, onMark]);

  return <Roster {...panel} type="teacher" sections={sections} />;
});
