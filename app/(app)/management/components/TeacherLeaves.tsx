"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import {
  addTeacherLeave,
  deleteTeacherLeave,
  getTeacherLeaves,
  updateTeacherLeave,
  type LeaveReason,
  type TeacherLeave,
  type TeacherLeaveInput,
} from "@/app/(shared)/(api)/teacher";
import { getTodayKST } from "@/app/(shared)/utils/dateUtil";
import { leaveReasons } from "./leaveLabel";

const field = "border-0 bg-gray-100 dark:bg-gray-800 focus-visible:border-2 focus-visible:border-[#5E99FF] focus-visible:ring-0";
const textButton = "text-xs font-medium text-gray-500 dark:text-gray-400 hover:underline disabled:opacity-50";
const primary = "bg-[#2C79FF] text-white hover:bg-[#1c5fdc]";

type Mode =
  | { type: "add" }
  | { type: "edit" | "return" | "delete"; leave: TeacherLeave };

// 교사 상세에서 휴직을 등록하고 복귀 처리한다. 예정된 휴직까지 보이도록 전체 기록을 따로 조회한다.
export default function TeacherLeaves({ teacherId }: { teacherId: number }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode | null>(null);
  const today = getTodayKST();

  const { data: leaves = [], isPending, isError, refetch } = useQuery({
    queryKey: queryKeys.teacherLeaves(teacherId),
    queryFn: () => getTeacherLeaves(teacherId),
  });
  const current = leaves.find(({ startDate, returnDate }) => startDate <= today && (!returnDate || today < returnDate));

  const { mutate, isPending: saving, error, reset } = useMutation({
    mutationFn: async ({ target, input }: { target: Mode; input?: TeacherLeaveInput }) => {
      if (target.type === "delete") await deleteTeacherLeave(teacherId, target.leave.id);
      else if (target.type === "add") await addTeacherLeave(teacherId, input!);
      else await updateTeacherLeave(teacherId, target.leave.id, input!);
    },
    onSuccess: () => {
      setMode(null);
      // 휴직 기간은 과거 날짜의 명단과 통계에도 소급 적용된다.
      for (const queryKey of [
        queryKeys.teacherLeaves(teacherId), queryKeys.teachers(), queryKeys.teachersList(),
        ["teacher-attendance"], queryKeys.dailySummary(),
      ]) void queryClient.invalidateQueries({ queryKey });
    },
  });

  const open = (next: Mode | null) => { reset(); setMode(next); };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!mode || mode.type === "delete") return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    // 수정 API는 전체를 덮어쓰므로 복귀 처리에도 기존 값을 함께 보낸다.
    const input: TeacherLeaveInput = mode.type === "return"
      ? { startDate: mode.leave.startDate, reason: mode.leave.reason, memo: mode.leave.memo, returnDate: text("returnDate") }
      : { startDate: text("startDate"), reason: text("reason") as LeaveReason, memo: text("memo") || null, returnDate: text("returnDate") || null };
    mutate({ target: mode, input });
  };

  const message = error
    ? (isAxiosError(error) && error.response?.data?.message) || "저장하지 못했습니다. 잠시 후 다시 시도해 주세요."
    : null;
  const edited = mode?.type === "edit" ? mode.leave : null;

  return (
    <section aria-label="휴직" className="my-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 p-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium text-gray-700 dark:text-gray-200">
          {isPending ? "휴직 기록을 불러오는 중입니다."
            : isError ? "휴직 기록을 불러오지 못했습니다."
            : current ? `휴직 중 · ${leaveReasons[current.reason]}` : "휴직 중이 아님"}
        </p>
        {isError ? (
          <Button type="button" size="sm" variant="outline" onClick={() => { void refetch(); }}>다시 시도</Button>
        ) : isPending || mode ? null : (
          <Button type="button" size="sm" className={primary}
            onClick={() => open(current ? { type: "return", leave: current } : { type: "add" })}>
            {current ? "복귀 처리" : "휴직 처리"}
          </Button>
        )}
      </div>

      {mode && mode.type !== "delete" ? (
        <form key={`${mode.type}-${edited?.id ?? ""}`} onSubmit={submit} className="mt-3 grid gap-3 border-t border-gray-100 dark:border-gray-700 pt-3">
          {mode.type === "return" ? (
            <div className="grid gap-2">
              <Label htmlFor="leaveReturn">복귀일 (다시 나오는 첫날)</Label>
              <Input id="leaveReturn" name="returnDate" type="date" required defaultValue={today} className={field} />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="leaveStart">시작일 *</Label>
                  <Input id="leaveStart" name="startDate" type="date" required defaultValue={edited?.startDate ?? today} className={field} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="leaveReason">사유 *</Label>
                  <select id="leaveReason" name="reason" required defaultValue={edited?.reason ?? ""}
                    className="h-9 w-full rounded-md bg-gray-100 dark:bg-gray-800 px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#5E99FF]">
                    <option value="" disabled>선택하세요</option>
                    {Object.entries(leaveReasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="leaveReturn">복귀 예정일 (모르면 비워두세요)</Label>
                <Input id="leaveReturn" name="returnDate" type="date" defaultValue={edited?.returnDate ?? ""} className={field} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="leaveMemo">메모</Label>
                <Input id="leaveMemo" name="memo" defaultValue={edited?.memo ?? ""} placeholder="예: 2028년 8월 전역 예정" className={field} />
              </div>
            </>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => open(null)}>취소</Button>
            <Button type="submit" size="sm" disabled={saving} className={primary}>
              {saving ? "저장 중..." : mode.type === "return" ? "복귀 처리" : mode.type === "edit" ? "수정하기" : "휴직 처리"}
            </Button>
          </div>
        </form>
      ) : null}

      {leaves.length ? (
        <ul className="mt-3 grid gap-2 border-t border-gray-100 dark:border-gray-700 pt-3">
          {leaves.map((leave) => (
            <li key={leave.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="tabular-nums text-gray-700 dark:text-gray-300">
                    {leave.startDate} ~ {leave.returnDate ? `${leave.returnDate} 복귀` : "복귀 미정"} · {leaveReasons[leave.reason]}
                    {leave.startDate > today ? " (예정)" : ""}
                  </p>
                  {leave.memo ? <p className="text-xs text-gray-500 dark:text-gray-400 break-words">{leave.memo}</p> : null}
                </div>
                <div className="flex shrink-0 gap-3">
                  <button type="button" className={textButton} disabled={saving} onClick={() => open({ type: "edit", leave })}>수정</button>
                  <button type="button" className={textButton} disabled={saving} onClick={() => open({ type: "delete", leave })}>삭제</button>
                </div>
              </div>
              {mode?.type === "delete" && mode.leave.id === leave.id ? (
                <div className="mt-2 rounded-lg bg-red-50 dark:bg-red-950/40 p-3 text-xs text-gray-700 dark:text-gray-200">
                  잘못 등록한 기록만 삭제해 주세요. 삭제하면 쉬던 기간이 모두 미체크로 잡힙니다. 돌아온 선생님은 복귀 처리를 이용해 주세요.
                  <div className="mt-2 flex justify-end gap-2">
                    <Button type="button" size="sm" variant="ghost" onClick={() => open(null)}>취소</Button>
                    <Button type="button" size="sm" disabled={saving} className="bg-red-500 text-white hover:bg-red-600" onClick={() => mutate({ target: mode })}>기록 삭제</Button>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {message ? <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{message}</p> : null}
    </section>
  );
}
