"use client";

import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { CircleCheck, CircleX, GraduationCap, Presentation, X } from "lucide-react";
import useAttendanceStore from "@/app/(shared)/(store)/attendanceStore";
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
import type { View } from "./views";

export type { Teacher };

type Group = "student" | "teacher";
type Mark = "ATTEND" | "LATE";

interface Props {
  view: View;
  classes: ClassData[];
  teachers: Teacher[];
  statuses: TeacherAttendanceStatuses;
  onMarkStudent: (id: number, classId: number, status: Mark) => Promise<unknown>;
  onMarkTeacher: (id: number, status: Mark) => Promise<unknown>;
  studentLoading?: boolean;
  teacherLoading?: boolean;
  studentError?: boolean;
  teacherError?: boolean;
  onRetryStudent?: () => void;
  onRetryTeacher?: () => void;
  preview?: boolean;
}

// 학생은 09:00부터, 선생님은 09:01부터 지각이다.
export function checkInStatus(group: Group, now: Date): Mark {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes < (group === "student" ? 540 : 541) ? "ATTEND" : "LATE";
}

const groups = [
  { type: "student", label: "학생", Icon: GraduationCap },
  { type: "teacher", label: "선생님", Icon: Presentation },
] as const;

const layouts = { simple, cards, list: styles };

export default memo(function AttendanceBoard(props: Props) {
  const { view, onMarkStudent, onMarkTeacher } = props;
  const [active, setActive] = useState<Group>("student");
  const [queries, setQueries] = useState({ student: "", teacher: "" });
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);
  const headerSearch = useAttendanceStore((state) => state.headerSearch);
  const setHeaderSearch = useAttendanceStore((state) => state.setHeaderSearch);

  useEffect(() => {
    if (props.preview || !headerSearch) return;
    const { type, query } = headerSearch;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 앱의 공통 헤더에서 넘어온 검색을 한 번만 적용한다.
    setActive(type);
    setQueries((prev) => ({ ...prev, [type]: query }));
    setHeaderSearch(null);
  }, [headerSearch, props.preview, setHeaderSearch]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.error ? 4500 : 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  const mark = useCallback(async (group: Group, name: string, save: (status: Mark) => Promise<unknown>) => {
    const status = checkInStatus(group, new Date());
    try {
      await save(status);
      setNotice({
        message: `${name}님의 ${status === "ATTEND" ? "출석" : "지각"}이 기록되었습니다.`,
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
  const markStudent = useCallback((student: ClassData["students"][number], classId: number) =>
    mark("student", student.name, (status) => onMarkStudent(student.id, classId, status)), [mark, onMarkStudent]);
  const markTeacher = useCallback((teacher: Teacher) =>
    mark("teacher", teacher.name, (status) => onMarkTeacher(teacher.id, status)), [mark, onMarkTeacher]);
  const searchStudent = useCallback((student: string) => setQueries((prev) => ({ ...prev, student })), []);
  const searchTeacher = useCallback((teacher: string) => setQueries((prev) => ({ ...prev, teacher })), []);

  const layout = layouts[view];
  const tabs = useMemo(() => (
    <div className={layouts[view].tabs} role="group" aria-label="출석 대상">
      {groups.map(({ type, label, Icon }) => (
        <button key={type} type="button" aria-pressed={active === type} onClick={() => setActive(type)}>
          {view === "simple" ? null : <Icon size={19} />} {label}
        </button>
      ))}
    </div>
  ), [active, view]);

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
          loading={props.teacherLoading}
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
