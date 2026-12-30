import type { Metadata } from "next";

export const metadata: Metadata = { title: "ChurchMate | 대시보드" };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
