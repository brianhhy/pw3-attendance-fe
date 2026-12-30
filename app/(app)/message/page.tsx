"use client";

import { useState, useEffect, useMemo } from "react";
import useAttendanceStore from "../../(shared)/(store)/attendanceStore";
import RecipientSelector from "./components/RecipientSelector";
import MessageComposer from "./components/MessageComposer";

type MessageTarget = "student" | "parent" | null;
type MessageMethod = "message" | "kakao" | null;

interface Recipient {
  id: number;
  name: string;
  displayName: string;
  grade: string;
  phone: string;
}

export default function MessagePage() {
  const { students, getStudents } = useAttendanceStore();
  const [target, setTarget] = useState<MessageTarget>(null);
  const [method, setMethod] = useState<MessageMethod>(null);
  const [selectedRecipients, setSelectedRecipients] = useState<number[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getStudents();
  }, [getStudents]);

  // target에 따라 수신자 목록 필터링
  const recipients: Recipient[] = useMemo(() => {
    if (!target) return [];

    const currentYear = String(new Date().getFullYear());

    return students
      .filter((student) => {
        // 학생 선택 시: 모든 학생
        if (target === "student") return true;
        // 학부모 선택 시: parentPhone이 있는 학생만
        if (target === "parent") return student.parentPhone !== null && student.parentPhone !== "";
        return false;
      })
      .map((student) => {
        const classes = student.classesByYear?.[currentYear];
        let gradeText = "";
        if (classes && classes.length > 0) {
          const firstClass = classes[0];
          const schoolLabel = firstClass.schoolType === "MIDDLE" ? "중학교" : "고등학교";
          gradeText = `${schoolLabel} ${firstClass.grade}학년 ${firstClass.classNumber}반`;
        }

        return {
          id: student.id,
          name: student.name,
          displayName: target === "parent" ? `${student.name}의 부모님` : student.name,
          grade: gradeText || "미지정",
          phone: target === "parent" ? (student.parentPhone || "") : (student.phone || ""),
        };
      });
  }, [students, target]);

  // 메시지 대상(학생/학부모)을 선택하고 수신자 선택 목록을 초기화한다.
  const handleTargetSelect = (selectedTarget: MessageTarget) => {
    setTarget(selectedTarget);
    setSelectedRecipients([]); // 대상 변경 시 선택 초기화
  };

  // 전송 수단(문자/카카오톡)을 선택한다.
  const handleMethodSelect = (selectedMethod: MessageMethod) => {
    setMethod(selectedMethod);
  };

  // 수신자 ID를 선택/해제 토글한다.
  const toggleRecipient = (id: number) => {
    setSelectedRecipients((prev) =>
      prev.includes(id) ? prev.filter((recipientId) => recipientId !== id) : [...prev, id]
    );
  };

  // 전체 수신자를 일괄 선택하거나 전체 해제한다.
  const toggleAllRecipients = () => {
    if (selectedRecipients.length === recipients.length) {
      setSelectedRecipients([]);
    } else {
      setSelectedRecipients(recipients.map((r) => r.id));
    }
  };

  // 메시지를 전송한다. (TODO: 전송 API 연동 필요)
  const handleSend = () => {};

  return (
    <div className="mx-auto w-full max-w-7xl p-4 sm:p-6">
      <h1 className="mb-6 text-2xl font-bold text-foreground">메시지</h1>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-8">
          <ChoiceStep
            title="1. 받는 대상"
            options={[{ value: "student", label: "학생" }, { value: "parent", label: "학부모" }]}
            value={target}
            onChange={handleTargetSelect}
          />
          <ChoiceStep
            title="2. 전송 수단"
            options={[{ value: "message", label: "메시지" }, { value: "kakao", label: "카카오톡" }]}
            value={method}
            onChange={handleMethodSelect}
            disabled={!target}
          />
          <RecipientSelector
            method={method}
            target={target}
            recipients={recipients}
            selectedRecipients={selectedRecipients}
            onToggleRecipient={toggleRecipient}
            onToggleAllRecipients={toggleAllRecipients}
          />
        </div>

        <MessageComposer
          message={message}
          selectedRecipients={selectedRecipients}
          onMessageChange={setMessage}
          onSend={handleSend}
        />
      </div>
    </div>
  );
}

interface ChoiceStepProps<T extends string> {
  title: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}

function ChoiceStep<T extends string>({ title, options, value, onChange, disabled }: ChoiceStepProps<T>) {
  return (
    <section>
      <h2 className="mb-3 font-semibold text-foreground">{title}</h2>
      <div className="flex gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={`h-10 rounded-lg border px-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 ${
              value === option.value
                ? "border-brand bg-brand-soft text-brand-text"
                : "border-gray-200 bg-white text-gray-600 enabled:hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:enabled:hover:bg-gray-800"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}
