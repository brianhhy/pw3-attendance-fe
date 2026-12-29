import type { KeyboardEvent } from "react";

export type Status = "ATTEND" | "LATE" | "ABSENT" | "OTHER" | null;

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

export function classLabel(room: { schoolType: string; grade: number; classNumber: number }) {
  const schools: Record<string, string> = { MIDDLE: "중학교", HIGH: "고등학교", ELEMENTARY: "초등학교" };
  return `${schools[room.schoolType] ?? room.schoolType} ${room.grade}학년 ${room.classNumber}반`;
}

function attendanceRate(present: number, total: number) {
  return total ? Math.round(present / total * 100) : 0;
}

export interface Person {
  id: number;
  name: string;
  status: Status;
  hasFaceImage?: boolean;
  number?: number;
  description?: string;
  role?: string;
  onMark: () => Promise<boolean>;
}

export interface Section {
  title: string;
  teacher?: string;
  people: Person[];
}

export function summary(statuses: Status[]) {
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

export function grouped(sections: Section[], byClass: boolean) {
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
