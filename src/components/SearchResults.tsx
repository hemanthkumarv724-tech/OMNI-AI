import React, { useState, useEffect, useRef } from "react";
import {
  Globe, Sparkles, Bookmark, Share2, Download,
  ExternalLink, Check, Mic, Camera, Plus, ArrowUp,
  ArrowDown, Copy, ThumbsUp, ThumbsDown, Volume2, VolumeX,
  ChevronDown, ChevronUp, AlertCircle, Upload, X
} from "lucide-react";
import { WebResult, ImageResult, VideoResult, SearchSettings, BookmarkItem, SearchTurn } from "../types";
import OmniSpiralLoader from "./OmniSpiralLoader";
import LiveDateWeatherCard, { isLiveDateOrWeatherQuery } from "./LiveDateWeatherCard";

interface SearchResultsProps {
  query: string;
  results: {
    web: WebResult[];
    images?: ImageResult[];
    videos?: VideoResult[];
    intent?: "direct_answer" | "web_request" | "current_info";
    sources?: WebResult[];
  };
  aiAnswer: string;
  aiLoading: boolean;
  searchError?: string | null;
  turns?: SearchTurn[];
  onRetry?: () => void;
  onRetryTurn?: (turnId: string, query: string, mode: 'web' | 'ai') => void;
  onBookmark: (item: any) => void;
  savedBookmarks: BookmarkItem[];
  settings: SearchSettings;
  theme: "light" | "dark";
  onFollowUpSearch: (query: string) => void;
  onAttachImageSearch?: (query: string, base64: string) => void;
  onTriggerLens?: () => void;
}

const CODE_KEYWORDS = new Set([
  "def", "return", "import", "from", "class", "if", "elif", "else", "for", "while",
  "in", "not", "and", "or", "True", "False", "None", "try", "except", "finally",
  "with", "as", "break", "continue", "pass", "lambda", "yield", "async", "await",
  "const", "let", "var", "function", "export", "default", "new", "this", "typeof",
  "int", "float", "double", "char", "void", "struct", "include", "printf", "scanf",
  "public", "private", "static", "boolean", "string", "true", "false", "null"
]);

function highlightCodeLine(line: string, lang: string, isDark: boolean) {
  const commentChar = /python|py|bash|sh|yaml|yml|ruby/i.test(lang) ? "#" : "//";
  const tokens: React.ReactNode[] = [];
  let i = 0;

  while (i < line.length) {
    // Line comment
    if (line.startsWith(commentChar, i)) {
      tokens.push(
        <span key={i} className={isDark ? "text-[#7A8499] italic" : "text-[#6B7280] italic"}>
          {line.slice(i)}
        </span>
      );
      break;
    }
    // Quoted strings
    if (line[i] === '"' || line[i] === "'") {
      const q = line[i];
      let end = i + 1;
      while (end < line.length && line[end] !== q) {
        if (line[end] === "\\") end++;
        end++;
      }
      const str = line.slice(i, Math.min(end + 1, line.length));
      tokens.push(
        <span key={i} className={isDark ? "text-[#A3D9A5]" : "text-[#166534]"}>
          {str}
        </span>
      );
      i = end + 1;
      continue;
    }
    // Word / identifier / keyword
    if (/[A-Za-z_]/.test(line[i])) {
      let end = i + 1;
      while (end < line.length && /[A-Za-z0-9_]/.test(line[end])) end++;
      const word = line.slice(i, end);
      if (CODE_KEYWORDS.has(word)) {
        tokens.push(
          <span key={i} className={isDark ? "text-[#7AB8FF] font-medium" : "text-[#1D4ED8] font-medium"}>
            {word}
          </span>
        );
      } else {
        tokens.push(word);
      }
      i = end;
      continue;
    }
    // Numbers
    if (/[0-9]/.test(line[i])) {
      let end = i + 1;
      while (end < line.length && /[0-9.]/.test(line[end])) end++;
      tokens.push(
        <span key={i} className={isDark ? "text-[#F2C97D]" : "text-[#B45309]"}>
          {line.slice(i, end)}
        </span>
      );
      i = end;
      continue;
    }
    tokens.push(line[i]);
    i++;
  }
  return tokens;
}

