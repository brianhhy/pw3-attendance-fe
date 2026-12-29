import { memo } from "react";
import CheckIn from "./CheckIn";
import MemberName from "./MemberName";
import { navigate, type RosterBodyProps } from "./rosterData";
import styles from "./simple.module.css";

export default memo(function SimpleRoster({ type, preview, sections }: RosterBodyProps) {
  return (
    <div className={styles.groups}>
      {sections.map(({ title, people, teacher, totals }) => (
        <section className={styles.room} key={title} aria-label={title}>
          {type === "student" && (
            <header>
              <div>
                <h2>{title}</h2>
                <p>{teacher}</p>
              </div>
              <span aria-label={`출석 ${totals.present}명, 전체 ${totals.total}명`}>
                <b>{totals.present}</b> / {totals.total}명
              </span>
            </header>
          )}
          <ul onKeyDown={navigate}>
            {people.map((person) => (
              <li key={person.id}>
                {person.number ? <small>{String(person.number).padStart(2, "0")}</small> : null}
                <div className={styles.identity}>
                  <MemberName person={person} type={type} preview={preview} className={styles.name} />
                  {person.description ? <p>{person.description}</p> : null}
                </div>
                <CheckIn person={person} className={styles.action} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
});
