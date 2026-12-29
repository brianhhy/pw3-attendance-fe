import { memo } from "react";
import { UserRound } from "lucide-react";
import CheckIn from "./CheckIn";
import MemberName from "./MemberName";
import { navigate, type RosterBodyProps } from "./rosterData";
import styles from "./attendance.module.css";

export default memo(function ListRoster({ type, preview, sections }: RosterBodyProps) {
  if (type === "teacher") {
    return (
      <ul className={styles.teachers} onKeyDown={navigate}>
        {sections.flatMap(({ people }) => people).map((teacher) => (
          <li key={teacher.id}>
            <span className={styles.initial} data-color={Math.abs(teacher.id) % 5} aria-hidden>
              {teacher.name.charAt(0)}
            </span>
            <div>
              <MemberName person={teacher} type={type} preview={preview} className={styles.name} />
              <p>{teacher.description}</p>
            </div>
            <CheckIn person={teacher} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className={styles.classes}>
      {sections.map(({ title, teacher, people, totals }) => (
        <article className={styles.room} key={title}>
          <header>
            <div>
              <h3>{title}</h3>
              <p><UserRound size={14} />{teacher}</p>
            </div>
            <span aria-label={`출석 ${totals.present}명, 전체 ${totals.total}명`}>
              <b>{totals.present}</b> / {totals.total}명
            </span>
          </header>
          <ul onKeyDown={navigate}>
            {people.map((student) => (
              <li key={student.id}>
                <span className={styles.number}>{String(student.number).padStart(2, "0")}</span>
                <MemberName person={student} type={type} preview={preview} className={styles.name} />
                <CheckIn person={student} />
              </li>
            ))}
          </ul>
          {people.length ? null : <p className={styles.empty}>등록된 학생이 없습니다.</p>}
        </article>
      ))}
    </div>
  );
});