function CodeBlock({
  code,
  language,
  theme
}: {
  code: string;
  language: string;
  theme: "light" | "dark";
}) {
  const [copied, setCopied] = useState(false);
  const isDark = theme === "dark";
  const label = language
    ? language.charAt(0).toUpperCase() + language.slice(1)
    : "Output";
  const isPlainOutput = !language || /^(text|txt|output|plain)$/i.test(language);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="my-4 rounded-2xl overflow-hidden bg-[#F4F4F5] dark:bg-[#1B1B1B] border border-black/10 dark:border-white/10">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-black/5 dark:border-white/5">
        <span className="text-xs font-medium text-light-on-surface-variant dark:text-[#A3A3A3]">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-[#D4D4D4] hover:text-light-on-surface dark:hover:text-white transition-colors cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div className="p-4 overflow-x-auto">
        <pre className="text-[13px] leading-relaxed font-mono text-[#18181B] dark:text-[#E5E5E5] m-0">
          <code>
            {isPlainOutput
              ? code
              : code.split("\n").map((line, idx, arr) => (
                  <React.Fragment key={idx}>
                    {highlightCodeLine(line, language, isDark)}
                    {idx < arr.length - 1 && "\n"}
                  </React.Fragment>
                ))}
          </code>
        </pre>
      </div>
    </div>
  );
}

