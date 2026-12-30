"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { getClassRooms } from "@/app/(shared)/(api)/classroom";
import { changeStudentClass } from "@/app/(shared)/(api)/matching";
import { queryKeys } from "@/app/(shared)/(api)/queryKeys";
import { getSchoolYear, getTodayKST } from "@/app/(shared)/utils/dateUtil";
import { classLabel } from "@/components/attendance/rosterData";

export interface Room {
  schoolType: string;
  grade: number;
  classNumber: number;
}

interface Props {
  studentId: number;
  classesByYear?: Record<string, Room[]> | null;
}

const schoolOrder = ["ELEMENTARY", "MIDDLE", "HIGH"];

// 올해 배정된 반을 다른 반으로 바꾼다. 처음 배정은 대시보드의 반 배정하기에서 한다.
export default function StudentClassChange({ studentId, classesByYear }: Props) {
  const queryClient = useQueryClient();
  const schoolYear = getSchoolYear(getTodayKST());
  const [current, setCurrent] = useState(classesByYear?.[schoolYear]?.[0]);
  const [editing, setEditing] = useState(false);

  const { data: rooms = [], isPending, isError, refetch } = useQuery({
    queryKey: queryKeys.classRooms(),
    queryFn: getClassRooms,
    enabled: editing,
    select: (data) => [...data].sort((a, b) =>
      schoolOrder.indexOf(a.schoolType) - schoolOrder.indexOf(b.schoolType) || a.grade - b.grade || a.classNumber - b.classNumber),
  });
  const { mutate, isPending: saving, error, reset } = useMutation({
    mutationFn: (classRoomId: number) => changeStudentClass({ studentId, classRoomId, schoolYear }),
    onSuccess: (_data, classRoomId) => {
      setCurrent(rooms.find(({ id }) => id === classRoomId));
      setEditing(false);
      for (const queryKey of [
        queryKeys.students(), queryKeys.studentsList(), queryKeys.classesByYear(schoolYear), ["student-attendance"],
      ]) void queryClient.invalidateQueries({ queryKey });
    },
  });

  const label = current ? classLabel(current) : null;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutate(Number(new FormData(event.currentTarget).get("classRoomId")));
  };

  return (
    <section aria-label="반" className="my-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 p-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium text-gray-700 dark:text-gray-200">{schoolYear}학년도 · {label ?? "배정된 반 없음"}</p>
        {current && !editing ? (
          <Button type="button" size="sm" variant="outline" onClick={() => { reset(); setEditing(true); }}>반 변경</Button>
        ) : null}
      </div>
      {editing ? (
        <form onSubmit={submit} className="mt-3 grid gap-3 border-t border-gray-100 dark:border-gray-700 pt-3">
          {isError ? (
            <p role="alert" className="text-red-600 dark:text-red-400">
              반 목록을 불러오지 못했습니다. <button type="button" className="underline" onClick={() => { void refetch(); }}>다시 시도</button>
            </p>
          ) : (
            <select name="classRoomId" aria-label="새 반" required defaultValue="" disabled={isPending}
              className="h-10 w-full rounded-md bg-gray-100 dark:bg-gray-800 px-3 outline-none focus-visible:ring-2 focus-visible:ring-[#5E99FF]">
              <option value="" disabled>{isPending ? "불러오는 중입니다." : "새 반을 선택하세요"}</option>
              {rooms.filter((room) => classLabel(room) !== label).map((room) => (
                <option key={room.id} value={room.id}>{classLabel(room)}{room.teacherName ? ` (${room.teacherName})` : ""}</option>
              ))}
            </select>
          )}
          <p className="text-xs text-gray-500 dark:text-gray-400">출석 기록은 그대로 유지되고, 올해 지난 날짜를 조회해도 새 반의 학생으로 나옵니다.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>취소</Button>
            <Button type="submit" size="sm" disabled={saving || isPending || isError} className="bg-[#2C79FF] text-white hover:bg-[#1c5fdc]">
              {saving ? "저장 중..." : "변경하기"}
            </Button>
          </div>
          {error ? (
            <p role="alert" className="text-red-600 dark:text-red-400">
              {(isAxiosError(error) && error.response?.data?.message) || "반을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요."}
            </p>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
