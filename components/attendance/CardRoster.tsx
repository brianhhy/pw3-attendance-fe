import { memo, type MouseEvent, type ReactNode } from "react";
import { LayoutGrid, UserRound } from "lucide-react";
import CheckIn from "./CheckIn";
import MemberName from "./MemberName";
import { navigate, summary, type RosterBodyProps, type Section, type Totals } from "./rosterData";
import styles from "./cards.module.css";

interface RailProps {
  type: "student" | "teacher";
  tabs: ReactNode;
  totals: Totals;
  groups: Section[];
  selected: string;
  onSelect: (title: string) => void;
}

export function CardRail({ type, tabs, totals, groups, selected, onSelect }: RailProps) {
  const student = type === "student";
  const { present, total, attended, late, remaining, rate } = totals;
  const title = student ? "학급 선택" : "역할 선택";

  return (
    <aside className={styles.rail}>
      <div className={styles.overview}>
        {tabs}
        <div className={styles.count}>
          <strong>{present}</strong> / {total}명
          <span>{rate}%</span>
        </div>
        <div className={styles.bar}><span style={{ transform: `scaleX(${rate / 100})` }} /></div>
        <div className={styles.stats}>
          <span>출석 <b>{attended}</b></span>
          <span>지각 <b>{late}</b></span>
          <span>미체크 <b>{remaining}</b></span>
        </div>
      </div>
      <nav className={styles.groups} aria-label={title}>
        <h2>{title}</h2>
        <button type="button" aria-pressed={!selected} onClick={() => onSelect("")}>
          <LayoutGrid size={18} />전체 {student ? "학급" : "선생님"}
          <span>{present}/{total}</span>
        </button>
        {groups.map(({ title, people }) => {
          const count = summary(people.map((person) => person.status));
          return (
            <button key={title} type="button" aria-pressed={selected === title} onClick={() => onSelect(title)}>
              {title}
              <span>{count.present}/{count.total}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

// 카드 어디를 눌러도 안쪽의 출석 버튼을 누른 것과 같다.
function pressCard(event: MouseEvent<HTMLLIElement>) {
  if ((event.target as Element).closest("button")) return;
  event.currentTarget.querySelector("button")?.click();
}

export default memo(function CardRoster({ type, preview, sections }: RosterBodyProps) {
  return sections.map(({ title, people, totals, teacher }) => (
    <article key={title}>
      <header className={styles.heading}>
        <h2>{title}</h2>
        {teacher ? <p><UserRound size={15} />{teacher}</p> : null}
        <span>{totals.present}/{totals.total}명 <b>{totals.rate}%</b></span>
      </header>
      <ul className={styles.grid} onKeyDown={navigate}>
        {people.map((person) => (
          <li key={person.id} className={styles.tile} data-status={person.status ?? "pending"} onClick={pressCard}>
            {person.number ? <span className={styles.number}>{String(person.number).padStart(2, "0")}</span> : null}
            <MemberName person={person} type={type} preview={preview} className={styles.name} />
            {person.description ? <p>{person.description}</p> : null}
            <CheckIn person={person} />
          </li>
        ))}
      </ul>
      {people.length ? null : <p>등록된 학생이 없습니다.</p>}
    </article>
  ));
});
