import type { LeaveReason, TeacherLeave } from "@/app/(shared)/(api)/teacher";

export const leaveReasons: Record<LeaveReason, string> = { MILITARY: "입대", STUDY_ABROAD: "유학", OTHER: "기타" };

// 예: "휴직 중 · 유학 (3/7 복귀)"
export function leaveLabel({ reason, returnDate }: TeacherLeave) {
  const back = returnDate?.split("-").slice(1).map(Number).join("/");
  return `휴직 중 · ${leaveReasons[reason]}${back ? ` (${back} 복귀)` : ""}`;
}
