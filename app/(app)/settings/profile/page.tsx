"use client";

import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { updateMyProfile } from "@/app/(shared)/(api)/admin";
import useAuthStore from "@/app/(shared)/(store)/authStore";
import { formatPhoneNumber } from "@/app/(shared)/utils/modalUtil";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const fieldClass = "h-12 text-base md:text-base";

// 서버는 연락처를 숫자만 저장한다. 휴대폰 번호일 때만 하이픈을 넣어 보여준다.
const formatPhone = (phone: string) => (/^01\d{8,9}$/.test(phone) ? formatPhoneNumber(phone) : phone);

export default function ProfilePage() {
  // AuthSession이 관리자 정보를 불러온 뒤에 이 화면을 그리므로 처음부터 값이 있다.
  const admin = useAuthStore((state) => state.admin);
  const [name, setName] = useState(admin?.name ?? "");
  const [email, setEmail] = useState(admin?.email ?? "");
  const [phone, setPhone] = useState(formatPhone(admin?.phone ?? ""));
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const digits = phone.replace(/\D/g, "");
  const phoneError = phone && (digits.length < 9 || digits.length > 15) ? "연락처는 숫자 9~15자리여야 합니다." : "";
  const changed = name.trim() !== admin?.name || email.trim() !== admin?.email || digits !== admin?.phone?.replace(/\D/g, "");
  const canSubmit = changed && !!name.trim() && !!email.trim() && !!phone && !phoneError && !!currentPassword && !submitting;

  const edit = (setValue: (value: string) => void) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setValue(event.target.value);
    setSaved(false);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      const updated = await updateMyProfile({ currentPassword, name: name.trim(), email: email.trim(), phone: digits });
      const accessToken = useAuthStore.getState().accessToken;
      if (accessToken) useAuthStore.getState().setAuth(accessToken, updated);
      setName(updated.name);
      setEmail(updated.email);
      setPhone(formatPhone(updated.phone));
      setCurrentPassword("");
      setSaved(true);
    } catch (error) {
      const data = isAxiosError(error) ? error.response?.data : undefined;
      const fieldError = data?.fieldErrors && Object.values(data.fieldErrors)[0];
      const message = data?.code === "INVALID_CREDENTIALS" ? "현재 비밀번호가 올바르지 않습니다." : fieldError || data?.message;
      setError(typeof message === "string" ? message : "개인정보를 수정하지 못했습니다. 다시 시도해주세요.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">개인정보 수정</h1>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">아이디 {admin?.username}</p>
      </div>
      <section className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 dark:text-gray-100 p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-name">이름</Label>
            <Input id="profile-name" autoComplete="name" value={name} onChange={edit(setName)} maxLength={50} disabled={submitting} required className={fieldClass} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-email">이메일</Label>
            <Input id="profile-email" type="email" autoComplete="email" value={email} onChange={edit(setEmail)} maxLength={254} disabled={submitting} required className={fieldClass} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="profile-phone">연락처</Label>
            <Input id="profile-phone" type="tel" autoComplete="tel" value={phone} onChange={edit((value) => setPhone(formatPhone(value.replace(/\D/g, ""))))} disabled={submitting} aria-describedby="profile-phone-error" aria-invalid={!!phoneError} required className={fieldClass} />
            <p id="profile-phone-error" aria-live="polite" className="text-sm text-red-600 empty:hidden dark:text-red-400">{phoneError}</p>
          </div>
          <div className="flex flex-col gap-2 border-t border-gray-200 pt-5 dark:border-gray-700">
            <Label htmlFor="profile-password">현재 비밀번호</Label>
            <Input id="profile-password" type="password" autoComplete="current-password" value={currentPassword} onChange={edit(setCurrentPassword)} disabled={submitting} aria-describedby="profile-password-hint" required className={fieldClass} />
            <p id="profile-password-hint" className="text-sm text-gray-600 dark:text-gray-400">본인 확인을 위해 입력해주세요.</p>
          </div>
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {saved && <p role="status" className="text-sm font-medium text-brand-text">개인정보를 수정했습니다.</p>}
          <Button type="submit" size="lg" disabled={!canSubmit} className="self-end">{submitting ? "저장 중..." : "수정하기"}</Button>
        </form>
      </section>
    </div>
  );
}
