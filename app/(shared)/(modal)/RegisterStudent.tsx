"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { CheckCircle2, X } from "lucide-react";
import { getClassRooms, type ClassRoom } from "@/app/(shared)/(api)/classroom";
import { assignStudentToClass } from "@/app/(shared)/(api)/matching";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import { addNewStudent, getStudentsList } from "@/app/(shared)/(api)/student";
import { getSchoolYear, getTodayKST } from "@/app/(shared)/utils/dateUtil";
import { formatPhoneNumber } from "@/app/(shared)/utils/modalUtil";
import { classLabel } from "@/components/attendance/rosterData";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ExistingStudent {
  name: string;
  birth?: string | number[] | null;
}

interface Saved {
  id: number;
  name: string;
  assigned?: ClassRoom;
}

const emptyForm = { name: "", birth: "", sex: "", phone: "", parentPhone: "", school: "", memo: "" };
const schoolShort: Record<string, string> = { ELEMENTARY: "초", MIDDLE: "중", HIGH: "고" };
const schoolOrder = ["ELEMENTARY", "MIDDLE", "HIGH"];

// 태블릿에서 누르기 쉬운 높이. 글자가 16px보다 작으면 iPad가 입력할 때 화면을 확대한다.
const fieldClass = "h-14 min-w-0 text-base md:text-base";
const primaryClass = "flex h-14 items-center justify-center rounded-lg bg-brand px-8 text-base font-medium text-white transition-colors hover:bg-brand-strong disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400";
const secondaryClass = "flex h-14 items-center justify-center rounded-lg border border-gray-200 px-8 text-base dark:border-gray-700";

// 숫자만 눌러도 YYYY-MM-DD가 되도록 하이픈을 넣는다.
function formatBirth(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join("-");
}

