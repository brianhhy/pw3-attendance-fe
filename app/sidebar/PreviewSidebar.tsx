import Image from "next/image";
import logo from "@/public/images/logo.png";
import { useRef, useState } from "react";
import {
  ChevronDown, ChevronRight, ChevronsUpDown, Clock3, LayoutGrid, PanelLeftClose,
  PanelLeftOpen, Search, Settings, Star, UserRound, X,
} from "lucide-react";
import { account, leaves, menuSections, type Design, type Item } from "./menu";
import styles from "./sidebar.module.css";

const tabs = [
  { title: "전체 메뉴", label: "전체", icon: LayoutGrid },
  { title: "즐겨찾기", label: "즐겨찾기", icon: Star },
  { title: "최근 메뉴", label: "최근", icon: Clock3 },
  { title: "계정 설정", label: "설정", icon: Settings },
] as const;
type Tab = (typeof tabs)[number]["title"];

function Logo() {
  return <Image src={logo} alt="ChurchMate" width={36} height={36} priority />;
}

interface Props {
  design: Design;
  showEvents: boolean;
  layout?: {
    collapsed: boolean;
    setCollapsed: (value: boolean) => void;
    onToggle: () => void;
    onNavigate?: () => void;
  };
}

export default function PreviewSidebar({ design, showEvents, layout }: Props) {
  const tree = design === "tree";
  const rail = design === "rail";
  const [compact, setCompact] = useState(false);
  const collapsed = layout?.collapsed ?? compact;
  const setCollapsed = layout?.setCollapsed ?? setCompact;
  const [expanded, setExpanded] = useState(["관리", "사용자 관리"]);
  const [selection, setSelection] = useState("출석 체크");
  const [tab, setTab] = useState<Tab>("전체 메뉴");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState(["출석 체크", "출결 관리"]);
  const [recent, setRecent] = useState(["출석 체크"]);
  const [profileOpen, setProfileOpen] = useState(false);
  const [action, setAction] = useState("");
  const profileButton = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const sections = menuSections(design, showEvents);
  const items = sections.flatMap(section => section.items);
  const pages = leaves(items);
  const current = pages.some(item => item.label === selection) ? selection : "출석 체크";
  const search = query.trim().replaceAll(" ", "");

  function selectTab(next: Tab) {
    setCollapsed(false);
    setTab(next);
    setQuery("");
  }

  function select(item: Item) {
    const { label, children } = item;
    if (children) {
      setExpanded(items => {
        const others = items.filter(name => name !== label);
        return !collapsed && items.includes(label) ? others : [...others, label];
      });
      setCollapsed(false);
    } else if (account.includes(item)) {
      setAction(label);
      dialog.current?.showModal();
    } else {
      setSelection(label);
      if (rail) setRecent(items => [label, ...items.filter(name => name !== label)]);
      layout?.onNavigate?.();
    }
  }

  function renderItem(item: Item, depth = 0) {
    const { label, icon: Icon, children } = item;
    const open = !!children && !collapsed && expanded.includes(label);
    const active = children ? !open && leaves(children).some(page => page.label === current) : current === label;
    const favorite = favorites.includes(label);
    const canFavorite = rail && !children && !account.includes(item);
    return (
      <li key={label}>
        <div className={styles.row} data-active={active}>
          <button type="button" className={styles.item} onClick={() => select(item)}
            aria-label={label} title={collapsed ? label : undefined}
            aria-expanded={children ? open : undefined}
            aria-current={!children && active ? "page" : undefined}>
            {depth < 2 && <Icon size={depth === 0 ? 20 : 17} aria-hidden />}
            <span>{label}</span>
            {children && !collapsed && (open ? <ChevronDown size={16} /> : <ChevronRight size={16} />)}
          </button>
          {canFavorite && (
            <button type="button" className={styles.star} aria-pressed={favorite}
              aria-label={`${label} 즐겨찾기`} title={favorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
              onClick={() => setFavorites(items => favorite ? items.filter(name => name !== label) : [...items, label])}>
              <Star size={16} fill={favorite ? "currentColor" : "none"} />
            </button>
          )}
        </div>
        {open && <ul>{children.map(child => renderItem(child, depth + 1))}</ul>}
      </li>
    );
  }

  function renderMenu() {
    if (rail && tab === "계정 설정") return <ul>{account.map(item => renderItem(item))}</ul>;
    if (rail && (tab !== "전체 메뉴" || search)) {
      const matches = leaves(items, search);
      const results = tab === "전체 메뉴" ? matches : (tab === "즐겨찾기" ? favorites : recent)
        .flatMap(name => matches.filter(page => page.label === name));
      return results.length
        ? <ul>{results.map(item => renderItem(item))}</ul>
        : <p className={styles.empty}>{search ? "검색 결과가 없습니다." : "별표를 눌러 메뉴를 추가하세요."}</p>;
    }
    return sections.map(({ title, items }) => (
      <div key={title} className={styles.section}>
        {!tree && !rail && <h3 aria-hidden={collapsed}>{title}</h3>}
        <ul>{items.map(item => renderItem(item))}</ul>
      </div>
    ));
  }

  return (
    <aside className={`${styles.sidebar} ${styles[design]}`} data-collapsed={collapsed}
      id={layout ? "preview-sidebar" : undefined} data-docked={!!layout}>
      {rail && (
        <nav className={styles.strip} aria-label="메뉴 분류">
          <Logo />
          {tabs.map(({ title, label, icon: Icon }) => (
            <button type="button" key={title} aria-pressed={title === tab} onClick={() => selectTab(title)}>
              <Icon size={21} />{label}
            </button>
          ))}
        </nav>
      )}
      <div className={styles.panel}>
        {design === "group" && (
          <svg className={styles.waves} aria-hidden viewBox="0 0 310 160" fill="none">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d={`M-20 ${72 + i * 9} C95 ${-38 + i * 15} 134 ${236 - i * 9} 330 ${9 + i * 6}`} />
            ))}
          </svg>
        )}
        <div className={styles.brand}>
          {!collapsed && (rail ? <strong>{tab}</strong> : <>
            <Logo />
            <div>ChurchMate</div>
          </>)}
          <button type="button" onClick={() => {
            if (layout) layout.onToggle();
            else setCollapsed(!collapsed);
            setProfileOpen(false);
          }}
            aria-expanded={!collapsed} aria-label={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
            title={collapsed ? "사이드바 펼치기" : "사이드바 접기"}>
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
        </div>
        {(!rail || !collapsed) && <>
          {rail && tab !== "계정 설정" && (
            <div className={styles.search}>
              <Search size={16} />
              <input aria-label="메뉴 검색" placeholder="메뉴 검색" value={query}
                onChange={event => setQuery(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Escape" && query) {
                    event.preventDefault();
                    setQuery("");
                  }
                }} />
              {query && <button type="button" aria-label="검색어 지우기" onClick={() => setQuery("")}><X size={15} /></button>}
            </div>
          )}
          <nav className={styles.menu} aria-label="출석부 메뉴">{renderMenu()}</nav>
          {tree ? (
            <ul className={styles.footer}>{account.map(item => renderItem(item))}</ul>
          ) : (
            <div className={styles.footer}
              onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setProfileOpen(false); }}
              onKeyDown={event => {
                if (event.key === "Escape" && profileOpen) {
                  event.preventDefault();
                  setProfileOpen(false);
                  profileButton.current?.focus();
                }
              }}>
              <button type="button" className={styles.profile} ref={profileButton} aria-label="김지현 계정 설정"
                aria-expanded={rail ? undefined : profileOpen}
                onClick={() => {
                  if (rail) return selectTab(tab === "계정 설정" ? "전체 메뉴" : "계정 설정");
                  setCollapsed(false);
                  setProfileOpen(!profileOpen);
                }}>
                <span className={styles.avatar}><UserRound size={20} /></span>
                {!collapsed && <><span>김지현<small>최고 관리자</small></span><ChevronsUpDown size={16} /></>}
              </button>
              {profileOpen && (
                <ul className={styles.popover}>{account.map(item => renderItem(item))}</ul>
              )}
            </div>
          )}
        </>}
      </div>
      <dialog className={styles.dialog} ref={dialog} aria-label={action}
        onClose={() => { if (design === "group") profileButton.current?.focus(); }}>
        <strong>{action}</strong>
        <p>{action === "로그아웃" ? "미리보기에서는 로그인 상태가 유지됩니다." : "미리보기에서는 비밀번호가 변경되지 않습니다."}</p>
        <form method="dialog"><button type="submit">확인</button></form>
      </dialog>
    </aside>
  );
}
