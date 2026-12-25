import React, { useState, useRef, useEffect } from "react";
import { Send, MessageSquare, Trash2, User } from "lucide-react";
import { ChatMessage } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface AIChatConsoleProps {
  query: string;
  chatHistory: ChatMessage[];
  onSendMessage: (text: string) => void;
  loading: boolean;
  onClearHistory: () => void;
  theme: "light" | "dark";
}

export default function AIChatConsole({
  query,
  chatHistory,
  onSendMessage,
  loading,
  onClearHistory,
  theme,
}: AIChatConsoleProps) {
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;
    onSendMessage(inputText);
    setInputText("");
  };

  return (
    <div
      className="flex flex-col h-full rounded-xl border bg-light-surface dark:bg-dark-surface border-light-outline-variant dark:border-dark-outline-variant overflow-hidden"
      id="ai-chat-console"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 bg-light-surface-container-low dark:bg-dark-surface-container-low">
        <div className="flex items-center gap-2.5 min-w-0">
          <OmniSpiralLogo size={20} animated={false} theme={theme} />
          <div className="min-w-0">
            <h4 className="font-semibold text-xs text-light-on-surface dark:text-dark-on-surface truncate">
              Follow-up Assistant
            </h4>
            <span className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant truncate block">
              {query}
            </span>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="text-xs font-medium flex items-center gap-1 px-2.5 py-1 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer shrink-0"
            title="Clear Chat Thread"
            id="btn-clear-chat"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
        id="chat-messages-container"
      >
        {chatHistory.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4">
            <MessageSquare className="w-7 h-7 text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2" />
            <p className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface">
              Ask a follow-up question
            </p>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xs mt-1">
              Dig deeper into your search results directly in this thread.
            </p>
          </div>
        ) : (
          chatHistory.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex gap-2.5 text-left max-w-[90%] ${
                  isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface">
                  {isUser ? (
                    <User className="w-3.5 h-3.5" />
                  ) : (
                    <OmniSpiralLogo size={14} animated={false} theme={theme} />
                  )}
                </div>

                <div
                  className={`p-3 rounded-xl text-xs leading-relaxed ${
                    isUser
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                      : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface"
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.content}</p>
                  <span className="text-[10px] font-mono tabular-nums opacity-65 mt-1.5 block text-right">
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex gap-2.5 text-left mr-auto max-w-[85%] items-center">
            <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <OmniSpiralLogo size={14} animated={false} theme={theme} />
            </div>
            <OmniSpiralLoader inline size="compact" theme={theme} />
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low"
        id="ai-chat-input-form"
      >
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary transition-colors">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={loading}
            placeholder="Ask a follow-up question..."
            aria-label="Ask a follow-up question"
            className="flex-1 min-w-0 bg-transparent border-none text-xs outline-none py-1.5 text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
            id="chat-console-input"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || loading}
            aria-label="Send message"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            id="btn-chat-send"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
