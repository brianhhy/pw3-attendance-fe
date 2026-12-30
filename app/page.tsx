"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import logo from "@/public/images/logo.png";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Stepper, { Step } from "@/components/ui/Stepper";
import { login, signup, refresh } from "./(shared)/(api)/auth";
import useAuthStore from "./(shared)/(store)/authStore";
import { setCookie, getCookie, removeCookie, epochSecondsToDate } from "@/lib/utils";
import Alert from "./(shared)/(modal)/Alert";

const highlights = [
  {
    title: "출석 체크",
    description: "학생과 선생님의 출석을 바로 기록하고 확인합니다.",
  },
  {
    title: "출석 도우미",
    description: "장기 결석자나 학년별 출석률을 AI에게 물어봅니다.",
  },
  {
    title: "통계와 보고서",
    description: "주일별 출석 추이와 월별 보고서를 봅니다.",
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { setAuth, setAccessToken } = useAuthStore();
  const [checkingSession, setCheckingSession] = useState(true);
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");

  // refreshToken이 남아있으면 accessToken을 재발급받아 로그인 화면을 건너뛰고 대시보드로 보낸다.
  useEffect(() => {
    const refreshToken = getCookie("refreshToken");
    if (!refreshToken) {
      setCheckingSession(false);
      return;
    }

    refresh(refreshToken)
      .then((data) => {
        if (data.admin) {
          setAuth(data.accessToken, data.admin);
        } else {
          setAccessToken(data.accessToken);
        }
        if (data.refreshToken) {
          setCookie(
            "refreshToken",
            data.refreshToken,
            data.refreshTokenExpiresAt ? epochSecondsToDate(data.refreshTokenExpiresAt) : undefined
          );
        }
        router.replace("/dashboard");
      })
      .catch(() => {
        removeCookie("refreshToken");
        setCheckingSession(false);
      });
  }, [router, setAuth, setAccessToken]);

  const [signupOpen, setSignupOpen] = useState(false);
  const [signupStep, setSignupStep] = useState(1);
  const [signupId, setSignupId] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState("");
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPhone, setSignupPhone] = useState("");

  const [alertOpen, setAlertOpen] = useState(false);
  const [alertType, setAlertType] = useState<"success" | "error">("success");
  const [alertMessage, setAlertMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoginError("");
    setIsSubmitting(true);
    try {
      const data = await login(id, password);
      setAuth(data.accessToken, data.admin);
      setCookie("refreshToken", data.refreshToken, epochSecondsToDate(data.refreshTokenExpiresAt));
      router.push("/dashboard");
    } catch {
      setLoginError("ID 또는 비밀번호를 확인해 주세요.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetSignupForm = () => {
    setSignupStep(1);
    setSignupId("");
    setSignupPassword("");
    setSignupPasswordConfirm("");
    setSignupName("");
    setSignupEmail("");
    setSignupPhone("");
  };

  const isPasswordStepInvalid =
    signupStep === 2 &&
    (signupPassword.length < 8 || signupPassword !== signupPasswordConfirm);

  const handleSignupComplete = async () => {
    try {
      await signup({
        username: signupId,
        password: signupPassword,
        name: signupName,
        email: signupEmail,
        phone: signupPhone,
      });
      setAlertType("success");
      setAlertMessage("회원가입이 완료되었습니다. 로그인해주세요.");
      setAlertOpen(true);
      return true;
    } catch (error: any) {
      setAlertType("error");
      setAlertMessage(error.message || "회원가입에 실패했습니다.");
      setAlertOpen(true);
      return false;
    }
  };

  if (checkingSession) {
    return (
      <div className="h-full bg-page" />
    );
  }

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto bg-page p-4">
      <div className="my-auto grid w-full max-w-md grid-cols-1 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900 lg:max-w-4xl lg:grid-cols-2">
        <div className="flex flex-col justify-center gap-8 p-6 sm:p-10">
          <div>
            <div className="flex items-center gap-2">
              <Image src={logo} alt="" width={40} height={40} priority />
              <p className="text-xl font-bold text-brand-text">Church<span className="text-foreground">Mate</span></p>
            </div>
            <h1 className="mt-6 text-2xl font-bold text-foreground">매주 일요일의 출석부</h1>
          </div>

          <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="id" className="text-gray-900 dark:text-gray-100">아이디</Label>
              <Input
                id="id"
                name="id"
                autoComplete="username"
                spellCheck={false}
                value={id}
                onChange={(e) => setId(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password" className="text-gray-900 dark:text-gray-100">비밀번호</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
              />
            </div>

            {loginError && <p className="text-sm text-red-500">{loginError}</p>}

            <Dialog
              open={signupOpen}
              onOpenChange={(open) => {
                setSignupOpen(open);
                if (!open) resetSignupForm();
              }}
            >
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="self-end text-sm text-brand-text underline-offset-4 hover:underline"
                >
                  회원가입
                </button>
              </DialogTrigger>
              <DialogContent
                className="overflow-y-auto sm:max-h-[calc(100dvh-2rem)] dark:bg-gray-900 dark:border-gray-700 dark:text-gray-100"
              >
                <DialogHeader>
                  <DialogTitle>회원가입</DialogTitle>
                  <DialogDescription>관리자 승인을 받은 뒤 로그인할 수 있습니다.</DialogDescription>
                </DialogHeader>

                <Stepper
                  backButtonText="이전"
                  nextButtonText="다음"
                  completeButtonText="완료"
                  completingButtonText="가입 처리 중..."
                  onStepChange={setSignupStep}
                  nextButtonProps={{ disabled: isPasswordStepInvalid }}
                  validateStep={(step) =>
                    step !== 2 || (signupPassword.length >= 8 && signupPassword === signupPasswordConfirm)
                  }
                  onComplete={handleSignupComplete}
                  onFinalStepCompleted={() => {
                    setSignupOpen(false);
                    resetSignupForm();
                  }}
                >
                  <Step>
                    <div className="flex flex-col gap-1.5 text-left">
                      <Label htmlFor="signup-id">아이디</Label>
                      <Input
                        id="signup-id"
                        aria-describedby="signup-id-hint"
                        autoComplete="username"
                        value={signupId}
                        onChange={(e) => setSignupId(e.target.value)}
                        placeholder="사용할 아이디를 입력하세요"
                      />
                      <p id="signup-id-hint" className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                        4~50자 · 영문, 숫자, 점(.), 밑줄(_), 하이픈(-)만 사용할 수 있습니다. 이미 사용 중인 아이디는 사용할 수 없습니다.
                      </p>
                    </div>
                  </Step>
                  <Step>
                    <div className="flex flex-col gap-4 text-left">
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="signup-password">비밀번호</Label>
                        <Input
                          id="signup-password"
                          aria-describedby="signup-password-hint"
                          type="password"
                          autoComplete="new-password"
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          placeholder="8~72자 입력하세요"
                        />
                        <p id="signup-password-hint" className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                          8~72자 · 영문·숫자·특수문자 조합은 필수가 아닙니다.
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="signup-password-confirm">비밀번호 확인</Label>
                        <Input
                          id="signup-password-confirm"
                          type="password"
                          autoComplete="new-password"
                          value={signupPasswordConfirm}
                          onChange={(e) => setSignupPasswordConfirm(e.target.value)}
                          placeholder="비밀번호를 다시 입력하세요"
                        />
                      </div>
                      {signupPassword.length > 0 && signupPassword.length < 8 && (
                        <p className="text-xs text-red-500">비밀번호는 최소 8글자 이상이어야 합니다.</p>
                      )}
                      {signupPasswordConfirm.length > 0 && signupPassword !== signupPasswordConfirm && (
                        <p className="text-xs text-red-500">비밀번호가 일치하지 않습니다.</p>
                      )}
                    </div>
                  </Step>
                  <Step>
                    <div className="flex flex-col gap-4 text-left">
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="signup-name">이름</Label>
                        <Input
                          id="signup-name"
                          aria-describedby="signup-name-hint"
                          autoComplete="name"
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          placeholder="이름을 입력하세요"
                        />
                        <p id="signup-name-hint" className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                          최대 50자 · 공백만 입력할 수 없습니다.
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="signup-email">이메일</Label>
                        <Input
                          id="signup-email"
                          aria-describedby="signup-email-hint"
                          type="email"
                          autoComplete="email"
                          value={signupEmail}
                          onChange={(e) => setSignupEmail(e.target.value)}
                          placeholder="이메일을 입력하세요"
                        />
                        <p id="signup-email-hint" className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                          올바른 이메일 형식(예: name@example.com) · 최대 254자 · 이미 사용 중인 이메일은 사용할 수 없습니다.
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor="signup-phone">휴대폰 번호</Label>
                        <Input
                          id="signup-phone"
                          aria-describedby="signup-phone-hint"
                          type="tel"
                          autoComplete="tel"
                          value={signupPhone}
                          onChange={(e) => setSignupPhone(e.target.value)}
                          placeholder="휴대폰 번호를 입력하세요"
                        />
                        <p id="signup-phone-hint" className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                          입력은 최대 20자 · 숫자, +, 괄호, 공백, 하이픈(-)을 사용할 수 있습니다. 기호와 공백을 제외한 숫자는 9~15자리여야 합니다.
                        </p>
                      </div>
                    </div>
                  </Step>
                  <Step>
                    <div className="flex flex-col gap-3 text-left">
                      <h3 className="font-semibold text-foreground">가입 정보 확인</h3>
                      <dl className="flex flex-col gap-2 rounded-lg bg-gray-50 dark:bg-gray-800 p-4 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-600 dark:text-gray-400">아이디</dt>
                          <dd className="font-medium text-gray-900 dark:text-gray-100">{signupId}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-600 dark:text-gray-400">비밀번호</dt>
                          <dd className="font-medium text-gray-900 dark:text-gray-100">
                            {"•".repeat(signupPassword.length)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-600 dark:text-gray-400">이름</dt>
                          <dd className="font-medium text-gray-900 dark:text-gray-100">{signupName}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-600 dark:text-gray-400">이메일</dt>
                          <dd className="font-medium text-gray-900 dark:text-gray-100">{signupEmail}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-gray-600 dark:text-gray-400">휴대폰 번호</dt>
                          <dd className="font-medium text-gray-900 dark:text-gray-100">{signupPhone}</dd>
                        </div>
                      </dl>
                    </div>
                  </Step>
                </Stepper>
              </DialogContent>
            </Dialog>

            <button type="submit" disabled={isSubmitting} className="mt-2 h-11 w-full rounded-lg bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50">
              {isSubmitting ? "로그인 중..." : "로그인"}
            </button>
          </form>
        </div>

        <dl className="hidden flex-col justify-center border-l border-gray-200 px-10 dark:border-gray-700 lg:flex">
          {highlights.map((item) => (
            <div key={item.title} className="border-b border-gray-200 py-6 last:border-b-0 dark:border-gray-700">
              <dt className="font-semibold text-foreground">{item.title}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{item.description}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Alert open={alertOpen} onOpenChange={setAlertOpen} type={alertType} message={alertMessage} />
    </div>
  );
}
