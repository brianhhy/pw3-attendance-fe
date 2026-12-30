import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ChurchMate | 관리 페이지",
  description: "새로운 학생과 선생님을 추가하고 출석 상태를 관리하세요.",
};

export default function ManagementLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
