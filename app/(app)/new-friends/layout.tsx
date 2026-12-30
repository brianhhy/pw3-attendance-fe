"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NewFriendsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 text-gray-900 dark:text-gray-100 sm:px-8 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">친구초청예배</h1>
          <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">초청한 친구를 등록하고 상품을 추첨합니다</p>
        </div>
        <nav aria-label="친구초청예배 메뉴" className="flex w-full gap-1 sm:w-auto">
          {[{ href: "/new-friends/register", label: "새친구 등록" }, { href: "/new-friends", label: "등록된 친구" }, { href: "/new-friends/raffle", label: "상품 추첨" }].map((item) => (
            <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={`flex-1 whitespace-nowrap rounded-lg px-2 py-2.5 text-center text-sm sm:px-4 font-medium transition-colors ${pathname === item.href ? "bg-brand-soft text-brand-text" : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>{item.label}</Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
