"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Search } from "lucide-react";
import { registerNewFriend, newFriendErrorMessage, type NewFriend } from "@/app/(shared)/(api)/newFriends";
import { getStudentsList } from "@/app/(shared)/(api)/student";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import { getTodayKST } from "@/app/(shared)/utils/dateUtil";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface InvitingStudent {
  id: number;
  name: string;
  birth?: string | number[] | null;
  deletedAt?: string | null;
}

const fieldClass = "h-11 min-w-0";

function studentLabel(student: InvitingStudent) {
  const birth = Array.isArray(student.birth) ? student.birth.map((value, index) => String(value).padStart(index ? 2 : 4, "0")).join("-") : student.birth;
  return `${student.name}${birth ? ` · ${birth}` : ""}`;
}

export default function RegisterNewFriendPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [phone, setPhone] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [saved, setSaved] = useState<NewFriend | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const students = useQuery<InvitingStudent[]>({ queryKey: queryKeys.studentsList(), queryFn: getStudentsList, retry: false });
  const matchingStudents = (students.data ?? []).filter((student) => !student.deletedAt && student.name.includes(studentSearch.trim()));
  const selectedStudent = students.data?.find((student) => String(student.id) === studentId);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || !name.trim() || !birth || birth > getTodayKST()) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const friend = await registerNewFriend({ name: name.trim(), birth, phone: phone.trim() || null, studentId: studentId ? Number(studentId) : null });
      setSaved(friend);
      await queryClient.invalidateQueries({ queryKey: ["new-friends"] });
      setName(""); setBirth(""); setPhone(""); setStudentId(""); setStudentSearch("");
    } catch (error) {
      setError(newFriendErrorMessage(error, "새친구 등록에 실패했습니다. 입력 내용을 확인하고 다시 시도해주세요."));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      {saved ? (
        <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
          <h2 role="status" className="font-semibold">{saved.name} 친구를 등록했습니다.</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">등록된 친구 목록에서 정보를 확인할 수 있습니다.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => setSaved(null)} className="rounded-lg border border-gray-200 px-4 py-3 text-sm dark:border-gray-700">다른 새친구 등록</button>
            <Link href="/new-friends" className="rounded-lg bg-brand px-4 py-3 text-sm font-medium text-white">친구 목록 보기</Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="flex items-center gap-3 border-b border-gray-200 px-5 py-5 dark:border-gray-700 sm:px-8 sm:py-6">
            <div><h2 className="font-semibold">새친구 등록</h2><p className="mt-1 text-xs leading-relaxed text-gray-500 dark:text-gray-400">이름과 생년월일은 꼭 필요합니다</p></div>
          </div>
          <div className="flex flex-col gap-7 p-5 sm:p-8">
            <fieldset disabled={submitting} className="min-w-0">
              <legend className="mb-4 flex w-full items-center justify-between gap-2 text-sm font-semibold">친구 정보<span className="text-xs font-normal text-gray-500 dark:text-gray-400"><span className="text-brand-text">*</span> 필수 입력</span></legend>
              <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-2">
                  <Label htmlFor="friend-name" className="text-sm font-medium text-gray-600 dark:text-gray-300">이름 <span className="text-brand-text">*</span></Label>
                  <Input id="friend-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={255} required autoComplete="name" placeholder="친구 이름" className={fieldClass} />
                </div>
                <div className="flex min-w-0 flex-col gap-2">
                  <Label htmlFor="friend-birth" className="text-sm font-medium text-gray-600 dark:text-gray-300">생년월일 <span className="text-brand-text">*</span></Label>
                  <Input id="friend-birth" type="date" value={birth} onChange={(event) => setBirth(event.target.value)} max={getTodayKST()} required autoComplete="bday" className={`${fieldClass} block w-full max-w-full appearance-none dark:[color-scheme:dark] [&::-webkit-date-and-time-value]:min-h-[1.5em] [&::-webkit-date-and-time-value]:text-left [&::-webkit-datetime-edit]:p-0`} />
                </div>
                <div className="flex min-w-0 flex-col gap-2 sm:col-span-2">
                  <Label htmlFor="friend-phone" className="text-sm font-medium text-gray-600 dark:text-gray-300">연락처 <span className="ml-1 text-xs font-normal text-gray-500 dark:text-gray-400">선택</span></Label>
                  <Input id="friend-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={255} autoComplete="tel" placeholder="010-0000-0000" className={fieldClass} />
                </div>
              </div>
            </fieldset>
            <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-3 border-t border-gray-200 pt-6 dark:border-gray-700">
              <legend className="float-left mb-1 w-full text-sm font-semibold">초대한 학생 <span className="ml-1 text-xs font-normal text-gray-500 dark:text-gray-400">선택</span></legend>
              <p id="inviting-student-hint" className="text-xs text-gray-500 dark:text-gray-400">친구를 데려온 학생을 이름으로 찾아주세요.</p>
              <div className="relative">
                <Label htmlFor="inviting-student-search" className="sr-only">초대한 학생 검색</Label>
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-gray-500 dark:text-gray-400" />
                <Input id="inviting-student-search" value={studentSearch} onChange={(event) => { setStudentSearch(event.target.value); setStudentId(""); }} placeholder="학생 이름 검색" autoComplete="off" aria-describedby="inviting-student-hint" disabled={students.isPending || !!students.error} className={`${fieldClass} pl-10`} />
              </div>
              {selectedStudent && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-transparent bg-brand-soft px-3.5 py-3 text-sm text-brand-text" role="status">
                  <span className="flex min-w-0 items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" /><span className="break-all">{studentLabel(selectedStudent)}</span></span>
                  <button type="button" onClick={() => setStudentId("")} className="shrink-0 rounded-md px-1 py-1 text-xs hover:underline">선택 해제</button>
                </div>
              )}
              {!students.isPending && !students.error && studentSearch.trim() && matchingStudents.length > 0 && (
                <ul aria-label="초대한 학생 검색 결과" className="max-h-56 divide-y divide-gray-200 overflow-y-auto rounded-lg border border-gray-200 dark:divide-gray-700 dark:border-gray-700">
                  {matchingStudents.map((student) => (
                    <li key={student.id}>
                      <button type="button" aria-label={studentLabel(student)} onClick={() => { setStudentId(String(student.id)); setStudentSearch(""); }} className="flex w-full items-center gap-3 px-3.5 py-3 text-left text-sm transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand dark:hover:bg-gray-800 dark:focus-visible:bg-gray-800">
                        <span className="min-w-0 flex-1"><span className="block font-medium">{student.name}</span><span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{studentLabel(student).split(" · ")[1] || "생년월일 미등록"}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {students.isPending && <p className="text-xs text-gray-500 dark:text-gray-400">학생 목록을 불러오고 있습니다.</p>}
              {students.error && <p className="text-xs text-amber-700 dark:text-amber-400">학생 목록을 불러오지 못했습니다. 초대한 학생을 지정하지 않고 등록하거나 <button type="button" onClick={() => students.refetch()} className="underline">다시 조회</button>해주세요.</p>}
              {!students.isPending && !students.error && studentSearch.trim() && matchingStudents.length === 0 && <p className="rounded-lg bg-gray-50 px-4 py-4 text-center text-xs text-gray-500 dark:text-gray-400 dark:bg-gray-800">검색된 학생이 없습니다.</p>}
            </fieldset>
            {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400">{error}</p>}
          </div>
          <footer className="flex flex-col-reverse items-center justify-between gap-4 border-t border-gray-200 px-5 py-4 dark:border-gray-700 sm:flex-row sm:px-8 sm:py-5">
            <Link href="/new-friends" className="text-xs text-gray-500 transition-colors hover:text-brand-text dark:text-gray-400">등록된 친구 보기</Link>
            <button type="submit" disabled={submitting || !name.trim() || !birth || birth > getTodayKST()} className="flex h-11 w-full items-center justify-center gap-3 rounded-lg bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400 sm:w-auto">{submitting ? "등록 중..." : "새친구 등록"}</button>
          </footer>
        </form>
      )}
    </section>
  );
}
