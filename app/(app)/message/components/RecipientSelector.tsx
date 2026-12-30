"use client";

import { useState } from "react";
import Search from "@/app/(shared)/(components)/Search";

type MessageMethod = "message" | "kakao" | null;
type MessageTarget = "student" | "parent" | null;

interface Recipient {
  id: number;
  name: string;
  displayName: string;
  grade: string;
  phone: string;
}

interface RecipientSelectorProps {
  method: MessageMethod;
  target: MessageTarget;
  recipients: Recipient[];
  selectedRecipients: number[];
  onToggleRecipient: (id: number) => void;
  onToggleAllRecipients: () => void;
}

export default function RecipientSelector({
  method,
  target,
  recipients,
  selectedRecipients,
  onToggleRecipient,
  onToggleAllRecipients,
}: RecipientSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRecipients = recipients.filter((recipient) =>
    searchQuery ? recipient.name.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-semibold text-foreground">3. 받는 사람</h2>
        <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">
          <strong className="font-semibold text-foreground">{selectedRecipients.length}</strong>/{recipients.length}명
        </span>
      </div>

      <div className="flex h-96 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <fieldset disabled={!method} className="flex items-center justify-between gap-3 border-b border-gray-200 p-4 disabled:opacity-50 dark:border-gray-700">
          <Search searchQuery={searchQuery} onSearchChange={setSearchQuery} />
          <button type="button" onClick={onToggleAllRecipients} className="shrink-0 text-sm font-medium text-brand-text enabled:hover:underline disabled:cursor-not-allowed">
            {recipients.length > 0 && selectedRecipients.length === recipients.length ? "전체 해제" : "전체 선택"}
          </button>
        </fieldset>

        {!target || filteredRecipients.length === 0 ? (
          <p className="m-auto px-4 text-center text-sm text-gray-500 dark:text-gray-400">
            {!target
              ? "받는 대상을 먼저 고르세요."
              : recipients.length > 0
                ? "검색 결과가 없습니다"
                : target === "parent"
                  ? "학부모 연락처가 등록된 학생이 없습니다"
                  : "학생이 없습니다"}
          </p>
        ) : (
          <ul className="min-h-0 flex-1 divide-y divide-gray-200 overflow-y-auto dark:divide-gray-700">
            {filteredRecipients.map((recipient) => (
              <li key={recipient.id}>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 text-sm transition-colors hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    type="checkbox"
                    checked={selectedRecipients.includes(recipient.id)}
                    onChange={() => onToggleRecipient(recipient.id)}
                    disabled={!method}
                    className="h-4 w-4 accent-brand disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <span className="font-medium text-foreground">{recipient.displayName}</span>
                  <span className="ml-auto text-gray-500 dark:text-gray-400">{recipient.grade}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
