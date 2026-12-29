import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import SpotlightCard from "@/app/(shared)/(components)/SpotlightCard";
import { formatAttendanceWeek } from "@/app/(shared)/utils/dateUtil";
import { countAttendance, type AttendanceStatus } from "./attendanceStats";

interface Props {
  title: string;
  Icon: LucideIcon;
  sunday: string;
  statuses: AttendanceStatus[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}

export default function AttendanceCard({ title, Icon, sunday, statuses, isPending, isError, onRetry }: Props) {
  const stats = countAttendance(statuses);
  const items = [
    { label: "출석", value: stats.ATTEND, color: "text-emerald-500" },
    { label: "지각", value: stats.LATE, color: "text-amber-500" },
    { label: "미입력", value: stats.unrecorded, color: "text-gray-500 dark:text-gray-400" },
  ];
  // 직접 결석·기타로 기록한 사람은 위 세 항목에 들어가지 않으므로 따로 알린다.
  const others = [
    stats.ABSENT > 0 && `결석 ${stats.ABSENT}명`,
    stats.OTHER > 0 && `기타 ${stats.OTHER}명`,
  ].filter(Boolean).join(", ");

  return (
    <SpotlightCard className="p-6 w-full flex flex-col gap-4" spotlightColor="rgba(44, 121, 255, 0.15)">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <Icon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            {title}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{formatAttendanceWeek(sunday)}</p>
        </div>
        <Link
          href="/attendance"
          className="flex shrink-0 items-center gap-1.5 px-4 py-2 bg-[#EAF1FF] dark:bg-gray-700 text-[#467FE0] dark:text-white text-sm font-semibold rounded-xl hover:bg-[#D6E4FF] dark:hover:bg-gray-600 transition-colors"
        >
          출석 체크 <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {isError ? (
        <div role="alert" className="flex min-h-[56px] items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
          출석 현황을 불러오지 못했습니다.
          <button type="button" onClick={onRetry} className="font-semibold text-[#2C79FF] hover:underline">다시 시도</button>
        </div>
      ) : (
        <dl className="flex gap-8" aria-busy={isPending}>
          {items.map(({ label, value, color }) => (
            <div key={label}>
              <dt className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</dt>
              {isPending ? (
                <dd className="h-9 w-12 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse" />
              ) : (
                <dd className={`text-3xl font-bold tabular-nums ${color}`}>{value}</dd>
              )}
            </div>
          ))}
        </dl>
      )}

      <p className="min-h-4 text-xs text-gray-500 dark:text-gray-400">
        {isPending || isError ? null : others ? `이 밖에 ${others}이 있습니다.` : "매주 일요일만 집계합니다."}
      </p>
      <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-800">
        <span className="text-sm text-gray-500 dark:text-gray-400">출석률 (지각 포함)</span>
        {isPending ? (
          <div className="h-5 w-10 bg-gray-200 dark:bg-gray-700 rounded-full animate-pulse" />
        ) : (
          <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{isError ? "-" : `${stats.rate}%`}</span>
        )}
      </div>
    </SpotlightCard>
  );
}
