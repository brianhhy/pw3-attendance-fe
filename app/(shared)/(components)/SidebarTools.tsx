"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Moon, Sparkles, Sun } from "lucide-react";
import { approveAdmin, rejectAdmin } from "../(api)/admin";
import { queryKeys } from "../(api)/queryKeys";
import { usePendingAdmins } from "../(hooks)/usePendingAdmins";
import Alert from "../(modal)/Alert";
import useChatStore from "../(store)/chatStore";
import useThemeStore from "../(store)/themeStore";
import styles from "./Sidebar.module.css";

interface Props {
    collapsed: boolean;
    // 접힌 사이드바에는 알림 목록이 들어갈 자리가 없어 먼저 펼친다.
    onExpand: () => void;
    onClose?: () => void;
}

export default function SidebarTools({ collapsed, onExpand, onClose }: Props) {
    const queryClient = useQueryClient();
    const { isDark, toggleTheme } = useThemeStore();
    const chatOpen = useChatStore((state) => state.isOpen);
    const toggleChat = useChatStore((state) => state.toggleChat);
    const { data: pending = [], isPending, refetch } = usePendingAdmins();
    const [opened, setOpened] = useState(false);
    const open = opened && !collapsed;
    const [alertOpen, setAlertOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const bell = useRef<HTMLButtonElement>(null);

    const { mutate, isPending: saving, isError, variables } = useMutation({
        mutationFn: ({ id, approve }: { id: number; approve: boolean }) => approve ? approveAdmin(id) : rejectAdmin(id),
        onSuccess: () => Promise.all([
            queryClient.invalidateQueries({ queryKey: queryKeys.pendingAdmins() }),
            queryClient.invalidateQueries({ queryKey: ["admin-accounts"] }),
        ]),
        onSettled: () => setAlertOpen(true),
    });
    const action = variables?.approve ? "승인" : "거절";

    useEffect(() => {
        if (!open) return;
        const closeOutside = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpened(false);
        };
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setOpened(false);
            bell.current?.focus();
        };
        document.addEventListener("pointerdown", closeOutside);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("pointerdown", closeOutside);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [open]);

    const toggleNotifications = () => {
        if (!open) {
            onExpand();
            void refetch();
        }
        setOpened(!open);
    };

    return (
        <div className={styles.tools} ref={root}>
            {open && (
                <section className={`${styles.popover} ${styles.notifications}`} aria-label="알림">
                    <h2>알림</h2>
                    {isPending ? <p>불러오는 중...</p> : pending.length === 0 ? <p>승인 대기 중인 신청이 없습니다.</p> : (
                        <ul>
                            {pending.map(({ id, name, username, email, phone }) => (
                                <li key={id}>
                                    <strong>{name} <span className={styles.username}>{username}</span></strong>
                                    <small>{email}<br />{phone}</small>
                                    <div>
                                        <button type="button" disabled={saving} onClick={() => mutate({ id, approve: true })}>승인</button>
                                        <button type="button" disabled={saving} onClick={() => mutate({ id, approve: false })}>거절</button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}
            <button type="button" ref={bell} aria-expanded={open} title="알림" onClick={toggleNotifications}
                aria-label={pending.length ? `알림, 승인 대기 ${pending.length}건` : "알림"}>
                <Bell size={20} aria-hidden />
                {pending.length > 0 && <span className={styles.count}>{pending.length}</span>}
            </button>
            <button type="button" aria-expanded={chatOpen} aria-label="AI 채팅" title="AI 채팅"
                onClick={() => { toggleChat(); onClose?.(); }}>
                <Sparkles size={20} aria-hidden />
            </button>
            <button type="button" aria-pressed={isDark} aria-label="다크 모드" title={isDark ? "라이트 모드로 전환" : "다크 모드로 전환"} onClick={toggleTheme}>
                {isDark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
            </button>
            <Alert open={alertOpen} onOpenChange={setAlertOpen} type={isError ? "error" : "success"}
                message={isError ? `${action} 처리에 실패했습니다.` : `가입 신청을 ${action}했습니다.`} />
        </div>
    );
}
