import React, { useState, useEffect, useRef } from "react";
import {
  Search, Globe, Sparkles, Bookmark, Share2, Download,
  ExternalLink, Check, Mic, Camera, ArrowRight,
  Copy, ArrowUpRight, ChevronRight, AlertCircle
} from "lucide-react";
import { WebResult, ImageResult, VideoResult, SearchSettings, BookmarkItem } from "../types";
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
  onRetry?: () => void;
  onBookmark: (item: any) => void;
  savedBookmarks: BookmarkItem[];
  settings: SearchSettings;
  theme: "light" | "dark";
  onFollowUpSearch: (query: string) => void;
  onTriggerLens?: () => void;
}

export default function SearchResults({
  query,
  results,
  aiAnswer,
  aiLoading,
  searchError,
  onRetry,
  onBookmark,
  savedBookmarks,
  theme,
  onFollowUpSearch,
  onTriggerLens,
}: SearchResultsProps) {
  const isWebQuery =
    /\b(websites?|links?|urls?|sources?|online resources?|find sites?|web pages?|portal)\b/i.test(query) ||
    results.intent === "web_request";

  const [activeTab, setActiveTab] = useState<"answer" | "web">(
    isWebQuery && (results.web?.length || 0) > 0 ? "web" : "answer"
  );
  const [copiedUrlIndex, setCopiedUrlIndex] = useState<number | null>(null);
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const [faviconErrors, setFaviconErrors] = useState<Record<string, boolean>>({});

  const [editableQuery, setEditableQuery] = useState(query);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [webTabResults, setWebTabResults] = useState<WebResult[]>([]);
  const [webStatus, setWebStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [webError, setWebError] = useState<string | null>(null);
  const [webFetchedFor, setWebFetchedFor] = useState<string>("");
  const webAbortRef = useRef<AbortController | null>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const fetchIndependentWebResults = async (targetQuery: string) => {
    const clean = targetQuery.trim();
    if (!clean) return;

    if (webAbortRef.current) {
      webAbortRef.current.abort();
    }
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

      const items: WebResult[] = data.results;
      setWebTabResults(items);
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
    return () => {
      if (webAbortRef.current) webAbortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    if (webAbortRef.current) {
      webAbortRef.current.abort();
      webAbortRef.current = null;
    }
    setEditableQuery(query);
    setWebTabResults([]);
    setWebStatus("idle");
    setWebError(null);
    setWebFetchedFor("");
    const isWeb =
      /\b(websites?|links?|urls?|sources?|online resources?|find sites?|web pages?|portal)\b/i.test(query) ||
      results.intent === "web_request";
    if (isWeb) {
      setActiveTab("web");
    } else {
      setActiveTab("answer");
    }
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
        if (transcript) setEditableQuery(transcript);
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const clean = editableQuery.trim();
    if (!clean) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(clean)}`, {
        signal: controller.signal
      })
        .then(async res => {
          if (!res.ok) return [];
          const text = await res.text();
          if (!text) return [];
          try {
            const data = JSON.parse(text);
            return Array.isArray(data) ? data : [];
          } catch {
            return [];
          }
        })
        .then(data => {
          if (!controller.signal.aborted) {
            setSuggestions(data);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSuggestions([]);
          }
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [editableQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editableQuery.trim()) return;
    setShowSuggestions(false);
    onFollowUpSearch(editableQuery.trim());
  };

  const handleVoiceSearch = () => {
    if (!recognitionRef.current) return;
    if (isListening) recognitionRef.current.stop();
    else recognitionRef.current.start();
  };

  const isBookmarked = (url: string) =>
    Array.isArray(savedBookmarks) && savedBookmarks.some(b => b.url === url);

  const handleCopyUrl = async (url: string, index: number) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrlIndex(index);
      setTimeout(() => setCopiedUrlIndex(null), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopyAnswer = async () => {
    if (!aiAnswer) return;
    try {
      await navigator.clipboard.writeText(aiAnswer);
      setCopiedAnswer(true);
      setTimeout(() => setCopiedAnswer(false), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownloadAnswer = () => {
    if (!aiAnswer) return;
    const blob = new Blob([`Query: ${query}\n\nAnswer:\n${aiAnswer}\n\nRetrieved via OMNI Search`], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `omni-${query.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 30)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
            className="text-light-on-surface dark:text-dark-on-surface underline underline-offset-2 font-medium inline-flex items-center gap-0.5 mx-0.5 hover:opacity-75"
          >
            <span>{linkMatch[1]}</span>
            <ExternalLink className="w-3 h-3 inline-block shrink-0 opacity-70" />
          </a>
        );
      }

      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-light-on-surface dark:text-dark-on-surface">
            {part.slice(2, -2)}
          </strong>
        );
      }

      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-mono"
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

  const renderMarkdownText = (text: string) => {
    if (!text) return null;
    const lines = text.split("\n");

    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={idx} className="h-2" />;

      if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
        return (
          <hr
            key={idx}
            className="my-4 border-t border-light-outline-variant dark:border-dark-outline-variant"
          />
        );
      }

      if (trimmed.startsWith("### ")) {
        return (
          <h3
            key={idx}
            className="text-sm font-semibold font-display mt-4 mb-1.5 text-light-on-surface dark:text-dark-on-surface"
          >
            {renderInlineMarkdown(trimmed.slice(4))}
          </h3>
        );
      }
      if (trimmed.startsWith("## ")) {
        return (
          <h2
            key={idx}
            className="text-base font-semibold font-display mt-5 mb-2 text-light-on-surface dark:text-dark-on-surface"
          >
            {renderInlineMarkdown(trimmed.slice(3))}
          </h2>
        );
      }
      if (trimmed.startsWith("# ")) {
        return (
          <h1
            key={idx}
            className="text-lg font-bold font-display mt-6 mb-2.5 text-light-on-surface dark:text-dark-on-surface"
          >
            {renderInlineMarkdown(trimmed.slice(2))}
          </h1>
        );
      }

      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        return (
          <li
            key={idx}
            className="ml-4 list-disc text-sm leading-relaxed my-1 text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {renderInlineMarkdown(trimmed.slice(2))}
          </li>
        );
      }

      const numberMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      if (numberMatch) {
        return (
          <li
            key={idx}
            className="ml-5 list-decimal text-sm leading-relaxed my-1 text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            {renderInlineMarkdown(numberMatch[2])}
          </li>
        );
      }

      return (
        <p
          key={idx}
          className="text-sm leading-relaxed mb-2.5 text-light-on-surface-variant dark:text-dark-on-surface-variant"
        >
          {renderInlineMarkdown(trimmed)}
        </p>
      );
    });
  };

  const webResults = webTabResults.length > 0 ? webTabResults : (Array.isArray(results.web) ? results.web : []);
  const sources = Array.isArray(results.sources) ? results.sources : [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6" id="search-results-page">
      {/* Top Search Bar */}
      <div className="mb-6 relative">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-[var(--omni-accent)] shadow-[0_2px_10px_rgba(26,25,21,0.03)] dark:shadow-none transition-colors"
        >
          <Search
            className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
            aria-hidden="true"
          />

          <input
            type="text"
            value={editableQuery}
            onChange={(e) => {
              setEditableQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Search or ask anything..."
            aria-label="Search or ask anything"
            className="flex-1 min-w-0 bg-transparent border-none text-sm font-medium outline-none py-1.5 text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant"
            id="input-results-editable-search"
          />

          <button
            type="button"
            onClick={handleVoiceSearch}
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              isListening
                ? "omni-accent-bg"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            }`}
            title="Voice Search"
            aria-label="Voice search"
            id="btn-results-voice-mic"
          >
            <Mic className="w-4 h-4" />
          </button>

          {onTriggerLens && (
            <button
              type="button"
              onClick={onTriggerLens}
              className="p-2 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
              title="Visual Search"
              aria-label="Visual search"
              id="btn-results-lens-camera"
            >
              <Camera className="w-4 h-4" />
            </button>
          )}

          <button
            type="submit"
            disabled={aiLoading}
            className="px-4 py-2 min-h-9 rounded-xl omni-accent-bg disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            id="btn-results-research"
          >
            <span>Search</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {showSuggestions && suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            className="absolute left-0 right-0 mt-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container shadow-lg z-40 p-1.5 overflow-hidden"
          >
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setEditableQuery(s);
                  setShowSuggestions(false);
                  onFollowUpSearch(s);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left rounded-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
              >
                <Search className="w-3 h-3 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
                <span className="truncate">{s}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-3 mb-6 gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("answer")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "answer"
                ? "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${activeTab === "answer" ? "omni-accent-text" : ""}`} />
            <span>Direct Answer</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("web")}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === "web"
                ? "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
            }`}
          >
            <Globe className={`w-3.5 h-3.5 ${activeTab === "web" ? "omni-accent-text" : ""}`} />
            <span>Web Results</span>
            {webResults.length > 0 && (
              <span className="font-mono tabular-nums opacity-75">
                {webResults.length}
              </span>
            )}
          </button>
        </div>

        <span className="text-xs font-mono hidden sm:inline truncate max-w-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {query}
        </span>
      </div>

      {/* Direct Answer Tab */}
      {activeTab === "answer" && (
        <div className="space-y-6">
          <div className="p-6 sm:p-7 rounded-2xl border bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Direct Response
              </h2>

              {!aiLoading && aiAnswer && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyAnswer}
                    className="px-2.5 py-1 rounded-full text-xs font-medium flex items-center gap-1 bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface transition-colors cursor-pointer"
                    title="Copy Answer"
                  >
                    {copiedAnswer ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-success" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadAnswer}
                    className="p-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface transition-colors cursor-pointer"
                    title="Export as Text"
                    aria-label="Export answer as text"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {isLiveDateOrWeatherQuery(query) && (
              <LiveDateWeatherCard query={query} />
            )}

            {aiLoading ? (
              <div className="py-8 flex items-center justify-center">
                <OmniSpiralLoader theme={theme} />
              </div>
            ) : aiAnswer ? (
              <div className="text-left">{renderMarkdownText(aiAnswer)}</div>
            ) : searchError ? (
              <div className="py-8 text-center space-y-3">
                <div className="flex items-center justify-center gap-2 text-light-error dark:text-dark-error">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="text-sm font-medium">{searchError}</span>
                </div>
                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="px-5 py-2 rounded-xl omni-accent-bg text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Retry Search
                  </button>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No answer generated for this query.
              </div>
            )}

            {sources.length > 0 && !aiLoading && (
              <div className="mt-6 pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant text-left">
                <h4 className="text-xs font-semibold uppercase tracking-wider mb-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Verified Sources
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sources.map((src, i) => (
                    <a
                      key={src.id || i}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-lg bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container flex items-start gap-2.5 transition-colors group"
                    >
                      <div className="mt-0.5 shrink-0">
                        {faviconErrors[src.url] || !src.favicon ? (
                          <Globe className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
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
                        <div className="text-xs font-semibold truncate text-light-on-surface dark:text-dark-on-surface">
                          {src.title}
                        </div>
                        <div className="text-[11px] font-mono truncate text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {src.siteName}
                        </div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {webResults.length > 0 && !isWebQuery && (
            <div className="flex items-center justify-between p-4 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>Looking for external websites and sources?</span>
              <button
                type="button"
                onClick={() => setActiveTab("web")}
                className="font-semibold text-light-on-surface dark:text-dark-on-surface hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>View Web Results ({webResults.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Web Results Tab */}
      {activeTab === "web" && (
        <div className="space-y-4 text-left">
          {webStatus === "loading" ? (
            <div className="py-16 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container flex items-center justify-center">
              <OmniSpiralLoader theme={theme} />
            </div>
          ) : webStatus === "error" ? (
            <div className="py-12 text-center rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container p-8 space-y-3">
              <div className="flex items-center justify-center gap-2 text-light-error dark:text-dark-error">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="text-sm font-medium">{webError || "Unable to load web results. Please retry."}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchIndependentWebResults(query)}
                className="px-5 py-2 rounded-xl omni-accent-bg text-xs font-semibold cursor-pointer transition-colors"
              >
                Retry Search
              </button>
            </div>
          ) : webResults.length > 0 ? (
            webResults.map((item, idx) => (
              <article
                key={item.id || idx}
                className="p-5 sm:p-6 rounded-2xl border bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-[var(--omni-accent)]/50 transition-colors"
              >
                <div className="flex items-center gap-2 mb-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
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

                <h3 className="text-base font-semibold text-light-on-surface dark:text-dark-on-surface hover:underline mb-1.5 leading-snug">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1"
                  >
                    <span>{item.title}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                  </a>
                </h3>

                <p className="text-sm leading-relaxed mb-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {item.snippet}
                </p>

                <div className="flex items-center gap-4 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onBookmark({
                        title: item.title,
                        url: item.url,
                        type: "web",
                        snippet: item.snippet,
                      })
                    }
                    className={`flex items-center gap-1.5 font-medium transition-colors cursor-pointer ${
                      isBookmarked(item.url)
                        ? "text-light-on-surface dark:text-dark-on-surface font-semibold"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{isBookmarked(item.url) ? "Saved" : "Save Result"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item.url, idx)}
                    className="flex items-center gap-1.5 font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
                  >
                    {copiedUrlIndex === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-success" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="py-16 text-center rounded-2xl border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container p-8 space-y-2">
              <Globe className="w-7 h-7 text-light-on-surface-variant dark:text-dark-on-surface-variant mx-auto mb-2" />
              <h4 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                No Web Results Found
              </h4>
              <p className="text-xs max-w-sm mx-auto text-light-on-surface-variant dark:text-dark-on-surface-variant">
                No verified websites were returned for &ldquo;{query}&rdquo;. Try checking your spelling or using broader search terms.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
