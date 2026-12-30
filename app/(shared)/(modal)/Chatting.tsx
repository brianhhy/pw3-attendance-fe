"use client";

import Image from "next/image";
import logo from "@/public/images/logo.png";
import { useState, useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { X } from "lucide-react";
import { sendChatMessage } from "../(api)/ai";
import ReactMarkdown from "react-markdown";

interface Message {
  id: string;
  type: "user" | "bot";
  content: string;
  time: string;
  isTyping?: boolean;
  displayedChars?: string[];
}

interface ChattingProps {
  isOpen: boolean;
  isClosing: boolean;
  onClose: () => void;
}

export default function Chatting({ isOpen, isClosing, onClose }: ChattingProps) {
  const [currentTime, setCurrentTime] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(`${now.getHours()}:${now.getMinutes().toString().padStart(2, "0")}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOpen && !isClosing) {
      setMessages([]);
      setInputValue("");
    } else if (!isOpen) {
      setMessages([]);
      setInputValue("");
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
    }
  }, [isOpen, isClosing]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const { mutate: sendMessage, isPending: isLoading } = useMutation({
    mutationFn: (question: string) => sendChatMessage(question),
    onMutate: (question) => {
      const now = new Date();
      const timeString = `${now.getHours()}:${now.getMinutes().toString().padStart(2, "0")}`;
      setMessages((prev) => [...prev, { id: Date.now().toString(), type: "user", content: question, time: timeString }]);
      setInputValue("");
      return { timeString };
    },
    onSuccess: (response, _question, context) => {
      const timeString = context?.timeString ?? currentTime;
      const fullContent = response.answer || response.message || "응답을 받지 못했습니다.";
      const botMessageId = (Date.now() + 1).toString();

      setMessages((prev) => [...prev, { id: botMessageId, type: "bot", content: fullContent, time: timeString, isTyping: true, displayedChars: [] }]);

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }

      const chars = [...fullContent];
      let charIndex = 0;

      function typeNext() {
        if (charIndex >= chars.length) {
          setMessages((prev) => prev.map((msg) => msg.id === botMessageId ? { ...msg, isTyping: false } : msg));
          return;
        }
        const ch = chars[charIndex++];
        setMessages((prev) => prev.map((msg) => msg.id === botMessageId ? { ...msg, displayedChars: [...(msg.displayedChars ?? []), ch] } : msg));
        let delay = 25 + Math.random() * 20;
        if (".,!?:".includes(ch)) delay = 160 + Math.random() * 120;
        else if (ch === "\n") delay = 220;
        typingTimeoutRef.current = setTimeout(typeNext, delay);
      }
      typeNext();
    },
    onError: (_error, _question, context) => {
      const timeString = context?.timeString ?? currentTime;
      setMessages((prev) => [...prev, { id: (Date.now() + 2).toString(), type: "bot", content: "죄송합니다. 오류가 발생했습니다. 다시 시도해주세요.", time: timeString }]);
    },
  });

  const handleButtonClick = (question: string) => {
    sendMessage(question);
  };

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && !isLoading) {
      sendMessage(inputValue);
    }
  };

  if (!isOpen && !isClosing) return null;

  return (
    <div className={`fixed z-[99999] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-lg flex flex-col
      sm:bottom-24 sm:right-6 sm:w-96 sm:h-[80vh] sm:max-h-[80vh] sm:rounded-lg
      max-sm:inset-0 max-sm:h-full max-sm:w-full max-sm:rounded-none
      ${isClosing ? "animate-slide-down" : "animate-slide-up"}
    `}>
      {/* Header */}
      <div className="p-4 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between rounded-t-lg">
        <h3 className="font-semibold text-gray-800 dark:text-gray-100">출석 도우미</h3>
        <button
          onClick={onClose}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 p-4 overflow-y-auto bg-white dark:bg-gray-900">
        {/* Date Divider */}
        <div className="flex items-center justify-center mb-4">
          <span className="text-xs text-gray-600 dark:text-gray-400 bg-white dark:bg-gray-900 px-3 py-1 rounded-full">
            오늘
          </span>
        </div>

        {/* Bot Message */}
        <div className="flex items-start gap-2 mb-4">
          <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
            <Image src={logo} alt="" width={28} height={28} />
          </div>
          <div className="flex flex-col gap-2 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">출석 도우미</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">{currentTime}</span>
            </div>

            {/* First Message */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl rounded-tl-none p-3">
              <p className="text-sm text-gray-800 dark:text-gray-100">안녕하세요. 무엇을 도와드릴까요?</p>
            </div>

            {/* Second Message */}
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl rounded-tl-none p-3">
              <p className="text-sm text-gray-800 dark:text-gray-100">문의하실 내용을 간단히 입력하시거나, 아래 버튼을 선택해 주세요.</p>
            </div>

            {/* Suggestion Buttons */}
            <div className="flex flex-wrap gap-2 mt-2">
                <button
                  onClick={() => handleButtonClick("이번 달 한 번도 안 나온 학생 알려줘")}
                  className="px-3 py-2 bg-white dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                >
                  장기 결석자 조회
                </button>
                <button
                  onClick={() => handleButtonClick("3주 연속 결석한 학생")}
                  className="px-3 py-2 bg-white dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                >
                  연속 결석자 조회
                </button>
                <button
                  onClick={() => handleButtonClick("지각이 잦은 학생 알려줘")}
                  className="px-3 py-2 bg-white dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                >
                  지각률 높은 학생
                </button>
                <button
                  onClick={() => handleButtonClick("학년별 출석률 알려줘")}
                  className="px-3 py-2 bg-white dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                >
                  학년별 평균 출석률
                </button>
                <button
                  onClick={() => handleButtonClick("관리가 필요한 학생")}
                  className="px-3 py-2 bg-white dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                >
                  관리 필요 학생 조회
                </button>
                <button
                  onClick={() => handleButtonClick("신입생 중 연속 출석한 학생")}
                  className="px-3 py-2 bg-white dark:bg-gray-800 rounded-lg text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
                >
                  신입생 정착 현황
                </button>
              </div>
          </div>
        </div>

        {/* User and AI Messages */}
        {messages.map((message) => (
          <div key={message.id} className={`flex items-start gap-2 mb-4 ${message.type === "user" ? "flex-row-reverse" : ""}`}>
            {message.type === "bot" && (
              <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                <Image src={logo} alt="" width={28} height={28} />
              </div>
            )}
            <div className="flex flex-col gap-1 flex-1">
              <div className={`flex items-center gap-2 ${message.type === "user" ? "justify-end" : ""}`}>
                {message.type === "bot" && <span className="text-xs font-medium text-gray-700 dark:text-gray-300">출석 도우미</span>}
                <span className="text-xs text-gray-500 dark:text-gray-400">{message.time}</span>
                {message.type === "user" && <span className="text-xs font-medium text-gray-700 dark:text-gray-300">나</span>}
              </div>
              <div className={`rounded-xl p-3 ${
                message.type === "user"
                  ? "bg-brand  text-white rounded-tr-none ml-auto"
                  : "bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-100 rounded-tl-none"
              }`}>
                {message.type === "user" ? (
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                ) : message.isTyping ? (
                  <div className="text-sm leading-relaxed">
                    {(message.displayedChars ?? []).map((ch, i) =>
                      ch === "\n" ? (
                        <br key={i} />
                      ) : (
                        <span key={i} className="typing-token">{ch}</span>
                      )
                    )}
                    <span className="typing-cursor" />
                  </div>
                ) : (
                  <div className="text-sm markdown-content">
                    <ReactMarkdown
                      components={{
                        p: ({ node, ...props }) => <p className="my-1" {...props} />,
                        ul: ({ node, ...props }) => <ul className="my-1 ml-4 list-disc" {...props} />,
                        ol: ({ node, ...props }) => <ol className="my-1 ml-4 list-decimal" {...props} />,
                        li: ({ node, ...props }) => <li className="my-0.5" {...props} />,
                        strong: ({ node, ...props }) => <strong className="font-bold text-gray-900 dark:text-gray-100" {...props} />,
                        em: ({ node, ...props }) => <em className="not-italic font-medium" {...props} />,
                        code: ({ node, ...props }) => <code className="bg-gray-100 dark:bg-gray-700 dark:text-gray-100 px-1 py-0.5 rounded text-xs" {...props} />,
                      }}
                    >
                      {message.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-start gap-2 mb-4">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <Image src={logo} alt="" width={28} height={28} />
            </div>
            <div className="bg-gray-50 dark:bg-gray-800 rounded-xl rounded-tl-none p-3">
              <p role="status" className="text-sm text-gray-600 dark:text-gray-300">답변을 준비하고 있습니다.</p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 rounded-b-lg">
        <form onSubmit={handleInputSubmit} className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="질문 입력"
            disabled={isLoading || messages.some((m) => m.isTyping)}
            className="flex-1 px-4 py-3 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand text-sm disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isLoading || messages.some((m) => m.isTyping) || !inputValue.trim()}
            className="p-3 bg-brand  hover:bg-brand-strong rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
