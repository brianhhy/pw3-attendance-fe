import type { Metadata } from "next";
import AuthSession from "@/app/(shared)/(components)/AuthSession";
import { getTodayKST } from "@/app/(shared)/utils/dateUtil";
import AttendancePage from "./AttendancePage";
import { resolveView } from "@/components/attendance/views";

export const metadata: Metadata = { title: "출석 체크 | ChurchMate" };

export default async function ComponentsPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; view?: string }>;
}) {
  const { mode, view } = await searchParams;
  const live = mode === "live";
  const page = (
    <AttendancePage live={live} today={getTodayKST()}
      initialView={resolveView(view, live ? "cards" : "simple")} />
  );
  return live ? <AuthSession>{page}</AuthSession> : page;
}
