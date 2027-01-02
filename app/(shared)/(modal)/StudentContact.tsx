"use client";

import { useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronLeft, Search, X } from "lucide-react";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import { getStudentsList, updateStudent } from "@/app/(shared)/(api)/student";
import { getSchoolYear, getTodayKST } from "@/app/(shared)/utils/dateUtil";
import { formatPhoneNumber } from "@/app/(shared)/utils/modalUtil";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { errorMessage, Field, fieldClass, primaryClass, TabletDialog, toDateString } from "./TabletForm";

interface StudentRecord {
  id: number;
  name: string;
  birth?: string | number[] | null;
  sex?: string | null;
  phone?: string | null;
  parentPhone?: string | null;
  school?: string | null;
  memo?: string | null;
  registeredAt?: string | number[] | null;
  classesByYear?: Record<string, { schoolType: string; grade: number; classNumber: number }[]>;
}

interface Contact {
  phone: string;
  parentPhone: string;
  school: string;
}

const isMobile = (phone: string) => /^01\d-\d{4}-\d{4}$/.test(phone);
// 휴대폰이 없는 학생도 있으므로 꼭 입력하는 학교와 부모님 번호로 완료 여부를 본다.
const isDone = (student: StudentRecord) => !!student.school && !!student.parentPhone;

const firstGradeClass = (student: StudentRecord, schoolYear: number) =>
  student.classesByYear?.[schoolYear]?.find((room) => room.schoolType === "MIDDLE" && room.grade === 1);

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function StudentContact({ open, onOpenChange }: Props) {
  return (
    <TabletDialog open={open} onOpenChange={onOpenChange}>
      <ContactFlow onClose={() => onOpenChange(false)} />
    </TabletDialog>
  );
}

// 선생님이 학생을 고르고 → 학생이 연락처를 입력하고 → 태블릿을 돌려준다.
function ContactFlow({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [savedName, setSavedName] = useState("");

  const save = async (target: StudentRecord, contact: Contact) => {
    // 수정 API는 보내지 않은 항목을 지운다. 방금 바뀐 정보를 덮어쓰지 않도록 최신 값을 받아 연락처와 학교만 바꾼다.
    const latest = ((await getStudentsList()) as StudentRecord[]).find(({ id }) => id === target.id);
    if (!latest) throw new Error("학생을 찾을 수 없습니다.");
    await updateStudent(latest.id, {
      name: latest.name,
      birth: toDateString(latest.birth) ?? "",
      sex: latest.sex ?? "",
      memo: latest.memo ?? "",
      registeredAt: toDateString(latest.registeredAt) ?? "",
      ...contact,
    });
    void queryClient.invalidateQueries({ queryKey: queryKeys.studentsList() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.students() });
    setSavedName(latest.name);
    setStudent(null);
  };

  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      {savedName ? (
        <div className="flex flex-col items-center gap-3 p-8 py-16 text-center">
          <CheckCircle2 className="h-14 w-14 text-green-600" />
          <DialogTitle role="status" className="text-2xl font-semibold">{savedName} 님, 저장했어요!</DialogTitle>
          <DialogDescription className="text-lg text-gray-600 dark:text-gray-300">태블릿을 선생님께 돌려주세요.</DialogDescription>
          <button type="button" onClick={() => setSavedName("")} className={`${primaryClass} mt-8`}>다음 학생</button>
        </div>
      ) : student ? (
        <ContactForm key={student.id} student={student} onBack={() => setStudent(null)} onSave={(contact) => save(student, contact)} />
      ) : (
        <StudentPicker onSelect={setStudent} onClose={onClose} />
      )}
    </section>
  );
}

