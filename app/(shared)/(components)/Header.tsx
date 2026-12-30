"use client";

import Image from "next/image";
import logo from "@/public/images/logo.png";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import useAttendanceStore from "../(store)/attendanceStore";
import useAuthStore from "../(store)/authStore";
import useChatStore from "../(store)/chatStore";
import useThemeStore from "../(store)/themeStore";
import { ensureAccessToken } from "../(api)/apiClient";
import { usePendingAdmins } from "../(hooks)/usePendingAdmins";
import { getCookie } from "@/lib/utils";
import Sidebar from "./Sidebar";

const Chatting = dynamic(() => import("../(modal)/Chatting"), { ssr: false });

// 넓은 화면에서는 사이드바가 모든 메뉴를 담으므로 줄 자체가 보이지 않는다.
const Header = () => {
    const pathname = usePathname();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isOpen, isClosing, toggleChat } = useChatStore();
    const { data: pendingAdmins = [] } = usePendingAdmins();
    const hasPending = pendingAdmins.length > 0;

    const getAttendances = useAttendanceStore((state) => state.getAttendances);
    const { admin } = useAuthStore();
    const { syncTheme } = useThemeStore();

    useEffect(() => {
        syncTheme();
    }, [syncTheme]);

    // accessToken/admin은 메모리에만 있어 새로고침하면 사라지므로, refreshToken이 남아있다면 조용히 복원한다.
    // 로그인은 유지되고 있는데 사이드바의 유저 정보만 안 보이는 문제를 막기 위함.
    useEffect(() => {
        if (admin) return;
        if (!getCookie("refreshToken")) return;
        ensureAccessToken();
    }, [admin]);

    useEffect(() => {
        getAttendances();
    }, [pathname, getAttendances]);

    return (
        <>
            <header className="lg:hidden relative z-50 flex items-center justify-between px-5 py-3">
                <Image src={logo} alt="ChurchMate" width={36} height={36} className="shrink-0" priority />
                <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(true)}
                    className="relative p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                    aria-label={hasPending ? "메뉴 열기, 새 알림 있음" : "메뉴 열기"}
                >
                    <Menu className="w-6 h-6 text-brand-text" />
                    {hasPending && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />}
                </button>
            </header>

            <Chatting isOpen={isOpen} isClosing={isClosing} onClose={toggleChat} />

            {/* 모바일 Sidebar 오버레이 - lg 미만 */}
            {isMobileMenuOpen && (
                <>
                    {/* 배경 오버레이 */}
                    <div
                        className="fixed inset-0 bg-black/50 z-[100] lg:hidden animate-fadeIn"
                        onClick={() => setIsMobileMenuOpen(false)}
                    />
                    {/* Sidebar - 오른쪽에서 슬라이드 */}
                    <div className="fixed top-0 right-0 h-full w-full z-[101] lg:hidden animate-slideInRight">
                        <Sidebar isMobile onClose={() => setIsMobileMenuOpen(false)} />
                    </div>
                </>
            )}
        </>
    )
}

export default Header;
