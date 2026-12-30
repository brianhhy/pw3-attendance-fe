import type { Metadata } from "next";
import { getTodayKST } from "@/app/(shared)/utils/dateUtil";
import AttendancePage from "@/app/components/AttendancePage";
import { designs } from "./menu";
import SidebarGallery from "./SidebarGallery";

export const metadata: Metadata = { title: "사이드바 미리보기 | ChurchMate" };

export default async function SidebarPage({ searchParams }: {
  searchParams: Promise<{ preview?: string }>;
}) {
  const { preview } = await searchParams;
  const design = designs.find(item => item.id === preview);
  return (
    <SidebarGallery preview={design}>
      {design && <AttendancePage embedded live={false} today={getTodayKST()} initialView="simple" />}
    </SidebarGallery>
  );
}
