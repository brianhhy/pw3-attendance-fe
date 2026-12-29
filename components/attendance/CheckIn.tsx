"use client";

import { useState } from "react";
import { Check, CircleCheck, Clock3, LoaderCircle } from "lucide-react";
import { statusLabel, type Person } from "./rosterData";
import styles from "./attendance.module.css";

export default function CheckIn({ person, className }: { person: Person; className?: string }) {
  const { name, status, onMark } = person;
  const [saving, setSaving] = useState(false);
  const [fresh, setFresh] = useState(false);
  const label = status ? statusLabel[status] : "출석하기";

  async function mark() {
    if (saving || status) return;
    setSaving(true);
    setFresh(true);
    try {
      if (!await onMark()) setFresh(false);
    } finally {
      setSaving(false);
    }
  }

  // 체크한 뒤에도 같은 버튼을 유지해 키보드 초점이 사라지지 않게 한다.
  return (
    <button
      type="button"
      className={`${styles.mark} ${className ?? (status ? styles.status : styles.checkIn)}`}
      data-status={status ?? "pending"}
      data-fresh={fresh && !!status}
      aria-label={`${name} ${label}`}
      aria-busy={saving}
      aria-disabled={saving || !!status}
      onClick={mark}
      onAnimationEnd={(event) => {
        if (event.animationName.includes("checked")) setFresh(false);
      }}
    >
      {status === "ATTEND" ? <CircleCheck size={16} strokeWidth={2.4} />
        : status === "LATE" ? <Clock3 size={16} strokeWidth={2.4} />
        : saving ? <LoaderCircle size={16} className="animate-spin" />
        : status ? null
        : <Check size={16} strokeWidth={2.6} />}
      {label}
    </button>
  );
}
