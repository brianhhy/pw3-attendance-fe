import Image from "next/image";
import logo from "@/public/images/logo.png";
import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <div className="relative flex h-full items-center justify-center overflow-hidden bg-page px-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <Image src={logo} alt="ChurchMate" width={56} height={56} priority />

        <div className="flex flex-col items-center gap-3">
          <h1 className="text-xl font-bold text-foreground">로그인이 필요합니다</h1>
          <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
            세션이 만료되었거나 로그인 정보를 확인할 수 없습니다.
            <br />
            다시 로그인해주세요.
          </p>
        </div>

        <Link
          href="/"
          className="w-full rounded-lg bg-brand px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
        >
          로그인 페이지로 이동
        </Link>
      </div>
    </div>
  );
}
