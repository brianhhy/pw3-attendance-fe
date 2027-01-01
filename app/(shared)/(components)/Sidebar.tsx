"use client";

import Image from "next/image";
import logo from "@/public/images/logo.png";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
    ChartColumn, ChevronDown, ChevronsUpDown, ClipboardCheck, ContactRound, FileText,
    Gift, GraduationCap, HeartHandshake, KeyRound, LayoutDashboard, LogOut, PanelLeftClose,
    PanelLeftOpen, Presentation, ShieldUser, UserRound, UserRoundPen, UserRoundPlus, X, type LucideIcon,
} from "lucide-react";
import { getAttendanceSunday } from "../utils/dateUtil";
import { logout } from "../(api)/auth";
import useAuthStore from "../(store)/authStore";
import { removeCookie } from "@/lib/utils";
import { readEvents, EVENTS_CHANGED, EVENT_STORAGE_KEY } from "@/lib/events";
import Acts29SyncButton from "./Acts29SyncButton";
import SidebarTools from "./SidebarTools";
import styles from "./Sidebar.module.css";

interface MenuItem {
    href: string;
    label: string;
    icon: LucideIcon;
    subItems?: MenuItem[];
}

interface MenuSection {
    title: string;
    items: MenuItem[];
}

const homeItems: MenuItem[] = [
    { href: "/dashboard", label: "대시보드", icon: LayoutDashboard },
    { href: "/attendance", label: "출석 체크", icon: ClipboardCheck },
];
const parentsItem: MenuItem = { href: "/parent-attendance", label: "부모님 출석체크", icon: HeartHandshake };
const friendsItem: MenuItem = {
    href: "/new-friends", label: "친구초청예배", icon: Gift,
    subItems: [
        { href: "/new-friends/register", label: "새친구 등록", icon: UserRoundPlus },
        { href: "/new-friends", label: "등록된 친구", icon: ContactRound },
        { href: "/new-friends/raffle", label: "상품 추첨", icon: Gift },
    ],
};
const managementItems: MenuItem[] = [
    { href: "/management/people/student", label: "학생", icon: GraduationCap },
    { href: "/management/people/teacher", label: "선생님", icon: Presentation },
];
const accountsItem: MenuItem = { href: "/management/accounts", label: "계정 관리", icon: ShieldUser };
const reportItems: MenuItem[] = [
    { href: "/statistics", label: "통계", icon: ChartColumn },
    { href: "/monthly-report", label: "월별 보고서", icon: FileText },
];

interface SidebarProps {
    isMobile?: boolean;
    onClose?: () => void;
}

