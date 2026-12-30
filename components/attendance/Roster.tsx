"use client";

import dynamic from "next/dynamic";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown, GraduationCap, LoaderCircle, Presentation,
  Search, SearchX, X,
} from "lucide-react";
import CardRoster, { CardFilter } from "./CardRoster";
import ListRoster from "./ListRoster";
import SimpleRoster from "./SimpleRoster";
import { grouped, matchesName, summary, tabName, type Section } from "./rosterData";
import type { View } from "./views";
import styles from "./attendance.module.css";
import cards from "./cards.module.css";
import simple from "./simple.module.css";

const VoiceSearchButton = dynamic(
  () => import("@/app/(shared)/(components)/VoiceSearchButton"),
  { ssr: false, loading: () => <span className="w-10" /> }
);

export interface PanelProps {
  active: boolean;
  view: View;
  tabs: ReactNode;
  query: string;
  onQuery: (query: string) => void;
  loading?: boolean;
  switching?: boolean;
  error?: boolean;
  onRetry?: () => void;
  preview?: boolean;
}

interface RosterProps extends PanelProps {
  type: "student" | "teacher";
  sections: Section[];
}

export default function Roster({
  type, active, sections, query, onQuery, loading, switching, error, onRetry, view, tabs, preview,
}: RosterProps) {
  const [unchecked, setUnchecked] = useState(false);
  const [selection, setSelection] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // 입력창은 바로 반응하고, 명단은 이어서 걸러진다.
  const term = useDeferredValue(query).trim();
  const student = type === "student";
  const label = student ? "학생" : "선생님";

  const totals = useMemo(
    () => summary(sections.flatMap(({ people }) => people)),
    [sections]
  );
  const groups = useMemo(() => grouped(sections, student), [sections, student]);
  const selected = view === "list" ? undefined : groups.find(({ title }) => title === selection);
  // 카드형은 학년으로 고르므로 여러 반이 함께 잡힌다.
  const picked = useMemo(() => {
    if (view !== "cards") return selected && [selected];
    const matched = groups.filter((section) => tabName(section) === selection);
    return matched.length ? matched : undefined;
  }, [groups, selected, selection, view]);
  const filtered = useMemo(() => {
    const filtering = unchecked || term !== "";
    return (picked ?? sections).flatMap((section) => {
      const people = filtering
        ? section.people.filter(({ name, status }) => (!unchecked || !status) && matchesName(name, term))
        : section.people;
      if (!people.length && (filtering || view === "simple")) return [];
      return { ...section, people, totals: summary(section.people) };
    });
  }, [sections, picked, term, unchecked, view]);

  useEffect(() => { list.current?.scrollTo({ top: 0 }); }, [term, unchecked, selection]);

  if (view !== "list" && !active) return null;

  const { attended, late, remaining, present, rate, total } = totals;
  const ready = !loading && !error;
  const Icon = student ? GraduationCap : Presentation;
  const toolbar = (
    <div className={view === "simple" ? simple.toolbar : styles.toolbar}>
      <div className={view === "simple" ? `${styles.search} ${simple.search}` : styles.search}>
        <Search size={19} aria-hidden />
        <input
          ref={input}
          placeholder="이름 또는 초성 검색"
          aria-label={`${label} 이름 검색`}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Escape") onQuery(""); }}
        />
        {query ? (
          <button type="button" aria-label="검색어 지우기" onClick={() => { onQuery(""); input.current?.focus(); }}>
            <X size={16} />
          </button>
        ) : null}
        <VoiceSearchButton onTranscript={onQuery} />
      </div>
      {view === "simple" ? (
        <label className={simple.group}>
          <select aria-label={student ? "학급 선택" : "역할 선택"} value={selected?.title ?? ""}
            onChange={(event) => setSelection(event.target.value)}>
            <option value="">{student ? "전체 학급" : "전체 역할"}</option>
            {groups.map(({ title }) => <option key={title} value={title}>{title}</option>)}
          </select>
          <ChevronDown size={15} />
        </label>
      ) : null}
      <button type="button" className={styles.filter} role="switch" aria-checked={unchecked}
        onClick={() => setUnchecked((prev) => !prev)}>
        <span aria-hidden /> 미체크만
      </button>
    </div>
  );

  const message = loading ? (
    <div className={styles.empty} role="status"><LoaderCircle className="animate-spin" />명단을 불러오는 중입니다.</div>
  ) : error ? (
    <div className={styles.empty} role="alert">
      명단을 불러오지 못했습니다.
      <button type="button" onClick={onRetry}>다시 시도</button>
    </div>
  ) : filtered.length ? null : (
    <div className={styles.empty} role="status">
      <SearchX size={30} />
      {term ? "검색 결과가 없습니다." : unchecked ? "모두 체크했습니다." : student ? "등록된 반이 없습니다." : "등록된 선생님이 없습니다."}
      {term || unchecked || picked ? (
        <button type="button" onClick={() => { onQuery(""); setUnchecked(false); setSelection(""); }}>전체 보기</button>
      ) : null}
    </div>
  );
  const body = { type, preview, sections: filtered };
  // 다른 날짜를 불러오는 동안 이전 명단을 남겨 스크롤을 지키되, 잘못 체크하지 않게 잠근다.
  const locked = { inert: switching, "aria-busy": switching, className: styles.roster };

  if (view === "simple") {
    const counts = selected ? summary(selected.people) : totals;
    return (
      <section aria-label={`${label} 출석`}>
        <div className={simple.top}>
          {tabs}
          {ready ? (
            <div className={simple.counts} aria-label="출석 현황">
              <span>출석 <b>{counts.attended}</b></span>
              <span>지각 <b>{counts.late}</b></span>
              <span>미체크 <b>{counts.remaining}</b></span>
              <strong>출석률 {counts.rate}%</strong>
            </div>
          ) : null}
        </div>
        {toolbar}
        <div {...locked}>{message ?? <SimpleRoster {...body} />}</div>
      </section>
    );
  }

  if (view === "cards") {
    return (
      <section aria-label={`${label} 출석`}>
        <div className={cards.controls}>{tabs}{toolbar}</div>
        {ready ? (
          <CardFilter type={type} totals={totals} groups={groups}
            selected={picked ? selection : ""} onSelect={setSelection} />
        ) : null}
        <div {...locked}>{message ?? <CardRoster {...body} />}</div>
      </section>
    );
  }

  return (
    <section className={styles.panel} data-type={type} data-active={active} aria-label={`${label} 출석`}>
      <header className={styles.summary}>
        <div>
          <div className={styles.title}>
            <Icon size={26} strokeWidth={2.2} />
            <h2>{label} 출석</h2>
            {ready ? <span><strong>{present}</strong> / {total}명</span> : null}
          </div>
          {ready ? (
            <div className={styles.stats}>
              <span>출석 <b>{attended}</b></span>
              <span>지각 <b>{late}</b></span>
              <span>미체크 <b>{remaining}</b></span>
            </div>
          ) : null}
        </div>
        {ready ? (
          <div className={styles.ring} role="img" aria-label={`출석률 ${rate}%`}>
            <svg viewBox="0 0 100 100" fill="none" strokeWidth="9" aria-hidden="true">
              <circle cx="50" cy="50" r="44" stroke="currentColor" opacity=".13" />
              <circle cx="50" cy="50" r="44" stroke="currentColor" pathLength="100"
                strokeDasharray={`${rate} 100`} strokeLinecap={rate ? "round" : "butt"} transform="rotate(-90 50 50)" />
            </svg>
            <strong>{rate}<small>%</small></strong>
          </div>
        ) : null}
      </header>
      {toolbar}
      <div className={styles.list} ref={list}>
        <div {...locked}>{message ?? <ListRoster {...body} />}</div>
      </div>
    </section>
  );
}
