"use client"

import { useEffect } from "react"
import { CheckCircle2, XCircle } from "lucide-react"

interface AlertProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  type: "success" | "error"
  title?: string
  message: string
  duration?: number // 자동 닫힘 시간 (ms), 0이면 자동 닫히지 않음
}

export default function Alert({ open, onOpenChange, type, title, message, duration = 2000 }: AlertProps) {
  useEffect(() => {
    if (open && duration > 0) {
      const timer = setTimeout(() => {
        onOpenChange(false)
      }, duration)

      return () => clearTimeout(timer)
    }
  }, [open, duration, onOpenChange])

  const isSuccess = type === "success"
  const alertTitle = title || (isSuccess ? "성공" : "오류")

  if (!open) return null

  return (
    <>
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-fade-in-slide-down">
        <div
          className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-md border dark:bg-gray-900 ${
            isSuccess ? "bg-white border-gray-200 dark:border-gray-700" : "bg-white border-red-300 dark:border-red-800"
          }`}
        >
          {/* 아이콘 */}
          <div className="shrink-0">
            {isSuccess ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <XCircle className="w-5 h-5 text-red-500" />
            )}
          </div>

          {/* 텍스트 */}
          <div className="flex flex-col gap-0.5">
            <div role={isSuccess ? "status" : "alert"} className="font-semibold text-sm text-foreground">{alertTitle}</div>
            <div className="text-sm text-gray-600 dark:text-gray-300">{message}</div>
          </div>
        </div>
      </div>
    </>
  )
}
