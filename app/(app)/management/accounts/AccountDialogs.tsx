"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { deleteAdmin, updateAdmin, type AdminApplicant } from "@/app/(shared)/(api)/admin";
import { adminPhoneError, formatAdminPhone } from "@/app/(shared)/utils/modalUtil";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "./errorMessage";

interface Props {
  account: AdminApplicant;
  onClose: () => void;
  onDone: (notice: string) => void;
}

const contentClass = "content-start overflow-y-auto sm:max-h-[calc(100dvh-2rem)]";
const fieldClass = "h-12 text-base md:text-base";

export function EditAccountDialog({ account, onClose, onDone }: Props) {
  const [name, setName] = useState(account.name);
  const [email, setEmail] = useState(account.email);
  const [phone, setPhone] = useState(formatAdminPhone(account.phone));
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => updateAdmin(account.id, { name: name.trim(), email: email.trim(), phone }),
    onSuccess: (updated) => onDone(`${updated.name} (${updated.username}) 계정 정보를 수정했습니다.`),
  });

  const phoneError = adminPhoneError(phone);
  const changed = name.trim() !== account.name || email.trim() !== account.email || phone !== formatAdminPhone(account.phone);
  const canSubmit = changed && !!name.trim() && !!email.trim() && !!phone && !phoneError && !isPending;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSubmit) mutate();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
      <DialogContent className={contentClass} showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>계정 정보 수정</DialogTitle>
          <DialogDescription>아이디 {account.username}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="account-name">이름</Label>
            <Input id="account-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={50} autoComplete="off" disabled={isPending} required className={fieldClass} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="account-email">이메일</Label>
            <Input id="account-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} autoComplete="off" disabled={isPending} required className={fieldClass} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="account-phone">연락처</Label>
            <Input id="account-phone" type="tel" value={phone} onChange={(event) => setPhone(formatAdminPhone(event.target.value))} autoComplete="off" disabled={isPending} aria-describedby="account-phone-error" aria-invalid={!!phoneError} required className={fieldClass} />
            <p id="account-phone-error" aria-live="polite" className="text-sm text-red-600 empty:hidden dark:text-red-400">{phoneError}</p>
          </div>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{errorMessage(error, "계정 정보를 수정하지 못했습니다. 다시 시도해주세요.")}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" size="lg" variant="outline" onClick={onClose} disabled={isPending}>취소</Button>
            <Button type="submit" size="lg" disabled={!canSubmit}>{isPending ? "저장 중..." : "수정하기"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteAccountDialog({ account, onClose, onDone }: Props) {
  const { mutate, isPending, error } = useMutation({
    mutationFn: () => deleteAdmin(account.id),
    onSuccess: () => onDone(`${account.name} (${account.username}) 계정을 삭제했습니다.`),
  });

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
      <DialogContent className={contentClass} showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>{account.name} ({account.username}) 계정을 삭제할까요?</DialogTitle>
          <DialogDescription className="leading-relaxed">
            삭제한 계정은 되돌릴 수 없고, 다시 쓰려면 새로 가입해야 합니다. 학생과 출석 기록은 그대로 남습니다. 지금 로그인 중이라면 최대 15분 동안 더 사용할 수 있습니다.
          </DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{errorMessage(error, "계정을 삭제하지 못했습니다. 다시 시도해주세요.")}</p>}
        <div className="flex justify-end gap-3">
          <Button type="button" size="lg" variant="outline" onClick={onClose} disabled={isPending}>취소</Button>
          <Button type="button" size="lg" variant="destructive" onClick={() => mutate()} disabled={isPending}>{isPending ? "삭제 중..." : "삭제"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