// 다른 학생이 봐도 괜찮도록 이름과 반만 보여준다.
function StudentPicker({ onSelect, onClose }: { onSelect: (student: StudentRecord) => void; onClose: () => void }) {
  const schoolYear = getSchoolYear(getTodayKST());
  const [search, setSearch] = useState("");
  const { data = [], isPending, isError, refetch } = useQuery<StudentRecord[]>({ queryKey: queryKeys.studentsList(), queryFn: getStudentsList });

  const students = data
    .flatMap((student) => {
      const room = firstGradeClass(student, schoolYear);
      return room ? [{ student, classNumber: room.classNumber }] : [];
    })
    .sort((a, b) => a.classNumber - b.classNumber || a.student.name.localeCompare(b.student.name, "ko"));
  const term = search.replace(/\s/g, "");
  const results = students.filter(({ student }) => student.name.replace(/\s/g, "").includes(term));
  const doneCount = students.filter(({ student }) => isDone(student)).length;

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-gray-200 px-5 py-5 dark:border-gray-700 sm:px-8">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <DialogTitle className="text-2xl font-semibold">중1 연락처 입력</DialogTitle>
          {students.length > 0 && <span className="text-base tabular-nums text-gray-500 dark:text-gray-400">{doneCount} / {students.length}명 완료</span>}
        </div>
        <button type="button" aria-label="닫기" onClick={onClose} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-gray-400"><X className="h-6 w-6" /></button>
      </header>
      <div className="flex flex-col gap-5 p-5 sm:p-8">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <Input aria-label="학생 이름 검색" value={search} onChange={(event) => setSearch(event.target.value)} autoComplete="off" placeholder="학생 이름" className={`${fieldClass} pl-12`} />
        </div>
        {isPending ? <p role="status" className="py-10 text-center text-base text-gray-500 dark:text-gray-400">학생을 불러오고 있습니다.</p> : isError ? (
          <p role="alert" className="py-10 text-center text-base text-red-600 dark:text-red-400">학생을 불러오지 못했습니다. <button type="button" onClick={() => void refetch()} className="min-h-11 px-2 underline">다시 시도</button></p>
        ) : results.length === 0 ? (
          <p role="status" className="py-10 text-center text-base text-gray-500 dark:text-gray-400">{term ? "검색 결과가 없습니다." : `${schoolYear}학년도 중1 학생이 없습니다.`}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {results.map(({ student, classNumber }) => (
              <li key={student.id}>
                <button type="button" onClick={() => onSelect(student)} className="flex h-16 w-full items-center gap-3 rounded-lg border border-gray-200 px-5 text-left transition-colors hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800">
                  <span className="text-lg font-medium">{student.name}</span>
                  <span className="text-base text-gray-500 dark:text-gray-400">중1-{classNumber}</span>
                  {isDone(student) && <span className="ml-auto flex items-center gap-1 text-sm font-medium text-green-700 dark:text-green-400"><CheckCircle2 className="h-5 w-5" />완료</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

interface ContactFormProps {
  student: StudentRecord;
  onBack: () => void;
  onSave: (contact: Contact) => Promise<void>;
}

function ContactForm({ student, onBack, onSave }: ContactFormProps) {
  const [phone, setPhone] = useState(formatPhoneNumber(student.phone ?? ""));
  const [noPhone, setNoPhone] = useState(isDone(student) && !student.phone);
  const [parentPhone, setParentPhone] = useState(formatPhoneNumber(student.parentPhone ?? ""));
  const [school, setSchool] = useState(student.school ?? "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const samePhone = !noPhone && isMobile(phone) && phone === parentPhone;
  const canSubmit = (noPhone || isMobile(phone)) && isMobile(parentPhone) && !samePhone && !!school.trim() && !submitting;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      await onSave({ phone: noPhone ? "" : phone, parentPhone, school: school.trim() });
    } catch (error) {
      setError(errorMessage(error, "저장하지 못했어요. 잠시 후 다시 눌러주세요."));
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <header className="flex items-center gap-2 border-b border-gray-200 px-3 py-5 dark:border-gray-700 sm:px-6">
        <button type="button" aria-label="학생 다시 고르기" disabled={submitting} onClick={onBack} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-gray-400"><ChevronLeft className="h-6 w-6" /></button>
        <DialogTitle className="text-2xl font-semibold">{student.name} 님, 연락처를 입력해주세요</DialogTitle>
      </header>
      <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-7 p-5 sm:p-8">
        <Field id="contact-phone" label="내 번호" required={!noPhone}>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input id="contact-phone" type="tel" value={noPhone ? "" : phone} onChange={(event) => setPhone(formatPhoneNumber(event.target.value))} disabled={noPhone} autoComplete="off" placeholder="010-0000-0000" aria-invalid={samePhone} aria-describedby="contact-phone-error" className={`${fieldClass} flex-1`} />
            <button type="button" aria-pressed={noPhone} onClick={() => setNoPhone(!noPhone)}
              className={`h-14 shrink-0 rounded-lg border px-5 text-base font-medium transition-colors ${noPhone ? "border-brand bg-brand-soft text-brand-text" : "border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300"}`}>
              휴대폰이 없어요
            </button>
          </div>
          <p id="contact-phone-error" aria-live="polite" className="text-sm text-red-600 empty:hidden dark:text-red-400">{samePhone ? "부모님 번호와 같아요. 내 번호를 다시 확인해주세요." : null}</p>
        </Field>
        <Field id="contact-parent-phone" label="부모님 번호" required>
          <Input id="contact-parent-phone" type="tel" value={parentPhone} onChange={(event) => setParentPhone(formatPhoneNumber(event.target.value))} required autoComplete="off" placeholder="010-0000-0000" aria-describedby="contact-parent-hint" className={fieldClass} />
          <p id="contact-parent-hint" className="text-sm text-gray-500 empty:hidden dark:text-gray-400">{student.parentPhone ? "번호가 맞는지 확인하고, 다르면 고쳐주세요." : null}</p>
        </Field>
        <Field id="contact-school" label="학교" required>
          <Input id="contact-school" value={school} onChange={(event) => setSchool(event.target.value)} maxLength={255} required autoComplete="off" placeholder="예: 한강중학교" className={fieldClass} />
        </Field>
      </fieldset>
      {error && <p role="alert" className="mx-5 mb-5 rounded-lg bg-red-50 px-4 py-3 text-base text-red-600 dark:bg-red-950/40 dark:text-red-400 sm:mx-8">{error}</p>}
      <footer className="flex justify-end border-t border-gray-200 px-5 py-4 dark:border-gray-700 sm:px-8">
        <button type="submit" disabled={!canSubmit} className={primaryClass}>{submitting ? "저장 중..." : "저장하기"}</button>
      </footer>
    </form>
  );
}
