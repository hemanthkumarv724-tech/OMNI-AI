import React, { useState, useRef, useEffect } from "react";
import {
  Send, User, Volume2, Copy, Check, Download,
  RefreshCw, Plus, Bookmark, AlertCircle
} from "lucide-react";
import { ChatMessage } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface AIChatWorkspaceProps {
  theme: "light" | "dark";
  initialQuery?: string;
}

export default function AIChatWorkspace({ theme, initialQuery }: AIChatWorkspaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState(initialQuery || "");
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const streamIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      if (streamIntervalRef.current) {
        window.clearInterval(streamIntervalRef.current);
      }
    };
  }, []);

  const revealResponse = (fullText: string, modelMsgId: string) => {
    if (streamIntervalRef.current) {
      window.clearInterval(streamIntervalRef.current);
    }
    const words = fullText.split(" ");
    let currentIdx = 0;
    streamIntervalRef.current = window.setInterval(() => {
      currentIdx += 4;
      if (currentIdx >= words.length) {
        if (streamIntervalRef.current) {
          window.clearInterval(streamIntervalRef.current);
          streamIntervalRef.current = null;
        }
        setMessages((prev) =>
          prev.map((m) => (m.id === modelMsgId ? { ...m, content: fullText } : m))
        );
        setLoading(false);
      } else {
        const partial = words.slice(0, currentIdx).join(" ");
        setMessages((prev) =>
          prev.map((m) => (m.id === modelMsgId ? { ...m, content: partial } : m))
        );
      }
    }, 20);
  };

  const requestChatReply = async (promptText: string, history: ChatMessage[]) => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);
    try {
      const token = localStorage.getItem("search_token");
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
        body: JSON.stringify({ message: promptText, history }),
      });

      const raw = await res.text();
      let data: any = {};
      if (raw) {
        try {
          data = JSON.parse(raw);
        } catch {
          data = {};
        }
      }

      if (!res.ok || data.error) {
        throw new Error(data.error || "Unable to generate AI response.");
      }
      if (!data.answer) {
        throw new Error("The assistant returned an empty response. Please try again.");
      }
      return data.answer as string;
    } catch (e: any) {
      if (e?.name === "AbortError") {
        throw new Error("Request timed out. Please try again.");
      }
      if (e instanceof TypeError || /failed to fetch/i.test(e?.message || "")) {
        throw new Error("Unable to reach Omni AI. Please check your connection and try again.");
      }
      throw e;
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: "u-" + Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const newThread = [...messages, userMsg];
    setMessages(newThread);
    setInputText("");
    setLoading(true);

    try {
      const answer = await requestChatReply(text, newThread);
      const modelMsgId = "m-" + Date.now();
      setMessages((prev) => [
        ...prev,
        {
          id: modelMsgId,
          role: "model",
          content: "",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      revealResponse(answer, modelMsgId);
    } catch (e: any) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        {
          id: "err-" + Date.now(),
          role: "model",
          content: e?.message || "Unable to reach Omni AI. Please try again.",
          isError: true,
          retryText: text,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setLoading(false);
    }
  };

  const handleRegenerate = async (lastUserIndex: number) => {
    if (loading) return;
    const targetUserMsg = messages[lastUserIndex];
    if (!targetUserMsg || targetUserMsg.role !== "user") return;

    const trimmedMessages = messages.slice(0, lastUserIndex + 1);
    setMessages(trimmedMessages);
    setLoading(true);

    try {
      const answer = await requestChatReply(targetUserMsg.content, trimmedMessages);
      const modelMsgId = "m-" + Date.now();
      setMessages((prev) => [
        ...prev,
        {
          id: modelMsgId,
          role: "model",
          content: "",
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      revealResponse(answer, modelMsgId);
    } catch (e: any) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        {
          id: "err-" + Date.now(),
          role: "model",
          content: e?.message || "Unable to reach Omni AI. Please try again.",
          isError: true,
          retryText: targetUserMsg.content,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setLoading(false);
    }
  };

  const handleCopy = (content: string, id: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveResponse = async (content: string, id: string) => {
    try {
      const token = localStorage.getItem("search_token");
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: `AI Answer: ${content.slice(0, 45)}...`,
          url: `omni://ai/chat#${id}`,
          type: "ai-answer",
          snippet: content.slice(0, 180),
        }),
      });
      if (res.ok) {
        setSavedId(id);
        setTimeout(() => setSavedId(null), 2500);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSpeak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.slice(0, 400));
    window.speechSynthesis.speak(utterance);
  };

  const handleDownload = () => {
    const thread = messages
      .map((m) => `[${m.timestamp}] ${m.role.toUpperCase()}:\n${m.content}\n`)
      .join("\n---\n\n");
    const blob = new Blob([thread], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Omni_AIChat_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 h-[calc(100vh-5rem)] flex flex-col gap-4"
      id="ai-chat-workspace"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center shrink-0">
            <OmniSpiralLogo size={22} animated={false} theme={theme} />
          </div>
          <div className="text-left">
            <h2 className="text-base font-bold font-display text-light-on-surface dark:text-dark-on-surface">
              OMNI AI Assistant
            </h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Search. Ask. Create.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (streamIntervalRef.current) {
                window.clearInterval(streamIntervalRef.current);
                streamIntervalRef.current = null;
              }
              setLoading(false);
              setMessages([]);
            }}
            className="px-3 py-1.5 rounded-full text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Start New Conversation"
            id="btn-new-chat"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Chat</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={messages.length === 0}
            className="px-3 py-1.5 rounded-full text-xs font-medium border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer transition-colors"
            title="Download Transcript"
            id="btn-download-chat"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Messages Viewport */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 sm:p-6 rounded-xl border bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant space-y-5"
      >
        {messages.length === 0 && (
          <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center p-6 select-none">
            <button
              type="button"
              onClick={() => textareaRef.current?.focus()}
              className="w-20 h-20 rounded-full bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center mb-4 hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
              aria-label="Focus message input"
            >
              <OmniSpiralLogo size={44} animated={true} theme={theme} />
            </button>
            <h3 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-light-on-surface dark:text-dark-on-surface">
              OMNI AI
            </h3>
            <p className="text-sm font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Search. Ask. Create.
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 max-w-sm">
              Type your question below to start a direct conversation.
            </p>
          </div>
        )}

        {messages.map((msg, index) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex gap-3 text-left max-w-3xl ${
                isUser ? "ml-auto flex-row-reverse" : "mr-auto"
              }`}
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
                {isUser ? (
                  <User className="w-4 h-4" />
                ) : (
                  <OmniSpiralLogo size={16} animated={false} theme={theme} />
                )}
              </div>

              <div
                className={`p-4 rounded-xl text-sm leading-relaxed ${
                  isUser
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                    : "bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                }`}
              >
                {msg.isError ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-light-error dark:text-dark-error font-medium text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{msg.content}</span>
                    </div>
                    {msg.retryText && (
                      <button
                        type="button"
                        onClick={() => handleSendMessage(msg.retryText)}
                        className="px-3.5 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">
                    {msg.content || (loading && !isUser ? "..." : "")}
                  </div>
                )}

                {!isUser && msg.content && !msg.isError && (
                  <div className="mt-3 pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.content)}
                        className="p-1.5 rounded-full hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
                        title="Speak response"
                        aria-label="Speak response"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.content, msg.id)}
                        className="p-1.5 rounded-full hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
                        title="Copy response"
                        aria-label="Copy response"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveResponse(msg.content, msg.id)}
                        className="p-1.5 rounded-full hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
                        title="Save to bookmarks"
                        aria-label="Save response"
                      >
                        {savedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {index > 0 && messages[index - 1]?.role === "user" && (
                        <button
                          type="button"
                          onClick={() => handleRegenerate(index - 1)}
                          className="p-1.5 rounded-full hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
                          title="Regenerate response"
                          aria-label="Regenerate response"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && messages[messages.length - 1]?.content !== "" && (
          <div className="flex gap-3 text-left max-w-2xl mr-auto items-center">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface">
              <OmniSpiralLogo size={16} animated={false} theme={theme} />
            </div>
            <OmniSpiralLoader inline size="compact" theme={theme} />
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="relative"
      >
        <div className="flex items-end gap-2 px-4 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary transition-colors">
          <div className="flex-1 flex flex-col justify-center min-w-0">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Ask OMNI AI anything..."
              aria-label="Ask OMNI AI anything"
              className="w-full bg-transparent border-none focus:ring-0 focus:outline-none text-sm resize-none leading-relaxed max-h-32 overflow-y-auto text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
            />
            <span className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Ctrl + Enter to send &middot; Enter for newline
            </span>
          </div>
          <button
            type="submit"
            disabled={loading || !inputText.trim()}
            aria-label="Send message"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            title="Send Message"
            id="btn-send-ai-message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
