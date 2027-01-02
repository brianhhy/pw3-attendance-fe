"use client";

import type { ReactNode } from "react";
import { isAxiosError } from "axios";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

// 태블릿에서 누르기 쉬운 높이. 글자가 16px보다 작으면 iPad가 입력할 때 화면을 확대한다.
export const fieldClass = "h-14 min-w-0 text-base md:text-base";
export const primaryClass = "flex h-14 items-center justify-center rounded-lg bg-brand px-8 text-base font-medium text-white transition-colors hover:bg-brand-strong disabled:bg-gray-100 disabled:text-gray-500 dark:disabled:bg-gray-800 dark:disabled:text-gray-400";
export const secondaryClass = "flex h-14 items-center justify-center rounded-lg border border-gray-200 px-8 text-base dark:border-gray-700";

export function toDateString(value: string | number[] | null | undefined) {
  return Array.isArray(value) ? value.map((part, index) => String(part).padStart(index ? 2 : 4, "0")).join("-") : value;
}

export function errorMessage(error: unknown, fallback: string) {
  const message = isAxiosError(error) ? error.response?.data?.message : null;
  return typeof message === "string" ? message : fallback;
}

export function Field({ id, label, required, children }: { id: string; label: string; required?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id} className="text-base font-medium text-gray-600 dark:text-gray-300">
        {label}{required && <span className="ml-1 text-brand-text">*</span>}
      </Label>
      {children}
    </div>
  );
}

interface TabletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

// 태블릿을 학생에게 건네주고 직접 입력하게 한다. 관리자 화면이 보이지 않도록 전체를 덮고,
// 바깥을 누르거나 Esc를 눌러도 닫히지 않는다.
export function TabletDialog({ open, onOpenChange, children }: TabletDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => event.preventDefault()}
        showCloseButton={false}
        aria-describedby={undefined}
        className="inset-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none border-0 bg-gray-50 p-4 dark:bg-gray-950 sm:inset-0 sm:w-full sm:max-w-none sm:translate-x-0 sm:translate-y-0 sm:rounded-none sm:p-8"
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
