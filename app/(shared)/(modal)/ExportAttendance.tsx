"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAttendanceReport } from "../(api)/attendance";
import { queryKeys } from "../(api)/queryKeys";
import useAttendanceStore from "../(store)/attendanceStore";
import { Copy, Check } from "lucide-react";

interface ClassSection {
  name: string;
  students: string[];
}

interface AttendanceReport {
  rawText: string;
  date: string;
  studentCount: string;
  teacherCount: string;
  classes: ClassSection[];
}

interface ExportAttendanceProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function parseReport(text: string): AttendanceReport {
  const lines = text.split("\n");
  const result: AttendanceReport = {
    rawText: text,
    date: "",
    studentCount: "",
    teacherCount: "",
    classes: [],
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^\d{4}[.\-/]\d{2}[.\-/]\d{2}/.test(trimmed)) {
      result.date = trimmed;
    } else if (trimmed.startsWith("학생:")) {
      result.studentCount = trimmed.replace("학생:", "").trim();
    } else if (trimmed.startsWith("선생님")) {
      result.teacherCount = trimmed.split(":")[1]?.trim() ?? "";
    } else if (trimmed.includes(":")) {
      const colonIdx = trimmed.indexOf(":");
      const className = trimmed.slice(0, colonIdx).trim();
      const studentsStr = trimmed.slice(colonIdx + 1).trim();
      if (studentsStr) {
        const students = studentsStr.split(",").map((s) => s.trim()).filter(Boolean);
        result.classes.push({ name: className, students });
      }
    }
  }

  return result;
}

function getGradeOrder(className: string) {
  const m = className.match(/^(중|고)\s*(\d)/);
  if (!m) return 999;
  return (m[1] === "중" ? 0 : 3) + parseInt(m[2]);
}

export default function ExportAttendance({ open, onOpenChange }: ExportAttendanceProps) {
  const { selectedDate } = useAttendanceStore();
  const [copied, setCopied] = useState(false);

  const { data: reportData, isLoading } = useQuery({
    queryKey: queryKeys.attendanceReport(selectedDate),
    queryFn: async () => {
      const text = await getAttendanceReport(selectedDate);
      return parseReport(text);
    },
    enabled: open,
  });

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open]);

  const getFilteredClasses = () => {
    if (!reportData) return [];
    return [...reportData.classes].sort(
      (a, b) => getGradeOrder(a.name) - getGradeOrder(b.name)
    );
  };

  const handleCopyToClipboard = async () => {
    if (!reportData) return;

    const text = reportData.rawText;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("클립보드 복사 실패:", error);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2" />
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/5" />
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (!reportData) {
      return (
        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
          출석 데이터를 불러올 수 없습니다.
        </div>
      );
    }

    const filteredClasses = getFilteredClasses();

    if (filteredClasses.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full py-8">
          <p className="text-gray-500 dark:text-gray-400 text-sm">출석한 인원이 없습니다.</p>
        </div>
      );
    }

    return (
      <div className="pb-4">
        {/* 요약 헤더 */}
        {(reportData.studentCount || reportData.teacherCount) && (
          <div className="flex gap-4 mb-4 text-sm text-gray-500 dark:text-gray-400">
            {reportData.studentCount && <span>학생 {reportData.studentCount}</span>}
            {reportData.teacherCount && <span>선생님(헬퍼 포함) {reportData.teacherCount}</span>}
          </div>
        )}

        {filteredClasses.map((cls, i) => (
            <div key={i} className="border-b border-gray-200 py-4 last:border-b-0 dark:border-gray-700">
              <h3 className="mb-2 text-sm font-semibold">{cls.name}</h3>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {cls.students.map((student, j) => (
                  <span key={j} className="text-sm text-gray-700 dark:text-gray-300">
                    {student}
                  </span>
                ))}
              </div>
            </div>
        ))}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={true}
        className="sm:max-w-2xl sm:h-[80vh] bg-white dark:bg-gray-900 flex flex-col"
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{selectedDate} 출석부</DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">{renderContent()}</div>

        <button
          onClick={handleCopyToClipboard}
          disabled={isLoading || !reportData}
          className="flex h-10 shrink-0 items-center justify-center gap-2 self-end px-4 max-sm:w-full bg-brand text-white rounded-lg hover:bg-brand-strong disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" />
              <span className="text-sm">복사됨</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span className="text-sm">출석부 복사</span>
            </>
          )}
        </button>
      </DialogContent>
    </Dialog>
  );
}
