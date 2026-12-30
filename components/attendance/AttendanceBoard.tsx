"use client";

import { memo, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, CircleX, GraduationCap, Presentation, X } from "lucide-react";
import {
  type ClassData,
  getStudentAttendanceErrorMessage,
} from "@/app/(shared)/(hooks)/useStudentAttendance";
import {
  type TeacherAttendanceStatuses,
  getTeacherAttendanceErrorMessage,
} from "@/app/(shared)/(hooks)/useTeacherAttendance";
import StudentAttendance from "./StudentAttendance";
import TeacherAttendance, { type Teacher } from "./TeacherAttendance";
import styles from "./attendance.module.css";
import simple from "./simple.module.css";
import cards from "./cards.module.css";
import { statusLabel, type Mark } from "./rosterData";
import type { View } from "./views";

export type { Teacher };

type Group = "student" | "teacher";

interface Props {
  view: View;
  // 카드형에서 탭과 검색창 사이에 놓는 날짜 선택
  datePicker?: ReactNode;
  classes: ClassData[];
  teachers: Teacher[];
  statuses: TeacherAttendanceStatuses;
  // 조회 날짜의 학년도. 그해의 담임 반을 보여준다.
  schoolYear: number;
  onMarkStudent: (id: number, status: Mark) => Promise<unknown>;
  onMarkTeacher: (id: number, status: Mark) => Promise<unknown>;
  studentLoading?: boolean;
  teacherLoading?: boolean;
  studentSwitching?: boolean;
  teacherSwitching?: boolean;
  studentError?: boolean;
  teacherError?: boolean;
  onRetryStudent?: () => void;
  onRetryTeacher?: () => void;
  preview?: boolean;
}

// 학생은 09:00부터, 선생님은 09:01부터 지각이다.
export function checkInStatus(group: Group, now: Date): "ATTEND" | "LATE" {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes < (group === "student" ? 540 : 541) ? "ATTEND" : "LATE";
}

const groups = [
  { type: "student", label: "학생", Icon: GraduationCap },
  { type: "teacher", label: "선생님", Icon: Presentation },
] as const;

const layouts = { simple, cards, list: styles };

export default memo(function AttendanceBoard(props: Props) {
  const { view, datePicker, onMarkStudent, onMarkTeacher } = props;
  const [active, setActive] = useState<Group>("student");
  const [queries, setQueries] = useState({ student: "", teacher: "" });
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.error ? 4500 : 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  const mark = useCallback(async (group: Group, name: string, save: (status: Mark) => Promise<unknown>, chosen?: Mark) => {
    const status = chosen ?? checkInStatus(group, new Date());
    try {
      await save(status);
      setNotice({
        message: `${name}님이 ${statusLabel[status]}${status === "OTHER" ? "로" : "으로"} 기록되었습니다.`,
        error: false,
      });
      return true;
    } catch (error) {
      const getMessage = group === "student" ? getStudentAttendanceErrorMessage : getTeacherAttendanceErrorMessage;
      setNotice({ message: getMessage(error), error: true });
      return false;
    }
  }, []);
  // 알림이 뜨고 사라질 때 명단까지 다시 그리지 않도록 함수와 탭을 고정한다.
  const markStudent = useCallback((student: ClassData["students"][number], chosen?: Mark) =>
    mark("student", student.name, (status) => onMarkStudent(student.id, status), chosen), [mark, onMarkStudent]);
  const markTeacher = useCallback((teacher: Teacher, chosen?: Mark) =>
    mark("teacher", teacher.name, (status) => onMarkTeacher(teacher.id, status), chosen), [mark, onMarkTeacher]);
  const searchStudent = useCallback((student: string) => setQueries((prev) => ({ ...prev, student })), []);
  const searchTeacher = useCallback((teacher: string) => setQueries((prev) => ({ ...prev, teacher })), []);

  const layout = layouts[view];
  const tabs = useMemo(() => {
    const buttons = (
      <div className={layouts[view].tabs} role="group" aria-label="출석 대상">
        {groups.map(({ type, label, Icon }) => (
          <button key={type} type="button" aria-pressed={active === type} onClick={() => setActive(type)}>
            {view !== "simple" && <Icon size={19} aria-hidden />} {label}
          </button>
        ))}
      </div>
    );
    return view === "cards" ? <div className={cards.pickers}>{buttons}{datePicker}</div> : buttons;
  }, [active, view, datePicker]);

  return (
    <div className={styles.frame}>
      <div className={layout.board}>
        {view === "list" ? tabs : null}
        <StudentAttendance
          view={view}
          tabs={tabs}
          active={active === "student"}
          classes={props.classes}
          loading={props.studentLoading}
          switching={props.studentSwitching}
          error={props.studentError}
          onRetry={props.onRetryStudent}
          preview={props.preview}
          query={queries.student}
          onQuery={searchStudent}
          onMark={markStudent}
        />
        <TeacherAttendance
          view={view}
          tabs={tabs}
          active={active === "teacher"}
          teachers={props.teachers}
          statuses={props.statuses}
          schoolYear={props.schoolYear}
          loading={props.teacherLoading}
          switching={props.teacherSwitching}
          error={props.teacherError}
          onRetry={props.onRetryTeacher}
          preview={props.preview}
          query={queries.teacher}
          onQuery={searchTeacher}
          onMark={markTeacher}
        />
      </div>
      {/* 컨테이너 쿼리 안에서는 고정 위치가 화면 기준이 아닐 수 있어 body에 띄운다. */}
      {notice ? createPortal(
        <div className={styles.notice} role={notice.error ? "alert" : "status"}>
          {notice.error ? <CircleX size={20} color="#ff998d" /> : <CircleCheck size={20} color="#6de6b7" />}
          {notice.message}
          <button type="button" aria-label="알림 닫기" onClick={() => setNotice(null)}><X size={16} /></button>
        </div>,
        document.body
      ) : null}
    </div>
  );
});
