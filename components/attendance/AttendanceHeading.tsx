import type { ReactNode } from "react";
import styles from "./heading.module.css";

interface Props {
  badge?: ReactNode;
  // 카드형은 날짜를 검색 줄에 두므로 비워 둔다.
  children?: ReactNode;
}

export default function AttendanceHeading({ badge, children }: Props) {
  return (
    <div className={styles.heading}>
      <h1>출석 체크 {badge}</h1>
      {children}
    </div>
  );
}
