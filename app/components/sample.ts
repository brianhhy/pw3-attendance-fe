import type { ClassData } from "@/app/(shared)/(hooks)/useStudentAttendance";
import type { TeacherAttendanceStatuses } from "@/app/(shared)/(hooks)/useTeacherAttendance";
import type { Teacher } from "@/components/attendance/AttendanceBoard";

export interface Sample {
  classes: ClassData[];
  statuses: TeacherAttendanceStatuses;
}

const rooms = [
  ["김지현", "강민준", "김서연", "박시우", "이하은", "정도윤", "최지안", "한예준", "홍서아"],
  ["이준호", "고유진", "권하준", "김지우", "문채원", "백지훈", "송현우", "윤수빈", "임다은"],
  ["박서윤", "김도현", "남예린", "류지호", "박유나", "서준혁", "오하린", "이건우", "정수아"],
  ["최민석", "강현준", "김지민", "노은서", "손지원", "신서준", "안나윤", "양시온", "이예은"],
];

// 실제 규모(22개 학급)에 맞춰 나머지 명단은 성과 이름을 조합해 채운다.
const surnames = [..."김이박최정강조윤장임한오서신권황안송류홍"];
const givenNames = [
  "가온", "나은", "도겸", "라희", "민재", "보민", "서율", "승현", "아린", "연우", "예나", "우진",
  "유찬", "은호", "재윤", "주아", "지율", "채은", "태오", "하람", "해인", "현서", "혜원",
];
while (rooms.length < 22) {
  const start = rooms.length * 9;
  rooms.push(Array.from({ length: 9 }, (_, i) =>
    surnames[(start + i) % surnames.length] + givenNames[(start + i) % givenNames.length]));
}

const roomInfos = [4, 4, 4, 4, 3, 3].flatMap((count, index) =>
  Array.from({ length: count }, (_, i) => ({
    schoolType: index < 3 ? "MIDDLE" : "HIGH",
    grade: index % 3 + 1,
    classNumber: i + 1,
  })));
const roomInfo = (index: number) => roomInfos[index];

export const teachers: Teacher[] = [
  ...rooms.map(([name], index) => ({
    id: -index - 1,
    name,
    classesByYear: Object.fromEntries([0, 1].map((ago) => [new Date().getFullYear() - ago, [roomInfo(index)]])),
  })),
  { id: -101, name: "정하늘", teacherType: "HELPER" },
  { id: -102, name: "한도윤", teacherType: "PASTOR" },
  { id: -103, name: "오수진", teacherType: "TEACHER" },
  { id: -104, name: "윤성민", teacherType: "HELPER" },
];

// 음수 ID를 사용해 실제 조회 캐시와 분리한다.
const attendance = ["AOALOAAA", "OAAOAALO", "LAOAAAOA", "AAOALOAA"];
const teacherAttendance = ["ATTEND", undefined, "ATTEND", "LATE", undefined, "ATTEND", "ATTEND", "ATTEND"];

const history = (seed: number, state: string) => {
  const longTermAbsent = state === "O" && seed % 3 === 0;
  return {
    longTermAbsent,
    lastAttendedDate: longTermAbsent ? (seed % 2 ? "2026-11-08" : null) : "2026-12-20",
    attendanceStreak: longTermAbsent ? 0 : seed % 6,
    lateStreak: state === "L" && seed % 2 ? 3 : 0,
  };
};

export const sample: Sample = {
  classes: rooms.map(([teacherName, ...names], index) => ({
    ...roomInfo(index),
    id: -index - 1,
    className: `${roomInfo(index).grade}학년 ${roomInfo(index).classNumber}반`,
    teacherName,
    students: names.map((name, i) => {
      const id = -(index * 100 + i + 1);
      const state = attendance[index % attendance.length][i];
      return { id, name, ...history(index + i, state), status: state === "A" ? "attended" : state === "L" ? "late" : undefined };
    }),
  })),
  statuses: Object.fromEntries(teachers.map(({ id }, index) => [id, { status: teacherAttendance[index % teacherAttendance.length] }])),
};
