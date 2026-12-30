"use client";

import Image from "next/image";
import logo from "@/public/images/logo.png";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowUpRight, Columns3, Menu, Moon, RotateCcw, Sun, X } from "lucide-react";
import useThemeStore from "@/app/(shared)/(store)/themeStore";
import theme from "@/components/attendance/theme.module.css";
import { designs, type Design } from "./menu";
import PreviewSidebar from "./PreviewSidebar";
import styles from "./preview.module.css";

const narrowScreen = "(max-width: 939px)";

function watchWidth(notify: () => void) {
  const media = window.matchMedia(narrowScreen);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function PreviewLink({ design }: { design: Design }) {
  return (
    <Link className={styles.previewLink} href={`/sidebar?preview=${design}`}>
      본문과 보기 <ArrowUpRight size={15} />
    </Link>
  );
}

export default function SidebarGallery({ preview, children }: {
  preview?: (typeof designs)[number];
  children?: ReactNode;
}) {
  const { isDark, toggleTheme, syncTheme } = useThemeStore();
  const [showEvents, setShowEvents] = useState(false);
  const [mobileDesign, setMobileDesign] = useState<Design>("tree");
  const [resetKey, setResetKey] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const narrow = useSyncExternalStore(watchWidth, () => window.matchMedia(narrowScreen).matches, () => false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => { syncTheme(); }, [syncTheme]);

  function closeDrawer() {
    setDrawerOpen(false);
    toggle.current?.focus();
  }

  function reset() {
    setShowEvents(false);
    setCollapsed(false);
    setDrawerOpen(false);
    setResetKey(key => key + 1);
  }

  return (
    <div lang="ko" className={`${theme.theme} ${styles.page}`} data-preview={!!preview}
      onKeyDown={e => { if (e.key === "Escape" && narrow && drawerOpen && !e.defaultPrevented) closeDrawer(); }}>
      <header className={styles.header}>
        {preview && (
          <button type="button" ref={toggle} className={styles.toggle}
            aria-label={drawerOpen ? "메뉴 닫기" : "메뉴 열기"}
            aria-expanded={drawerOpen} aria-controls="preview-sidebar"
            onClick={() => setDrawerOpen(!drawerOpen)}>
            {drawerOpen ? <X size={22} /> : <Menu size={23} />}
          </button>
        )}
        <Image src={logo} width={36} height={36} alt="ChurchMate" priority />
        {preview ? <strong className={styles.designName}>{preview.title} 사이드바</strong>
          : <h1>사이드바 <span>미리보기</span></h1>}
        <div className={styles.actions}>
          {preview && <Link href="/sidebar" className={styles.back} aria-label="시안 비교">
            <Columns3 size={17} /><span>시안 비교</span>
          </Link>}
          <button type="button" role="switch" aria-checked={showEvents}
            onClick={() => setShowEvents(value => !value)}>
            이벤트 메뉴 <span />
          </button>
          <button type="button" aria-label="미리보기 초기화" title="미리보기 초기화" onClick={reset}>
            <RotateCcw size={18} />
          </button>
          <button type="button" aria-label={isDark ? "라이트 모드" : "다크 모드"}
            title={isDark ? "라이트 모드" : "다크 모드"} onClick={toggleTheme}>
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>
      {preview ? (
        <div key={resetKey} className={styles.demo} data-drawer={narrow && drawerOpen}>
          <PreviewSidebar design={preview.id} showEvents={showEvents}
            layout={{ collapsed: !narrow && collapsed, setCollapsed,
              onToggle: () => narrow ? closeDrawer() : setCollapsed(!collapsed),
              onNavigate: narrow ? closeDrawer : undefined }} />
          {narrow && drawerOpen && <div className={styles.scrim} aria-hidden onClick={closeDrawer} />}
          <div className={styles.content} inert={narrow && drawerOpen}>{children}</div>
        </div>
      ) : <main className={styles.stage}>
        <div className={styles.picker} role="group" aria-label="사이드바 유형">
          {designs.map(({ id, title }) => (
            <button type="button" key={id} aria-pressed={mobileDesign === id}
              onClick={() => setMobileDesign(id)}>{title}</button>
          ))}
        </div>
        <div className={styles.gallery} key={resetKey}>
          {designs.map(({ id, letter, title }) => (
            <section key={id} aria-label={title} data-visible={mobileDesign === id}>
              <h2><span>{letter}</span>{title}<PreviewLink design={id} /></h2>
              <PreviewSidebar design={id} showEvents={showEvents} />
            </section>
          ))}
        </div>
        <div className={styles.mobileLink}><PreviewLink design={mobileDesign} /></div>
      </main>}
    </div>
  );
}
