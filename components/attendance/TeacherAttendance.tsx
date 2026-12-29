"use client";

import { memo, useMemo } from "react";
import {
  getTeacherAttendanceStatus,
  type TeacherAttendanceStatuses,
} from "@/app/(shared)/(hooks)/useTeacherAttendance";
import Roster, { type PanelProps } from "./Roster";
import { classLabel } from "./rosterData";

export interface Teacher {
  id: number;
  name: string;
  teacherType?: string | null;
  hasFaceImage?: boolean;
  classesByYear?: Record<string, { schoolType: string; grade: number; classNumber: number }[]>;
}

interface Props extends PanelProps {
  teachers: Teacher[];
  statuses: TeacherAttendanceStatuses;
  onMark: (teacher: Teacher) => Promise<boolean>;
}

function teacherInfo(teacher: Teacher) {
  const classes = teacher.classesByYear?.[new Date().getFullYear()];
  if (classes?.length) {
    return { role: "담임", description: classes.map((room) => `${classLabel(room)} 담임`).join(", ") };
  }
  const role = teacher.teacherType === "HELPER" ? "헬퍼" : teacher.teacherType === "PASTOR" ? "교역자" : "교사";
  return { role, description: role };
}

export default memo(function TeacherAttendance({ teachers, statuses, onMark, ...panel }: Props) {
  const sections = useMemo(() => teachers.length ? [{
    title: "전체 선생님",
    people: teachers.map((teacher) => ({
      id: teacher.id,
      name: teacher.name,
      hasFaceImage: teacher.hasFaceImage,
      ...teacherInfo(teacher),
      status: getTeacherAttendanceStatus(statuses, teacher.id),
      onMark: () => onMark(teacher),
    })),
  }] : [], [teachers, statuses, onMark]);

  return <Roster {...panel} type="teacher" sections={sections} />;
});