// 2월 30일처럼 없는 날짜와 미래 날짜를 걸러낸다.
function isValidBirth(birth: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || birth < "1900-01-01" || birth > getTodayKST()) return false;
  const date = new Date(`${birth}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === birth;
}

function toDateString(value: ExistingStudent["birth"]) {
  return Array.isArray(value) ? value.map((part, index) => String(part).padStart(index ? 2 : 4, "0")).join("-") : value;
}

function errorMessage(error: unknown, fallback: string) {
  const message = isAxiosError(error) ? error.response?.data?.message : null;
  return typeof message === "string" ? message : fallback;
}

function Field({ id, label, required, children }: { id: string; label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id} className="text-base font-medium text-gray-600 dark:text-gray-300">
        {label}{required && <span className="ml-1 text-brand-text">*</span>}
      </Label>
      {children}
    </div>
  );
}

function Choice({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={`h-14 min-w-20 rounded-lg border px-5 text-base font-medium transition-colors ${selected ? "border-brand bg-brand-soft text-brand-text" : "border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300"}`}>
      {children}
    </button>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// 태블릿을 학생에게 건네주고 직접 입력하게 한다. 관리자 화면이 보이지 않도록 전체를 덮고,
// 바깥을 누르거나 Esc를 눌러도 닫히지 않는다.
export default function RegisterStudent({ open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}
        showCloseButton={false}
        aria-describedby={undefined}
        className="inset-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 bg-gray-50 p-4 dark:bg-gray-950 sm:inset-0 sm:w-full sm:max-w-none sm:translate-x-0 sm:translate-y-0 sm:rounded-none sm:p-8"
      >
        <RegisterForm onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function RegisterForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const schoolYear = getSchoolYear(getTodayKST());
  const [form, setForm] = useState(emptyForm);
  const [gradeKey, setGradeKey] = useState("");
  const [room, setRoom] = useState<ClassRoom | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const rooms = useQuery({ queryKey: queryKeys.classRooms(), queryFn: getClassRooms });
  const students = useQuery<ExistingStudent[]>({ queryKey: queryKeys.studentsList(), queryFn: getStudentsList });

  const sortedRooms = [...(rooms.data ?? [])].sort((a, b) =>
    schoolOrder.indexOf(a.schoolType) - schoolOrder.indexOf(b.schoolType) || a.grade - b.grade || a.classNumber - b.classNumber);
  const gradeOf = (item: ClassRoom) => `${schoolShort[item.schoolType] ?? item.schoolType}${item.grade}`;
  const grades = [...new Set(sortedRooms.map(gradeOf))];

  const name = form.name.trim();
  const birthValid = isValidBirth(form.birth);
  const birthInvalid = form.birth.length === 10 && !birthValid;
  const duplicated = birthValid && (students.data ?? []).some((student) => student.name === name && toDateString(student.birth) === form.birth);
  const canSubmit = !!name && birthValid && !duplicated && !submitting;

  const set = (field: keyof typeof emptyForm, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  const run = async (task: () => Promise<void>, fallback: string) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      await task();
    } catch (error) {
      setError(errorMessage(error, fallback));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      for (const queryKey of [
        queryKeys.studentsList(), queryKeys.students(), queryKeys.classesByYear(schoolYear), ["student-attendance"], queryKeys.dailySummary(),
      ]) void queryClient.invalidateQueries({ queryKey });
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    void run(async () => {
      const student = await addNewStudent({ ...form, name, school: form.school.trim(), memo: form.memo.trim(), registeredAt: getTodayKST() });
      setSaved({ id: student.id, name });
      setForm(emptyForm);
    }, "등록하지 못했습니다. 잠시 후 다시 시도해주세요.");
  };

  const assign = (student: Saved, classRoom: ClassRoom) => run(async () => {
    await assignStudentToClass({ studentId: student.id, classRoomId: classRoom.id, schoolYear });
    setSaved({ ...student, assigned: classRoom });
  }, "반을 배정하지 못했습니다. 잠시 후 다시 시도해주세요.");

  const startNext = () => {
    setSaved(null);
    setGradeKey("");
    setRoom(null);
    setError("");
  };

  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      {saved ? (
        <div className="flex flex-col gap-8 p-5 sm:p-8">
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <CheckCircle2 className="h-14 w-14 text-green-600" />
            <DialogTitle role="status" className="text-2xl font-semibold">{saved.name} 님, 등록되었습니다!</DialogTitle>
            <DialogDescription className="text-lg text-gray-600 dark:text-gray-300">태블릿을 선생님께 돌려주세요.</DialogDescription>
          </div>
          <div className="flex flex-col gap-5 border-t border-gray-200 pt-6 dark:border-gray-700">
            {saved.assigned ? (
              <p role="status" className="rounded-lg bg-brand-soft px-4 py-4 text-center text-base font-medium text-brand-text">{schoolYear}학년도 {classLabel(saved.assigned)}에 배정했습니다.</p>
            ) : (
              <div role="group" aria-label="반" className="flex flex-col gap-3">
                <p className="text-base font-medium text-gray-600 dark:text-gray-300">반 배정 <span className="ml-1 text-sm font-normal text-gray-500 dark:text-gray-400">{schoolYear}학년도 · 배정해야 출석부에 나옵니다</span></p>
                {rooms.isPending ? <p className="text-sm text-gray-500 dark:text-gray-400">반 목록을 불러오고 있습니다.</p> : rooms.isError ? (
                  <p role="alert" className="text-sm text-red-600 dark:text-red-400">반 목록을 불러오지 못했습니다. <button type="button" onClick={() => void rooms.refetch()} className="min-h-11 px-2 underline">다시 시도</button></p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {grades.map((grade) => (
                        <Choice key={grade} selected={gradeKey === grade} onClick={() => { setGradeKey(gradeKey === grade ? "" : grade); setRoom(null); }}>{grade}</Choice>
                      ))}
                    </div>
                    {gradeKey && (
                      <div className="flex flex-wrap gap-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/50">
                        {sortedRooms.filter((item) => gradeOf(item) === gradeKey).map((item) => (
                          <Choice key={item.id} selected={room?.id === item.id} onClick={() => setRoom(room?.id === item.id ? null : item)}>{item.classNumber}반</Choice>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-base text-red-600 dark:bg-red-950/40 dark:text-red-400">{error}</p>}
            <div className="flex flex-wrap justify-end gap-3">
              <button type="button" disabled={submitting} onClick={onClose} className={secondaryClass}>닫기</button>
              <button type="button" disabled={submitting} onClick={startNext} className={saved.assigned ? primaryClass : secondaryClass}>다른 새친구 등록</button>
              {!saved.assigned && (
                <button type="button" disabled={!room || submitting} onClick={() => { if (room) void assign(saved, room); }} className={primaryClass}>{submitting ? "배정 중..." : "반 배정하기"}</button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <header className="flex items-center justify-between gap-4 border-b border-gray-200 px-5 py-5 dark:border-gray-700 sm:px-8">
            <DialogTitle className="text-2xl font-semibold">새친구 등록</DialogTitle>
            <button type="button" aria-label="닫기" disabled={submitting} onClick={onClose} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-gray-400"><X className="h-6 w-6" /></button>
          </header>
          <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 gap-6 p-5 sm:grid-cols-2 sm:p-8">
            <Field id="student-name" label="이름" required>
              <Input id="student-name" value={form.name} onChange={(event) => set("name", event.target.value)} maxLength={50} required autoComplete="off" className={fieldClass} />
            </Field>
            <Field id="student-birth" label="생년월일" required>
              <Input id="student-birth" inputMode="numeric" value={form.birth} onChange={(event) => set("birth", formatBirth(event.target.value))} maxLength={10} required autoComplete="off" placeholder="예: 20140907" aria-invalid={birthInvalid || duplicated} aria-describedby="student-birth-error" className={fieldClass} />
              <p id="student-birth-error" aria-live="polite" className="text-sm text-red-600 empty:hidden dark:text-red-400">
                {birthInvalid ? "생년월일을 다시 확인해주세요." : duplicated ? "이미 등록된 학생입니다." : null}
              </p>
            </Field>
            <Field id="student-phone" label="학생 연락처">
              <Input id="student-phone" type="tel" value={form.phone} onChange={(event) => set("phone", formatPhoneNumber(event.target.value))} autoComplete="off" placeholder="010-0000-0000" className={fieldClass} />
            </Field>
            <Field id="student-parent-phone" label="부모님 연락처">
              <Input id="student-parent-phone" type="tel" value={form.parentPhone} onChange={(event) => set("parentPhone", formatPhoneNumber(event.target.value))} autoComplete="off" placeholder="010-0000-0000" className={fieldClass} />
            </Field>
            <Field id="student-school" label="학교">
              <Input id="student-school" value={form.school} onChange={(event) => set("school", event.target.value)} maxLength={255} autoComplete="off" className={fieldClass} />
            </Field>
            <div role="group" aria-label="성별" className="flex flex-col gap-2">
              <span className="text-base font-medium text-gray-600 dark:text-gray-300">성별</span>
              <div className="grid grid-cols-2 gap-3">
                {[["MAN", "남"], ["WOMAN", "여"]].map(([value, label]) => (
                  <Choice key={value} selected={form.sex === value} onClick={() => set("sex", form.sex === value ? "" : value)}>{label}</Choice>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Field id="student-memo" label="메모">
                <Textarea id="student-memo" value={form.memo} onChange={(event) => set("memo", event.target.value)} maxLength={255} placeholder="예: 초대한 친구 이름" className="min-h-24 text-base md:text-base" />
              </Field>
            </div>
          </fieldset>
          {error && <p role="alert" className="mx-5 mb-5 rounded-lg bg-red-50 px-4 py-3 text-base text-red-600 dark:bg-red-950/40 dark:text-red-400 sm:mx-8">{error}</p>}
          <footer className="flex justify-end gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-700 sm:px-8">
            <button type="submit" disabled={!canSubmit} className={primaryClass}>{submitting ? "등록 중..." : "등록하기"}</button>
          </footer>
        </form>
      )}
    </section>
  );
}
