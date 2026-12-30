"use client";

import { Paperclip } from "lucide-react";

interface MessageComposerProps {
  message: string;
  selectedRecipients: number[];
  onMessageChange: (message: string) => void;
  onSend: () => void;
}

export default function MessageComposer({
  message,
  selectedRecipients,
  onMessageChange,
  onSend,
}: MessageComposerProps) {
  return (
    <section className="flex flex-col">
      <h2 className="mb-3 font-semibold text-foreground">4. 내용</h2>

      <div className="flex min-h-96 flex-1 flex-col p-4 rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <textarea
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          aria-label="메시지 내용"
          placeholder="보낼 내용"
          disabled={selectedRecipients.length === 0}
          className="w-full flex-1 resize-none rounded-lg border border-input bg-background p-4 text-base leading-relaxed text-foreground placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          maxLength={90}
        />
        <div className="mt-3 flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={selectedRecipients.length === 0}
            className="flex items-center gap-1.5 font-medium text-brand-text enabled:hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Paperclip className="h-4 w-4" strokeWidth={1.5} />
            파일 첨부
          </button>
          <span className="tabular-nums text-gray-500 dark:text-gray-400">{message.length}/90자</span>
        </div>
        <button
          type="button"
          onClick={onSend}
          disabled={selectedRecipients.length === 0 || !message.trim()}
          className="mt-4 h-11 w-full rounded-lg bg-brand text-sm font-medium text-white transition-colors enabled:hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50"
        >
          {selectedRecipients.length > 0 ? `${selectedRecipients.length}명에게 보내기` : "보내기"}
        </button>
      </div>
    </section>
  );
}
