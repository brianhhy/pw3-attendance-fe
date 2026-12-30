import type { KeyboardEvent } from "react";
import type { AttendanceHistory } from "@/app/(shared)/(api)/student";

export type Mark = "ATTEND" | "LATE" | "ABSENT" | "OTHER";
export type Status = Mark | null;

export const statusLabel = { ATTEND: "출석", LATE: "지각", ABSENT: "결석", OTHER: "기타" };

const consonants = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";

function initials(name: string) {
  return [...name].map((letter) => {
    // 한글 완성형은 초성마다 중성 21개 × 종성 28개 순서로 배치된다.
    const index = Math.floor((letter.charCodeAt(0) - 0xac00) / (21 * 28));
    return consonants[index] ?? letter;
  }).join("");
}

export function matchesName(name: string, query: string) {
  const term = query.replaceAll(" ", "").toLowerCase();
  if (!term || name.replaceAll(" ", "").toLowerCase().includes(term)) return true;
  if (!consonants.includes(term[0])) return false;
  const letters = initials(name);
  return term.length === 1 ? letters.startsWith(term) : letters.includes(term);
}

const shortSchools: Record<string, string> = { MIDDLE: "중", HIGH: "고", ELEMENTARY: "초" };

export function gradeLabel(room: { schoolType: string; grade: number }) {
  return `${shortSchools[room.schoolType] ?? room.schoolType}${room.grade}`;
}

export function classLabel(room: { schoolType: string; grade: number; classNumber: number }) {
  const schools: Record<string, string> = { MIDDLE: "중학교", HIGH: "고등학교", ELEMENTARY: "초등학교" };
  return `${schools[room.schoolType] ?? room.schoolType} ${room.grade}학년 ${room.classNumber}반`;
}

function attendanceRate(present: number, total: number) {
  return total ? Math.round(present / total * 100) : 0;
}

// 선생님에게는 출석 이력이 없다.
export interface Person extends Partial<AttendanceHistory> {
  id: number;
  name: string;
  status: Status;
  hasFaceImage?: boolean;
  number?: number;
  description?: string;
  role?: string;
  // 이후 삭제된 선생님. 과거 기록만 보여주고 체크는 막는다.
  deleted?: boolean;
  // 결석·기타로 기록됐지만 다시 출석할 수 있어 status는 비워 둔 학생의 실제 기록
  recorded?: Mark;
  // 상태를 생략하면 지금 시각으로 출석과 지각을 정한다.
  onMark: (status?: Mark) => Promise<boolean>;
}

export interface Section {
  title: string;
  grade?: string;
  teacher?: string;
  people: Person[];
}

// 카드형 탭 이름. 학급은 학년으로 묶고, 역할은 그대로 쓴다.
export function tabName({ grade, title }: Section) {
  return grade ?? title;
}

const isPresent = (status: Status) => status === "ATTEND" || status === "LATE";

// 배지는 하나만, 먼저 해당하는 것을 보여준다.
export function historyBadge({ status, recorded, longTermAbsent, lastAttendedDate, attendanceStreak = 0, lateStreak = 0 }: Person) {
  if (recorded) return { tone: "absent", label: statusLabel[recorded] };
  if (longTermAbsent && !isPresent(status)) {
    const last = lastAttendedDate?.split("-").slice(1).map(Number).join("/");
    return { tone: "absent", label: `장기 미출석 · ${last ? `마지막 ${last}` : "출석 기록 없음"}` };
  }
  if (lateStreak >= 3) return { tone: "late", label: `${lateStreak}주째 지각` };
  if (attendanceStreak >= 2) return { tone: "streak", label: `${attendanceStreak}주째 출석` };
  return null;
}

// 장기 미출석이면서 아직 나오지 않은 학생은 집계에서 뺀다. 서버 통계와 같은 기준이다.
export function summary(people: Pick<Person, "status" | "longTermAbsent">[]) {
  const statuses = people
    .filter(({ longTermAbsent, status }) => !longTermAbsent || isPresent(status))
    .map(({ status }) => status);
  const attended = statuses.filter((s) => s === "ATTEND").length;
  const late = statuses.filter((s) => s === "LATE").length;
  const remaining = statuses.filter((s) => !s).length;
  const present = attended + late;
  const rate = attendanceRate(present, statuses.length);

  return { attended, late, remaining, present, rate, total: statuses.length };
}

export type Totals = ReturnType<typeof summary>;

export interface RosterBodyProps {
  type: "student" | "teacher";
  preview?: boolean;
  sections: (Section & { totals: Totals })[];
}

export function grouped(sections: Section[], byClass: boolean): Section[] {
  if (byClass) return sections;
  const groups = new Map<string, Person[]>();
  for (const person of sections.flatMap((s) => s.people)) {
    const role = person.role ?? "교사";
    if (!groups.has(role)) groups.set(role, []);
    groups.get(role)!.push(person);
  }
  return Array.from(groups, ([title, people]) => ({ title, people }));
}

export function navigate(event: KeyboardEvent<HTMLUListElement>) {
  const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
  if (!forward && event.key !== "ArrowUp" && event.key !== "ArrowLeft") return;
  const row = (event.target as HTMLElement).closest("li");
  const next = forward ? row?.nextElementSibling : row?.previousElementSibling;
  if (!next) return;
  const target = next.querySelector("button");
  if (target) {
    event.preventDefault();
    target.focus();
  }
}
