import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  getStudentAttendances,
  markStudentAttendance,
  type AttendanceClassItem,
} from "../(api)/attendance";
import {
  getStudentClassesByYear,
  type AttendanceHistory,
  type StudentClassItem,
  type StudentClassStudentItem,
} from "../(api)/student";
import { queryKeys } from "../(api)/queryKeys";
import { getSchoolYear } from "../utils/dateUtil";

export interface ClassData {
  id?: number;
  schoolType: string;
  grade: number;
  classNumber: number;
  className: string;
  teacherName: string;
  students: Array<{
    id: number;
    name: string;
    status?: "attended" | "late" | "absent" | "other";
  } & AttendanceHistory>;
}

type AttendanceStatus = "attended" | "late" | "absent" | "other";

const mapStatus = (status: string): AttendanceStatus | undefined => {
  const upper = status.toUpperCase();
  if (upper === "ATTEND") return "attended";
  if (upper === "LATE") return "late";
  if (upper === "ABSENT") return "absent";
  if (upper === "OTHER") return "other";
  return undefined;
};

const buildStatusMap = (classes: AttendanceClassItem[]) =>
  new Map(classes.flatMap(({ students }) =>
    (students ?? []).map(({ studentId, status }) => [studentId, status] as const)));

const getSchoolTypePriority = (schoolType: string) => {
  if (schoolType === "MIDDLE") return 1;
  if (schoolType === "ELEMENTARY") return 2;
  if (schoolType === "HIGH") return 3;
  return 4;
};

// keepPrevious: 새 날짜를 불러오는 동안 이전 날짜 명단을 남겨둔다. isPlaceholderData로 구분한다.
export function useStudentAttendanceQuery(date: string, { keepPrevious = false } = {}) {
  return useQuery({
    placeholderData: keepPrevious ? keepPreviousData : undefined,
    queryKey: queryKeys.studentAttendance(date),
    queryFn: async (): Promise<ClassData[]> => {
      const schoolYear = getSchoolYear(date);
      const [classResponse, attendanceResponse] = await Promise.all([
        getStudentClassesByYear(schoolYear, date),
        getStudentAttendances(schoolYear, date),
      ]);

      const statuses = buildStatusMap(attendanceResponse);

      const transformed = classResponse.map((classItem: StudentClassItem) => {
        const students =
          classItem.students?.map((student: StudentClassStudentItem) => {
            const status = statuses.get(student.studentId);
            return {
              id: student.studentId,
              name: student.studentName,
              status: status ? mapStatus(status) : undefined,
              longTermAbsent: student.longTermAbsent,
              lastAttendedDate: student.lastAttendedDate,
              attendanceStreak: student.attendanceStreak,
              lateStreak: student.lateStreak,
            };
          }) ?? [];

        return {
          id: classItem.classRoomId,
          schoolType: classItem.schoolType,
          grade: classItem.grade,
          classNumber: classItem.classNumber,
          className:
            classItem.className ||
            `${classItem.grade}학년 ${classItem.classNumber}반`,
          teacherName: classItem.teacherName || "담임 미지정",
          students,
        };
      });

      return transformed.sort((a, b) => {
        const pa = getSchoolTypePriority(a.schoolType);
        const pb = getSchoolTypePriority(b.schoolType);
        if (pa !== pb) return pa - pb;
        if (a.grade !== b.grade) return a.grade - b.grade;
        return a.classNumber - b.classNumber;
      });
    },
  });
}

export function useMarkStudentAttendance(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      studentId,
      status,
    }: {
      studentId: number;
      status: "ATTEND" | "LATE" | "ABSENT" | "OTHER";
    }) => markStudentAttendance(studentId, date, getSchoolYear(date), status),

    onMutate: async ({ studentId, status }) => {
      await queryClient.cancelQueries({
        queryKey: queryKeys.studentAttendance(date),
      });

      const snapshot = queryClient.getQueryData<ClassData[]>(
        queryKeys.studentAttendance(date)
      );

      const mappedStatus = mapStatus(status) ?? "attended";

      queryClient.setQueryData<ClassData[]>(
        queryKeys.studentAttendance(date),
        (old) =>
          old?.map((classItem) => ({
            ...classItem,
            students: classItem.students.map((student) =>
              student.id === studentId
                ? { ...student, status: mappedStatus }
                : student
            ),
          })) ?? []
      );

      return { snapshot };
    },

    onError: (_err, _variables, context) => {
      if (context?.snapshot) {
        queryClient.setQueryData(
          queryKeys.studentAttendance(date),
          context.snapshot
        );
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.dailySummary(date) });
      queryClient.invalidateQueries({
        queryKey: queryKeys.studentAttendance(date),
      });
    },
  });
}

export const getStudentAttendanceErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.code === "STUDENT_CLASS_NOT_FOUND") {
      return "이 학년도에 배정된 반이 없는 학생입니다.";
    }
    if (error.response?.status === 400) {
      const serverMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "잘못된 요청입니다.";
      return `잘못된 요청입니다: ${serverMessage}`;
    }
    if (error.response?.status === 500) {
      return "서버 오류가 발생했습니다. 날짜가 올바른지 확인해주세요.";
    }
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
  }
  if (error instanceof Error) return error.message;
  return "출석 체크 중 오류가 발생했습니다.";
};