function UserQuestionBubble({
  text,
  imagePreview
}: {
  text: string;
  imagePreview?: string;
}) {
  const isLong = text.length > 260 || text.split("\n").length > 6;
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="flex justify-end w-full">
      <div className="relative max-w-[88%] sm:max-w-[78%] rounded-[24px] px-5 py-3.5 bg-[#EFEFEF] dark:bg-[#1E1E1E] border border-black/5 dark:border-white/10 text-light-on-surface dark:text-[#FAFAFA] shadow-xs overflow-hidden">
        {imagePreview && (
          <img
            src={imagePreview}
            alt="Attached query image"
            className="max-h-48 rounded-xl mb-3 object-cover border border-black/10 dark:border-white/10"
          />
        )}
        <div
          className={`relative text-[15px] leading-relaxed whitespace-pre-wrap break-words font-medium ${
            isLong && !expanded ? "max-h-44 overflow-hidden" : ""
          }`}
        >
          {text}
          {isLong && !expanded && (
            <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#EFEFEF] dark:from-[#1E1E1E] to-transparent pointer-events-none" />
          )}
        </div>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded(prev => !prev)}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-light-on-surface-variant dark:text-[#C4C4C4] hover:text-light-on-surface dark:hover:text-white transition-colors cursor-pointer"
          >
            <span>{expanded ? "Show less" : "Show more"}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function SearchResults({
  query,
  results,
  aiAnswer,
  aiLoading,
  searchError,
  turns,
  onRetry,
  onRetryTurn,
  onBookmark,
  savedBookmarks,
  theme,
  onFollowUpSearch,
  onAttachImageSearch,
  onTriggerLens,
}: SearchResultsProps) {
  const effectiveTurns: SearchTurn[] =
    Array.isArray(turns) && turns.length > 0
      ? turns
      : query
      ? [
          {
            id: "active-turn",
            query,
            mode: "ai",
            aiAnswer,
            aiLoading,
            searchError: searchError || null,
            results,
            timestamp: Date.now()
          }
        ]
      : [];

  const isWebQuery =
    /\b(websites?|links?|urls?|sources?|online resources?|find sites?|web pages?|portal)\b/i.test(query) ||
    results.intent === "web_request";

  const [activeTab, setActiveTab] = useState<"answer" | "web">(
    isWebQuery && (results.web?.length || 0) > 0 ? "web" : "answer"
  );
  const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null);
  const [feedbackByTurn, setFeedbackByTurn] = useState<Record<string, "up" | "down" | null>>({});
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [copiedUrlIndex, setCopiedUrlIndex] = useState<number | null>(null);
  const [faviconErrors, setFaviconErrors] = useState<Record<string, boolean>>({});
  const [composerQuery, setComposerQuery] = useState("");
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);

  const [webTabResults, setWebTabResults] = useState<WebResult[]>([]);
  const [webStatus, setWebStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [webError, setWebError] = useState<string | null>(null);
  const [webFetchedFor, setWebFetchedFor] = useState<string>("");

  const webAbortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const composerInputRef = useRef<HTMLTextAreaElement>(null);
  const latestTurnRef = useRef<HTMLDivElement>(null);
  const bottomAnchorRef = useRef<HTMLDivElement>(null);
  const prevTurnCountRef = useRef<number>(0);

  // Scroll smoothly up to each newly asked question so the answer flows right underneath it
  useEffect(() => {
    if (activeTab !== "answer") return;
    if (effectiveTurns.length > prevTurnCountRef.current && latestTurnRef.current) {
      const timer = window.setTimeout(() => {
        latestTurnRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
      prevTurnCountRef.current = effectiveTurns.length;
      return () => window.clearTimeout(timer);
    }
    prevTurnCountRef.current = effectiveTurns.length;
  }, [effectiveTurns.length, activeTab]);

  // Show floating ↓ button when scrolled up from the bottom
  useEffect(() => {
    const onScroll = () => {
      const distFromBottom =
        document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
      setShowScrollDown(distFromBottom > 180);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close attach menu on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(e.target as Node)) {
        setAttachMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  // Stop speech synthesis on unmount
  useEffect(() => {
    return () => {
      if (webAbortRef.current) webAbortRef.current.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const fetchIndependentWebResults = async (targetQuery: string) => {
    const clean = targetQuery.trim();
    if (!clean) return;

    if (webAbortRef.current) webAbortRef.current.abort();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    webAbortRef.current = controller;

    setWebStatus("loading");
    setWebError(null);
    setWebFetchedFor(clean);

    try {
      const res = await fetch(`/api/web-search?q=${encodeURIComponent(clean)}`, {
        signal: controller.signal
      });
      const raw = await res.text();
      let data: any = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }
      if (webAbortRef.current !== controller) return;

      if (!res.ok) {
        setWebTabResults([]);
        setWebStatus("error");
        setWebError(
          data?.error ||
            (res.status === 404
              ? "Web search API endpoint was not found on this deployment. Redeploy with backend API routes enabled."
              : "Unable to load web results. Please retry.")
        );
        return;
      }

      if (!raw || typeof data !== "object" || !Array.isArray(data?.results)) {
        setWebTabResults([]);
        setWebStatus("error");
        setWebError("Web search API returned an unexpected response format. Please verify the deployment.");
        return;
      }

      setWebTabResults(data.results);
      setWebStatus("success");
    } catch (err: any) {
      if (err?.name === "AbortError") {
        if (webAbortRef.current === controller) {
          setWebStatus("error");
          setWebError("Web search timed out. Please retry.");
        }
        return;
      }
      if (webAbortRef.current === controller) {
        const offline = typeof navigator !== "undefined" && navigator.onLine === false;
        setWebStatus("error");
        setWebError(
          offline
            ? "Network unavailable. Check your internet connection and retry."
            : "Unable to load web results right now. Please retry."
        );
      }
    } finally {
      window.clearTimeout(timer);
    }
  };

  useEffect(() => {
    if (webAbortRef.current) {
      webAbortRef.current.abort();
      webAbortRef.current = null;
    }
    setWebTabResults([]);
    setWebStatus("idle");
    setWebError(null);
    setWebFetchedFor("");
    const isWeb =
      /\b(websites?|links?|urls?|sources?|online resources?|find sites?|web pages?|portal)\b/i.test(query) ||
      results.intent === "web_request";
    setActiveTab(isWeb ? "web" : "answer");
  }, [query]);

  useEffect(() => {
    if (Array.isArray(results.web) && results.web.length > 0) {
      setWebTabResults(results.web);
      setWebStatus("success");
      setWebFetchedFor(query.trim());
    }
  }, [results.web, query]);

  useEffect(() => {
    if (activeTab === "web" && query.trim() && webFetchedFor !== query.trim() && webStatus === "idle") {
      fetchIndependentWebResults(query);
    }
  }, [activeTab, query, webFetchedFor, webStatus]);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = "en-US";
      rec.onstart = () => setIsListening(true);
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setComposerQuery(prev => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
    }
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = composerQuery.trim();
    if (!clean) return;
    setComposerQuery("");
    if (composerInputRef.current) {
      composerInputRef.current.style.height = "auto";
    }
    setActiveTab("answer");
    onFollowUpSearch(clean);
  };

  const handleVoiceSearch = () => {
    if (!recognitionRef.current) return;
    if (isListening) recognitionRef.current.stop();
    else recognitionRef.current.start();
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const base64 = ev.target?.result as string;
      if (base64) {
        setAttachMenuOpen(false);
        const prompt = composerQuery.trim() || "Analyze this image";
        setComposerQuery("");
        if (onAttachImageSearch) {
          onAttachImageSearch(prompt, base64);
        } else {
          onFollowUpSearch(prompt);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyAnswer = async (turn: SearchTurn) => {
    if (!turn.aiAnswer) return;
    try {
      await navigator.clipboard.writeText(turn.aiAnswer);
      setCopiedTurnId(turn.id);
      setTimeout(() => setCopiedTurnId(prev => (prev === turn.id ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const handleSpeakAnswer = (turn: SearchTurn) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingTurnId === turn.id) {
      window.speechSynthesis.cancel();
      setSpeakingTurnId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const plainText = turn.aiAnswer
      .replace(/```[\s\S]*?```/g, " code block omitted ")
      .replace(/[#*_`>]/g, "");
    const utter = new SpeechSynthesisUtterance(plainText);
    utter.onend = () => setSpeakingTurnId(null);
    utter.onerror = () => setSpeakingTurnId(null);
    setSpeakingTurnId(turn.id);
    window.speechSynthesis.speak(utter);
  };

  const handleShareAnswer = async (turn: SearchTurn) => {
    const shareText = `${turn.query}\n\n${turn.aiAnswer}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: turn.query, text: shareText });
        return;
      } catch {
        // cancelled or unsupported
      }
    }
    await handleCopyAnswer(turn);
  };

  const handleDownloadAnswer = (turn: SearchTurn) => {
    if (!turn.aiAnswer) return;
    const blob = new Blob([`Query: ${turn.query}\n\nAnswer:\n${turn.aiAnswer}\n\nRetrieved via OMNI`], {
      type: "text/plain;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `omni-${turn.query.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 30)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const isBookmarked = (url: string) =>
    Array.isArray(savedBookmarks) && savedBookmarks.some(b => b.url === url);

  const handleCopyUrl = async (url: string, index: number) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrlIndex(index);
      setTimeout(() => setCopiedUrlIndex(null), 1800);
    } catch {
      // ignore
    }
  };

  const renderInlineMarkdown = (text: string) => {
    const regex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
    const parts = text.split(regex);

    return parts.map((part, i) => {
      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={i}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-light-on-surface dark:text-white underline underline-offset-2 font-medium inline-flex items-center gap-0.5 mx-0.5 hover:opacity-75"
          >
            <span>{linkMatch[1]}</span>
            <ExternalLink className="w-3 h-3 inline-block shrink-0 opacity-70" />
          </a>
        );
      }
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-light-on-surface dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded-md bg-light-surface-container dark:bg-[#222222] text-light-on-surface dark:text-[#F5F5F5] text-[13px] font-mono"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return (
          <em key={i} className="italic">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  const renderTextSegment = (segment: string, keyPrefix: string) => {
    const lines = segment.split("\n");
    return lines.map((line, idx) => {
      const key = `${keyPrefix}-${idx}`;
      const trimmed = line.trim();
      if (!trimmed) return <div key={key} className="h-2" />;
      if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
        return (
          <hr
            key={key}
            className="my-5 border-t border-light-outline-variant dark:border-white/10"
          />
        );
      }
      if (trimmed.startsWith("### ")) {
        return (
          <h3
            key={key}
            className="text-[15px] font-semibold font-display mt-5 mb-2 text-light-on-surface dark:text-white"
          >
            {renderInlineMarkdown(trimmed.slice(4))}
          </h3>
        );
      }
      if (trimmed.startsWith("## ")) {
        return (
          <h2
            key={key}
            className="text-[17px] font-semibold font-display mt-6 mb-2.5 text-light-on-surface dark:text-white"
          >
            {renderInlineMarkdown(trimmed.slice(3))}
          </h2>
        );
      }
      if (trimmed.startsWith("# ")) {
        return (
          <h1
            key={key}
            className="text-xl font-bold font-display mt-6 mb-3 text-light-on-surface dark:text-white"
          >
            {renderInlineMarkdown(trimmed.slice(2))}
          </h1>
        );
      }
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        return (
          <li
            key={key}
            className="ml-5 list-disc text-[15px] leading-relaxed my-1.5 text-light-on-surface/90 dark:text-[#E5E5E5]"
          >
            {renderInlineMarkdown(trimmed.slice(2))}
          </li>
        );
      }
      const numberMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      if (numberMatch) {
        return (
          <li
            key={key}
            className="ml-5 list-decimal text-[15px] leading-relaxed my-1.5 text-light-on-surface/90 dark:text-[#E5E5E5]"
          >
            {renderInlineMarkdown(numberMatch[2])}
          </li>
        );
      }
      return (
        <p
          key={key}
          className="text-[15px] leading-relaxed mb-3 text-light-on-surface/90 dark:text-[#E5E5E5]"
        >
          {renderInlineMarkdown(trimmed)}
        </p>
      );
    });
  };

  const renderMarkdownText = (text: string) => {
    if (!text) return null;
    // Split on fenced code blocks (supports streaming unclosed block too!)
    const regex = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)(```|$)/g;
    const nodes: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let blockIdx = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(
          <React.Fragment key={`txt-${blockIdx}`}>
            {renderTextSegment(text.slice(lastIndex, match.index), `t-${blockIdx}`)}
          </React.Fragment>
        );
      }
      const lang = match[1] || "";
      const code = (match[2] || "").replace(/\n$/, "");
      nodes.push(
        <React.Fragment key={`code-${blockIdx}`}>
          <CodeBlock code={code} language={lang} theme={theme} />
        </React.Fragment>
      );
      lastIndex = regex.lastIndex;
      blockIdx++;
    }

    if (lastIndex < text.length) {
      nodes.push(
        <React.Fragment key={`txt-end`}>
          {renderTextSegment(text.slice(lastIndex), "t-end")}
        </React.Fragment>
      );
    }

    return nodes;
  };

  const webResults = webTabResults.length > 0 ? webTabResults : (Array.isArray(results.web) ? results.web : []);
  const anyLoading = effectiveTurns.some(t => t.aiLoading);

  return (
    <div className="w-full min-h-[calc(100dvh-3.5rem)] flex flex-col" id="search-results-page">
      {/* Hidden File Input for + Attach Image */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageFileChange}
      />

      {/* Minimal Sticky Top Mode Tabs */}
      <div className="sticky top-14 z-20 w-full bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md border-b border-light-outline-variant/60 dark:border-white/10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("answer")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "answer"
                  ? "bg-light-surface-container dark:bg-white/10 text-light-on-surface dark:text-white"
                  : "text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white"
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${activeTab === "answer" ? "omni-accent-text" : ""}`} />
              <span>Direct Answer</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("web")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === "web"
                  ? "bg-light-surface-container dark:bg-white/10 text-light-on-surface dark:text-white"
                  : "text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white"
              }`}
            >
              <Globe className={`w-3.5 h-3.5 ${activeTab === "web" ? "omni-accent-text" : ""}`} />
              <span>Web Results</span>
              {webResults.length > 0 && (
                <span className="font-mono tabular-nums opacity-75">{webResults.length}</span>
              )}
            </button>
          </div>

          <span className="text-xs font-mono hidden sm:inline truncate max-w-[220px] text-light-on-surface-variant dark:text-[#8E8E8E]">
            {query}
          </span>
        </div>
      </div>

      {/* Main Scrollable Area */}
      <div className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-32">
        {/* DIRECT ANSWER CONVERSATIONAL THREAD */}
        {activeTab === "answer" && (
          <div className="space-y-10">
            {effectiveTurns.map((turn, idx) => {
              const isLatest = idx === effectiveTurns.length - 1;
              const turnSources = Array.isArray(turn.results?.sources) ? turn.results.sources : [];
              const feedback = feedbackByTurn[turn.id] || null;

              return (
                <article
                  key={turn.id}
                  ref={isLatest ? latestTurnRef : undefined}
                  className={`scroll-mt-28 space-y-5 ${isLatest ? "min-h-[calc(100dvh-16rem)]" : ""}`}
                >
                  {/* Right-aligned User Question Bubble (scrolls up with answer below) */}
                  <UserQuestionBubble text={turn.query} imagePreview={turn.imagePreview} />

                  {/* AI Answer Flow directly on the canvas */}
                  <div className="w-full text-left">
                    {isLiveDateOrWeatherQuery(turn.query) && (
                      <div className="mb-4">
                        <LiveDateWeatherCard query={turn.query} />
                      </div>
                    )}

                    {turn.aiLoading ? (
                      <div className="py-6 flex items-center justify-start">
                        <OmniSpiralLoader theme={theme} />
                      </div>
                    ) : turn.aiAnswer ? (
                      <div>{renderMarkdownText(turn.aiAnswer)}</div>
                    ) : turn.searchError ? (
                      <div className="py-6 rounded-2xl border border-light-outline-variant dark:border-white/10 bg-white dark:bg-[#141414] px-5 space-y-3 text-center">
                        <div className="flex items-center justify-center gap-2 text-light-error dark:text-dark-error">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span className="text-sm font-medium">{turn.searchError}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (onRetryTurn) onRetryTurn(turn.id, turn.query, turn.mode);
                            else onRetry?.();
                          }}
                          className="px-5 py-2 rounded-full omni-accent-bg text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Retry Search
                        </button>
                      </div>
                    ) : (
                      <div className="py-4 text-sm text-light-on-surface-variant dark:text-[#A3A3A3]">
                        No answer generated for this query.
                      </div>
                    )}

                    {/* Answer Action Bar (matches ChatGPT-style clean icon strip) */}
                    {turn.aiAnswer && !turn.aiLoading && (
                      <div className="flex flex-wrap items-center gap-1 mt-3 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCopyAnswer(turn)}
                          title={copiedTurnId === turn.id ? "Copied" : "Copy answer"}
                          aria-label="Copy answer"
                          className="p-2 rounded-full text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          {copiedTurnId === turn.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setFeedbackByTurn(prev => ({
                              ...prev,
                              [turn.id]: prev[turn.id] === "up" ? null : "up"
                            }))
                          }
                          title="Helpful"
                          aria-label="Helpful"
                          className={`p-2 rounded-full transition-colors cursor-pointer ${
                            feedback === "up"
                              ? "text-light-on-surface dark:text-white bg-light-surface-container dark:bg-white/10"
                              : "text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container dark:hover:bg-white/10"
                          }`}
                        >
                          <ThumbsUp className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setFeedbackByTurn(prev => ({
                              ...prev,
                              [turn.id]: prev[turn.id] === "down" ? null : "down"
                            }))
                          }
                          title="Not helpful"
                          aria-label="Not helpful"
                          className={`p-2 rounded-full transition-colors cursor-pointer ${
                            feedback === "down"
                              ? "text-light-on-surface dark:text-white bg-light-surface-container dark:bg-white/10"
                              : "text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container dark:hover:bg-white/10"
                          }`}
                        >
                          <ThumbsDown className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSpeakAnswer(turn)}
                          title={speakingTurnId === turn.id ? "Stop reading" : "Read aloud"}
                          aria-label={speakingTurnId === turn.id ? "Stop reading" : "Read aloud"}
                          className={`p-2 rounded-full transition-colors cursor-pointer ${
                            speakingTurnId === turn.id
                              ? "text-light-on-surface dark:text-white bg-light-surface-container dark:bg-white/10"
                              : "text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container dark:hover:bg-white/10"
                          }`}
                        >
                          {speakingTurnId === turn.id ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareAnswer(turn)}
                          title="Share answer"
                          aria-label="Share answer"
                          className="p-2 rounded-full text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onBookmark({
                              title: turn.query,
                              url: `omni://answer/${encodeURIComponent(turn.query)}`,
                              type: "ai",
                              snippet: turn.aiAnswer.slice(0, 180)
                            })
                          }
                          title="Save answer"
                          aria-label="Save answer"
                          className="p-2 rounded-full text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Bookmark className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadAnswer(turn)}
                          title="Download answer"
                          aria-label="Download answer"
                          className="p-2 rounded-full text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Verified Sources */}
                    {turnSources.length > 0 && !turn.aiLoading && (
                      <div className="mt-5 pt-4 border-t border-light-outline-variant dark:border-white/10">
                        <h4 className="text-[11px] font-semibold uppercase tracking-wider mb-3 text-light-on-surface-variant dark:text-[#8E8E8E]">
                          Sources
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {turnSources.map((src, i) => (
                            <a
                              key={src.id || i}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-3 rounded-xl border border-light-outline-variant dark:border-white/10 bg-light-surface-container-low dark:bg-[#141414] hover:border-[var(--omni-accent)]/50 flex items-start gap-2.5 transition-colors"
                            >
                              <div className="mt-0.5 shrink-0">
                                {faviconErrors[src.url] || !src.favicon ? (
                                  <Globe className="w-4 h-4 text-light-on-surface-variant dark:text-[#A3A3A3]" />
                                ) : (
                                  <img
                                    src={src.favicon}
                                    alt=""
                                    referrerPolicy="no-referrer"
                                    className="w-4 h-4 rounded-sm"
                                    onError={() =>
                                      setFaviconErrors(prev => ({ ...prev, [src.url]: true }))
                                    }
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-medium text-light-on-surface dark:text-white truncate">
                                  {src.title}
                                </div>
                                <div className="text-[11px] text-light-on-surface-variant dark:text-[#8E8E8E] truncate">
                                  {src.siteName}
                                </div>
                              </div>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
            <div ref={bottomAnchorRef} />
          </div>
        )}

        {/* WEB RESULTS TAB */}
        {activeTab === "web" && (
          <div className="space-y-4 text-left">
            {webStatus === "loading" ? (
              <div className="py-16 rounded-2xl border border-light-outline-variant dark:border-white/10 bg-white dark:bg-[#141414] flex items-center justify-center">
                <OmniSpiralLoader theme={theme} />
              </div>
            ) : webStatus === "error" ? (
              <div className="py-12 text-center rounded-2xl border border-light-outline-variant dark:border-white/10 bg-white dark:bg-[#141414] p-8 space-y-3">
                <div className="flex items-center justify-center gap-2 text-light-error dark:text-dark-error">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="text-sm font-medium">{webError || "Unable to load web results. Please retry."}</span>
                </div>
                <button
                  type="button"
                  onClick={() => fetchIndependentWebResults(query)}
                  className="px-5 py-2 rounded-full omni-accent-bg text-xs font-semibold cursor-pointer transition-colors"
                >
                  Retry Search
                </button>
              </div>
            ) : webResults.length > 0 ? (
              webResults.map((item, idx) => (
                <article
                  key={item.id || idx}
                  className="p-5 rounded-2xl border bg-white dark:bg-[#141414] border-light-outline-variant dark:border-white/10 hover:border-[var(--omni-accent)]/50 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-2 text-xs text-light-on-surface-variant dark:text-[#8E8E8E]">
                    {faviconErrors[item.url] || !item.favicon ? (
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <img
                        src={item.favicon}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        onError={() =>
                          setFaviconErrors(prev => ({ ...prev, [item.url]: true }))
                        }
                      />
                    )}
                    <span className="font-mono">{item.siteName}</span>
                    {item.publishDate && (
                      <>
                        <span aria-hidden="true">&middot;</span>
                        <span className="font-mono tabular-nums">{item.publishDate}</span>
                      </>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-light-on-surface dark:text-white hover:underline mb-1.5 leading-snug">
                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                      {item.title}
                    </a>
                  </h3>

                  <p className="text-sm leading-relaxed text-light-on-surface-variant dark:text-[#B5B5B5] mb-3">
                    {item.snippet}
                  </p>

                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item.url, idx)}
                      className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white cursor-pointer"
                    >
                      {copiedUrlIndex === idx ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedUrlIndex === idx ? "Copied" : "Copy link"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onBookmark({
                          title: item.title,
                          url: item.url,
                          type: "web",
                          snippet: item.snippet
                        })
                      }
                      className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-[#A3A3A3] hover:text-light-on-surface dark:hover:text-white cursor-pointer"
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isBookmarked(item.url) ? "fill-current" : ""}`} />
                      <span>{isBookmarked(item.url) ? "Saved" : "Save"}</span>
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="py-16 text-center rounded-2xl border border-dashed border-light-outline-variant dark:border-white/10 bg-white dark:bg-[#141414] p-8 space-y-2">
                <Globe className="w-7 h-7 text-light-on-surface-variant dark:text-[#8E8E8E] mx-auto mb-2" />
                <h4 className="text-sm font-semibold text-light-on-surface dark:text-white">
                  No Web Results Found
                </h4>
                <p className="text-xs max-w-sm mx-auto text-light-on-surface-variant dark:text-[#8E8E8E]">
                  No verified websites were returned for &ldquo;{query}&rdquo;.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Scroll-to-Bottom Button (centered above the bottom pill composer) */}
      {activeTab === "answer" && showScrollDown && (
        <div className="fixed bottom-[5.4rem] inset-x-0 z-30 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })}
            aria-label="Scroll to latest message"
            className="pointer-events-auto w-9 h-9 rounded-full bg-white dark:bg-[#2A2A2A] border border-black/15 dark:border-white/15 text-light-on-surface dark:text-white shadow-lg flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ChatGPT-style Floating Pill Bottom Composer */}
      <div
        className="fixed bottom-0 inset-x-0 z-30 px-3 sm:px-6 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-light-surface via-light-surface/95 to-transparent dark:from-dark-surface dark:via-dark-surface/95 dark:to-transparent pointer-events-none"
        id="results-bottom-search-dock"
      >
        <div className="max-w-3xl mx-auto relative pointer-events-auto">
          {/* Quick Attach Menu (+ button) */}
          {attachMenuOpen && (
            <div
              ref={attachMenuRef}
              className="absolute left-0 bottom-full mb-2 w-48 rounded-2xl bg-white dark:bg-[#222222] border border-light-outline-variant dark:border-white/15 p-1.5 shadow-xl z-40"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-light-on-surface dark:text-white hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Upload image</span>
              </button>
              {onTriggerLens && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachMenuOpen(false);
                    onTriggerLens();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-light-on-surface dark:text-white hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>Visual camera</span>
                </button>
              )}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-1.5 sm:gap-2 px-2.5 py-2 rounded-[28px] bg-white/95 dark:bg-[#262626]/95 backdrop-blur-md border border-black/15 dark:border-white/15 focus-within:border-[var(--omni-accent)] shadow-[0_6px_28px_rgba(0,0,0,0.12)] dark:shadow-[0_6px_28px_rgba(0,0,0,0.45)] transition-colors"
          >
            <button
              type="button"
              onClick={() => setAttachMenuOpen(prev => !prev)}
              aria-label="Attach image or camera"
              title="Attach image"
              className="w-9 h-9 rounded-full shrink-0 inline-flex items-center justify-center text-light-on-surface dark:text-white hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer mb-0.5"
            >
              {attachMenuOpen ? <X className="w-4 h-4" /> : <Plus className="w-5 h-5" />}
            </button>

            <textarea
              ref={composerInputRef}
              rows={1}
              value={composerQuery}
              onChange={(e) => {
                setComposerQuery(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              enterKeyHint="send"
              placeholder="Reply to OMNI..."
              aria-label="Ask a follow-up question"
              className="flex-1 min-w-0 bg-transparent border-none text-[15px] outline-none py-2 px-1 resize-none max-h-[120px] overflow-y-auto text-light-on-surface dark:text-white placeholder:text-light-on-surface-variant dark:placeholder:text-[#9E9E9E]"
              id="input-results-editable-search"
              autoComplete="off"
            />

            <button
              type="button"
              onClick={handleVoiceSearch}
              className={`w-9 h-9 rounded-full shrink-0 inline-flex items-center justify-center transition-colors cursor-pointer mb-0.5 ${
                isListening
                  ? "omni-accent-bg"
                  : "text-light-on-surface dark:text-white hover:bg-light-surface-container dark:hover:bg-white/10"
              }`}
              title="Voice Search"
              aria-label="Voice search"
              id="btn-results-voice-mic"
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="submit"
              disabled={!composerQuery.trim() || anyLoading}
              aria-label="Send question"
              title="Send"
              className="w-9 h-9 rounded-full shrink-0 inline-flex items-center justify-center omni-accent-bg disabled:opacity-35 disabled:cursor-not-allowed active:scale-95 transition-all cursor-pointer mb-0.5"
              id="btn-results-research"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
