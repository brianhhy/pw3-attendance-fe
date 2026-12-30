"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Download, Loader2, RefreshCw } from "lucide-react";
import {
  generateMonthlyAttendanceReport,
  getCachedMonthlyAttendanceReport,
  type MonthlyAttendanceReportRequest,
  type MonthlyAttendanceReportResponse,
} from "../../(shared)/(api)/monthlyReport";
import { queryKeys } from "../../(shared)/(api)/queryKeys";

const DEFAULT_WEAK_CLASS_THRESHOLD = 60;

const getInitialYearMonth = () => {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
};

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  return "보고서 요청 중 오류가 발생했습니다.";
};

export default function MonthlyReportPage() {
  const initialYearMonth = useMemo(() => getInitialYearMonth(), []);
  const queryClient = useQueryClient();
  const reportRef = useRef<HTMLElement | null>(null);
  const [year, setYear] = useState(initialYearMonth.year);
  const [month, setMonth] = useState(initialYearMonth.month);
  const [schoolYear, setSchoolYear] = useState(initialYearMonth.year);
  const [weakClassThreshold, setWeakClassThreshold] = useState(DEFAULT_WEAK_CLASS_THRESHOLD);

  const reportParams: MonthlyAttendanceReportRequest = useMemo(
    () => ({
      year,
      month,
      schoolYear,
      weakClassThreshold,
    }),
    [year, month, schoolYear, weakClassThreshold]
  );

  const reportQueryKey = queryKeys.monthlyAttendanceReport(year, month, schoolYear, weakClassThreshold);

  const {
    data: cachedReport,
    isLoading: isCacheLoading,
    isFetching: isCacheFetching,
    error: cacheError,
  } = useQuery({
    queryKey: reportQueryKey,
    queryFn: () => getCachedMonthlyAttendanceReport(reportParams),
    retry: false,
  });

  const { mutate: generateReport, data: generatedReport, isPending: isGenerating, error: generateError } = useMutation({
    mutationFn: () => generateMonthlyAttendanceReport(reportParams),
    onSuccess: (response) => {
      queryClient.setQueryData(reportQueryKey, response);
    },
  });

  const report: MonthlyAttendanceReportResponse | null = generatedReport ?? cachedReport ?? null;
  const hasReport = Boolean(report?.markdown);
  const isBusy = isCacheLoading || isGenerating;

  const handleDownloadPdf = () => {
    if (!reportRef.current || !report) return;

    const printWindow = window.open("", "_blank", "width=960,height=720");
    if (!printWindow) return;

    const title = `${report.year}년 ${report.month}월 월별 출석 보고서`;
    const reportHtml = reportRef.current.innerHTML;

    printWindow.document.write(`
      <!doctype html>
      <html lang="ko">
        <head>
          <meta charset="utf-8" />
          <title>${title}</title>
          <style>
            @font-face {
              font-family: Pretendard;
              src: url("${window.location.origin}/fonts/PretendardVariable.woff2") format("woff2");
              font-weight: 45 920;
            }
            @page { size: A4; margin: 16mm; }
            * { box-sizing: border-box; }
            body {
              margin: 0;
              color: #111827;
              font-family: Pretendard, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif;
              font-size: 12px;
              line-height: 1.6;
            }
            header {
              margin-bottom: 24px;
              padding-bottom: 14px;
              border-bottom: 2px solid #2C79FF;
            }
            header h1 {
              margin: 0;
              font-size: 24px;
              line-height: 1.3;
            }
            header p {
              margin: 6px 0 0;
              color: #4B5563;
              font-size: 12px;
            }
            h1 { margin: 0 0 16px; font-size: 22px; line-height: 1.35; }
            h2 { margin: 24px 0 10px; font-size: 18px; line-height: 1.4; }
            h3 { margin: 18px 0 8px; font-size: 15px; line-height: 1.4; }
            p { margin: 8px 0; color: #374151; }
            ul, ol { margin: 8px 0 8px 20px; padding: 0; }
            li { margin: 2px 0; }
            strong { color: #030712; font-weight: 700; }
            blockquote {
              margin: 12px 0;
              border-left: 2px solid #2C79FF;
              background: #f5f7fb;
              padding: 8px 12px;
              color: #374151;
            }
            code {
              border-radius: 4px;
              background: #eef1f6;
              padding: 1px 4px;
              font-size: 11px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              table-layout: fixed;
              margin: 14px 0;
              font-size: 9px;
              page-break-inside: auto;
            }
            tr { page-break-inside: avoid; page-break-after: auto; }
            th, td {
              border: 1px solid #e3e8f0;
              padding: 5px 4px;
              text-align: center;
              vertical-align: middle;
              word-break: keep-all;
              overflow-wrap: anywhere;
            }
            th {
              background: #f5f7fb;
              color: #111827;
              font-weight: 700;
            }
            td { color: #374151; }
          </style>
        </head>
        <body>
          <header>
            <h1>${title}</h1>
            <p>${report.schoolYear}학년도 · 취약 반 기준 ${weakClassThreshold}%</p>
          </header>
          <main>${reportHtml}</main>
          <script>
            window.addEventListener("load", () => {
              document.fonts.ready.then(() => window.print());
            });
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <h1 className="text-2xl font-bold text-foreground">월별 출석 보고서</h1>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-400">
            기준 연도
            <input type="number" min="2020" max="2100" value={year} onChange={(event) => setYear(Number(event.target.value))} className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm tabular-nums text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 w-24" />
          </label>
          <label className="flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-400">
            기준 월
            <select value={month} onChange={(event) => setMonth(Number(event.target.value))} className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm tabular-nums text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 w-24">
              {Array.from({ length: 12 }, (_, index) => index + 1).map((monthValue) => (
                <option key={monthValue} value={monthValue}>{monthValue}월</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-400">
            학년도
            <input type="number" min="2020" max="2100" value={schoolYear} onChange={(event) => setSchoolYear(Number(event.target.value))} className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm tabular-nums text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 w-24" />
          </label>
          <label className="flex flex-col gap-2 text-sm text-gray-600 dark:text-gray-400">
            취약 반 기준 (%)
            <input type="number" min="0" max="100" value={weakClassThreshold} onChange={(event) => setWeakClassThreshold(Number(event.target.value))} className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm tabular-nums text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 w-28" />
          </label>
        </div>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-6 py-4 dark:border-gray-700 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium text-foreground">{year}년 {month}월 · {schoolYear}학년도</span>
            {isCacheFetching && !isCacheLoading && <span className="ml-3">저장된 보고서 확인 중</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleDownloadPdf} disabled={!hasReport} className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800">
              <Download className="h-4 w-4" strokeWidth={1.5} />
              PDF 다운로드
            </button>
            <button type="button" onClick={() => queryClient.invalidateQueries({ queryKey: reportQueryKey })} disabled={isBusy} className="inline-flex h-10 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800">
              <RefreshCw className={`h-4 w-4 ${isCacheFetching ? "animate-spin" : ""}`} strokeWidth={1.5} />
              다시 조회
            </button>
            <button
              type="button"
              onClick={() => generateReport()}
              disabled={isBusy}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isGenerating && <Loader2 className="h-4 w-4 animate-spin" />}
              {isGenerating ? "생성 중" : hasReport ? "보고서 다시 생성" : "보고서 생성"}
            </button>
          </div>
        </div>

        <div className="min-h-96 p-6">
          {(cacheError || generateError) && (
            <p role="alert" className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-400">
              {getErrorMessage(generateError ?? cacheError)}
            </p>
          )}
          {isCacheLoading ? (
            <p role="status" className="py-32 text-center text-sm text-gray-600 dark:text-gray-400">저장된 보고서를 확인하고 있습니다.</p>
          ) : hasReport ? (
            <article ref={reportRef} className="monthly-report-markdown max-w-none text-gray-800 dark:text-gray-200">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{report?.markdown ?? ""}</ReactMarkdown>
            </article>
          ) : (
            <div className="py-32 text-center">
              <h2 className="font-semibold text-foreground">저장된 보고서가 없습니다</h2>
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">연도와 월을 고른 뒤 보고서 생성을 누르면 여기에 표시됩니다.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
