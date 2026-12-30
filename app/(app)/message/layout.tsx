import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ChurchMate | 메시지 페이지",
  description: "학생과 학부모에게 메시지를 보냅니다.",
};

export default function MessageLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