const Sidebar = ({ isMobile = false, onClose }: SidebarProps) => {
    const pathname = usePathname();
    const router = useRouter();
    const { admin, clearAuth } = useAuthStore();
    const isSuperAdmin = admin?.role === "SUPER_ADMIN" && admin.approvalStatus === "APPROVED";
    const [collapsed, setCollapsed] = useState(false);
    const [friendsOpen, setFriendsOpen] = useState(pathname.startsWith("/new-friends"));
    const [profileOpen, setProfileOpen] = useState(false);
    const footer = useRef<HTMLDivElement>(null);
    const profileButton = useRef<HTMLButtonElement>(null);
    const [showParentsMenu, setShowParentsMenu] = useState(false);
    const [showFriendsMenu, setShowFriendsMenu] = useState(false);
    useEffect(() => {
        const updateEvents = () => {
            const events = readEvents();
            // 출석 정보와 마찬가지로 참관 수업이 있는 주의 일요일부터 토요일까지 표시한다.
            const sunday = getAttendanceSunday();
            const hasThisWeek = events.some(
                (e: { date: string; type: string }) =>
                    e.type === "parents_observation" && !!e.date && getAttendanceSunday(e.date) === sunday
            );
            setShowParentsMenu(hasThisWeek);
            setShowFriendsMenu(events.some((event) => event.type === "friend_invitation"));
        };
        const onStorage = (event: StorageEvent) => {
            if (event.key === EVENT_STORAGE_KEY || event.key === null) updateEvents();
        };
        updateEvents();
        window.addEventListener(EVENTS_CHANGED, updateEvents);
        window.addEventListener("storage", onStorage);
        return () => {
            window.removeEventListener(EVENTS_CHANGED, updateEvents);
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    useEffect(() => {
        if (!profileOpen) return;
        const closeOutside = (event: PointerEvent) => {
            if (!footer.current?.contains(event.target as Node)) setProfileOpen(false);
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setProfileOpen(false);
            profileButton.current?.focus();
        };
        document.addEventListener("pointerdown", closeOutside);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOutside);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [profileOpen]);

    const eventItems = [
        ...(showParentsMenu ? [parentsItem] : []),
        ...(showFriendsMenu ? [friendsItem] : []),
    ];
    const sections: MenuSection[] = [
        { title: "주요 메뉴", items: homeItems },
        ...(eventItems.length ? [{ title: "이벤트", items: eventItems }] : []),
        { title: "관리", items: isSuperAdmin ? [...managementItems, accountsItem] : managementItems },
        { title: "분석", items: reportItems },
    ];

    // 하위 경로에서도 메뉴를 표시하되, 겹치면 가장 구체적인 주소 하나만 고른다.
    const activeHref = sections
        .flatMap(({ items }) => items.flatMap((item) => item.subItems ?? [item]))
        .map(({ href }) => href)
        .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
        .sort((a, b) => b.length - a.length)[0];

    const handleLogout = async () => {
        try {
            await logout();
        } catch {
            // 로그아웃 API 요청이 실패해도 클라이언트 로그인 상태는 정리한다.
        } finally {
            clearAuth();
            removeCookie("refreshToken");
            if (isMobile && onClose) onClose();
            router.push("/");
        }
    };

    const handleNavigate = () => {
        setProfileOpen(false);
        onClose?.();
    };

    const renderLink = ({ href, label, icon: Icon }: MenuItem, active: boolean, nested = false) => (
        <li key={href}>
            <Link
                href={href}
                onClick={handleNavigate}
                className={styles.item}
                data-active={active}
                aria-current={active ? "page" : undefined}
                aria-label={label}
                title={collapsed ? label : undefined}
            >
                <Icon size={nested ? 17 : 20} aria-hidden />
                <span>{label}</span>
            </Link>
        </li>
    );

    const renderItem = (item: MenuItem) => {
        const { href, label, icon: Icon, subItems } = item;
        if (!subItems) return renderLink(item, href === activeHref);

        const open = friendsOpen && !collapsed;
        return (
            <li key={href}>
                <button
                    type="button"
                    className={styles.item}
                    data-active={!open && subItems.some((sub) => sub.href === activeHref)}
                    aria-expanded={open}
                    aria-label={label}
                    title={collapsed ? label : undefined}
                    onClick={() => {
                        setFriendsOpen(!open);
                        setCollapsed(false);
                    }}
                >
                    <Icon size={20} aria-hidden />
                    <span>{label}</span>
                    {!collapsed && <ChevronDown size={16} aria-hidden />}
                </button>
                {open && <ul>{subItems.map((sub) => renderLink(sub, sub.href === activeHref, true))}</ul>}
            </li>
        );
    };

    const toggleLabel = collapsed ? "사이드바 펼치기" : "사이드바 접기";

    return (
        <aside className={styles.sidebar} data-mobile={isMobile} data-collapsed={collapsed}>
            <div className={styles.brand}>
                {!collapsed && (
                    <div>
                        <Image src={logo} alt="" width={36} height={36} priority />
                        <strong>Church<span>Mate</span></strong>
                    </div>
                )}
                {isMobile ? (
                    <button type="button" className={styles.toggle} onClick={onClose} aria-label="메뉴 닫기">
                        <X size={22} />
                    </button>
                ) : (
                    <button
                        type="button"
                        className={styles.toggle}
                        aria-expanded={!collapsed}
                        aria-label={toggleLabel}
                        title={toggleLabel}
                        onClick={() => {
                            setCollapsed(!collapsed);
                            setProfileOpen(false);
                        }}
                    >
                        {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
                    </button>
                )}
            </div>

            <nav className={styles.menu} aria-label="주 메뉴">
                {sections.map(({ title, items }) => (
                    <div key={title} className={styles.section}>
                        <h2 aria-hidden={collapsed}>{title}</h2>
                        <ul>{items.map(renderItem)}</ul>
                    </div>
                ))}
            </nav>

            <Acts29SyncButton collapsed={collapsed} />
            <SidebarTools collapsed={collapsed} onExpand={() => setCollapsed(false)} onClose={onClose} />

            <div className={styles.footer} ref={footer}>
                {profileOpen && (
                    <ul className={styles.popover}>
                        {renderLink(
                            { href: "/settings/profile", label: "개인정보 수정", icon: UserRoundPen },
                            pathname === "/settings/profile",
                        )}
                        {renderLink(
                            { href: "/settings/password", label: "비밀번호 변경", icon: KeyRound },
                            pathname === "/settings/password",
                        )}
                        <li>
                            <button type="button" className={styles.item} onClick={handleLogout}>
                                <LogOut size={20} aria-hidden />
                                <span>로그아웃</span>
                            </button>
                        </li>
                    </ul>
                )}
                <button
                    type="button"
                    ref={profileButton}
                    className={styles.profile}
                    aria-expanded={profileOpen}
                    aria-label="계정 메뉴"
                    title={collapsed ? "계정 메뉴" : undefined}
                    onClick={() => {
                        setCollapsed(false);
                        setProfileOpen(!profileOpen);
                    }}
                >
                    <span className={styles.avatar}><UserRound size={20} aria-hidden /></span>
                    {!collapsed && (
                        <>
                            <span>
                                {admin?.name ?? "내 계정"}
                                {admin && <span className={styles.username}>{admin.username}</span>}
                                {admin && <small>{admin.role === "SUPER_ADMIN" ? "최고 관리자" : "관리자"}</small>}
                            </span>
                            <ChevronsUpDown size={16} aria-hidden />
                        </>
                    )}
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
