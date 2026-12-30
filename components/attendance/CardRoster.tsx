import { memo, type MouseEvent } from "react";
import { UserRound } from "lucide-react";
import CheckIn from "./CheckIn";
import MemberName from "./MemberName";
import StatusMenu from "./StatusMenu";
import { navigate, summary, tabName, type RosterBodyProps, type Section, type Totals } from "./rosterData";
import styles from "./cards.module.css";

interface FilterProps {
  type: "student" | "teacher";
  totals: Totals;
  groups: Section[];
  selected: string;
  onSelect: (title: string) => void;
}

// 학생은 학년, 선생님은 역할로 고르는 한 줄 탭
export function CardFilter({ type, totals, groups, selected, onSelect }: FilterProps) {
  const tabs = Array.from(new Set(groups.map(tabName)));
  const count = (sections: Section[]) => {
    const { present, total } = summary(sections.flatMap(({ people }) => people));
    return <span>{present}/{total}</span>;
  };

  return (
    <div className={styles.filterRow}>
      <div className={styles.classTabs} role="group" aria-label={type === "student" ? "학년 선택" : "역할 선택"}>
        <button type="button" aria-pressed={!selected} onClick={() => onSelect("")}>전체{count(groups)}</button>
        {tabs.map((name) => (
          <button key={name} type="button" aria-pressed={selected === name} onClick={() => onSelect(name)}>
            {name}{count(groups.filter((section) => tabName(section) === name))}
          </button>
        ))}
      </div>
      <p className={styles.totals}>
        <span>출석 <b>{totals.attended}</b></span>
        <span>지각 <b>{totals.late}</b></span>
        <span>미체크 <b>{totals.remaining}</b></span>
      </p>
    </div>
  );
}

// 카드 어디를 눌러도 안쪽의 출석 버튼을 누른 것과 같다. 길게 눌러 메뉴를 연 뒤 손을 뗄 때는 제외한다.
function pressCard(event: MouseEvent<HTMLLIElement>) {
  if ((event.target as Element).closest("button") || event.currentTarget.dataset.state === "open") return;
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
          <StatusMenu key={person.id} person={person} group={person.description ?? title}>
            <li className={styles.tile} data-status={person.status ?? (person.deleted ? "closed" : "pending")} onClick={pressCard}>
              {person.number ? <span className={styles.number}>{String(person.number).padStart(2, "0")}</span> : null}
              <MemberName person={person} type={type} preview={preview} className={styles.name} />
              {person.description ? <p>{person.description}</p> : null}
              <CheckIn person={person} />
            </li>
          </StatusMenu>
        ))}
      </ul>
      {people.length ? null : <p>등록된 학생이 없습니다.</p>}
    </article>
  ));
});
