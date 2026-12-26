import React, { useState, useEffect, useRef } from "react";
import {
  Search, Mic, Camera, Sparkles, ArrowRight, CornerDownLeft,
  Upload, Globe
} from "lucide-react";
import { SearchSettings, AppView } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface SearchHomeProps {
  onSearch: (query: string, mode: 'web' | 'ai', imageBase64?: string) => void;
  settings: SearchSettings;
  theme: 'light' | 'dark';
  onTriggerLens: () => void;
  onNavigate?: (view: AppView, payload?: any) => void;
}

export default function SearchHome({
  onSearch,
  settings,
  theme = 'dark',
  onTriggerLens,
  onNavigate
}: SearchHomeProps) {
  const [query, setQuery] = useState("");
  const [isAiMode, setIsAiMode] = useState(true);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [currentTime, setCurrentTime] = useState<Date>(() => new Date());
  const [activeTz, setActiveTz] = useState<string>("Asia/Kolkata");

  const suggestionsRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Sync live clock with system time API (defaults to Asia/Kolkata)
  useEffect(() => {
    let active = true;
    const syncClock = async () => {
      try {
        const start = Date.now();
        const res = await fetch("/api/time");
        if (!res.ok) return;
        const text = await res.text();
        if (!text) return;
        const data = JSON.parse(text);
        if (active && typeof data.timestamp === "number") {
          const roundTrip = (Date.now() - start) / 2;
          setClockOffsetMs(data.timestamp + roundTrip - Date.now());
        }
      } catch {
        // Fall back silently to device clock
      }
    };
    syncClock();
    const resync = setInterval(syncClock, 240000);
    return () => {
      active = false;
      clearInterval(resync);
    };
  }, []);

  useEffect(() => {
    const tick = () => setCurrentTime(new Date(Date.now() + clockOffsetMs));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [clockOffsetMs]);

  const tzParam = activeTz === "local" ? undefined : activeTz;
  let formattedDate = "";
  let formattedTime = "";
  let tzLabel = "IST";
  try {
    const dayName = new Intl.DateTimeFormat("en-US", { timeZone: tzParam, weekday: "long" }).format(currentTime);
    const dd = new Intl.DateTimeFormat("en-GB", { timeZone: tzParam, day: "2-digit" }).format(currentTime);
    const mm = new Intl.DateTimeFormat("en-GB", { timeZone: tzParam, month: "2-digit" }).format(currentTime);
    const yyyy = new Intl.DateTimeFormat("en-GB", { timeZone: tzParam, year: "numeric" }).format(currentTime);
    formattedDate = `${dayName}, ${dd}/${mm}/${yyyy}`;
    formattedTime = new Intl.DateTimeFormat("en-US", {
      timeZone: tzParam,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    }).format(currentTime);
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: tzParam, timeZoneName: "short" }).formatToParts(currentTime);
    tzLabel = parts.find((p) => p.type === "timeZoneName")?.value || (activeTz === "local" ? "Local" : "IST");
  } catch {
    formattedDate = currentTime.toLocaleDateString();
    formattedTime = currentTime.toLocaleTimeString();
    tzLabel = "Local";
  }

  // Setup Web Speech Recognition API
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = settings.language === "en" ? "en-US" : "en-US";

      rec.onstart = () => setIsListening(true);
      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setQuery((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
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
  }, [settings.language]);

  // Real-time suggestions query debounce
  useEffect(() => {
    const clean = query.trim();
    if (!clean) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const delayDebounce = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(clean)}`, {
        signal: controller.signal
      })
        .then(async (res) => {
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
        .then((data) => {
          if (!controller.signal.aborted) {
            setSuggestions(data);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSuggestions([]);
          }
        });
    }, 180);

    return () => {
      clearTimeout(delayDebounce);
      controller.abort();
    };
  }, [query]);

  const handleVoiceSearch = () => {
    if (!recognitionRef.current) {
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  const processImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        onSearch("Visual Analysis & Identification", "ai", base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setShowSuggestions(false);
    onSearch(query, isAiMode ? "ai" : "web");
  };

  const handleSuggestionClick = (s: string) => {
    setQuery(s);
    setShowSuggestions(false);
    onSearch(s, isAiMode ? "ai" : "web");
  };

  return (
    <div
      className="relative min-h-[calc(100vh-5rem)] w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col justify-between gap-12"
      id="omni-home-view"
      onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith("image/")) {
          processImageFile(file);
        }
      }}
    >
      {/* Hidden File Input for Image Uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageFileUpload}
      />

      {/* Drag & Drop Overlay */}
      {isDraggingFile && (
        <div className="fixed inset-0 z-50 bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-sm flex flex-col items-center justify-center border-2 border-dashed border-light-primary dark:border-dark-primary m-6 rounded-xl">
          <Upload className="w-12 h-12 text-light-on-surface dark:text-dark-on-surface mb-4" />
          <h3 className="text-xl font-display font-semibold text-light-on-surface dark:text-dark-on-surface">
            Drop an image to analyze
          </h3>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            OMNI will extract text and identify details automatically
          </p>
        </div>
      )}

      {/* Main Focal Search Stage */}
      <div className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10">
        <section
          aria-labelledby="hero-omni-title"
          className="w-full max-w-3xl mx-auto flex flex-col items-center text-center gap-7"
        >
          {/* Brand Emblem, Wordmark & Live Date/Clock */}
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => searchInputRef.current?.focus()}
              title="OMNI"
              className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
            >
              <OmniSpiralLogo size={46} animated={true} theme={theme} />
            </button>

            <div className="flex flex-col items-center gap-2">
              <h1
                id="hero-omni-title"
                className="font-display font-bold text-4xl sm:text-[56px] sm:leading-[64px] tracking-tight text-light-on-surface dark:text-dark-on-surface text-balance"
              >
                OMNI
              </h1>
              <button
                type="button"
                onClick={() => setActiveTz((prev) => (prev === "Asia/Kolkata" ? "local" : "Asia/Kolkata"))}
                title="Click to switch between IST and local device time"
                id="home-live-clock"
                className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer tabular-nums"
              >
                <span className="font-medium">{formattedDate}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-medium text-light-on-surface dark:text-dark-on-surface">
                  {formattedTime}
                </span>
                <span className="text-[11px] font-medium opacity-80">{tzLabel}</span>
              </button>
            </div>
          </div>

          {/* Primary Multimodal Search Bar */}
          <div className="w-full flex flex-col items-center gap-4 relative z-20">
            <form
              onSubmit={handleSubmit}
              role="search"
              id="omni-search-bar"
              className={`flex items-center gap-2 w-full px-4 py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border transition-colors duration-150 ${
                isAiMode
                  ? "border-light-primary dark:border-dark-primary"
                  : "border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary"
              }`}
            >
              <Search
                className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant ml-1 shrink-0"
                aria-hidden="true"
              />

              <textarea
                ref={searchInputRef}
                rows={1}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (query.trim()) {
                      setShowSuggestions(false);
                      onSearch(query, isAiMode ? "ai" : "web");
                    }
                  }
                }}
                onFocus={() => setShowSuggestions(true)}
                aria-label="Search or ask anything"
                placeholder={isAiMode ? "Ask OMNI anything..." : "Search or ask anything..."}
                className="flex-1 min-w-0 bg-transparent border-none focus:ring-0 focus:outline-none font-body text-base text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant py-1.5 resize-none leading-relaxed max-h-28 overflow-y-auto"
                id="search-input"
                autoComplete="off"
              />

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  aria-label="Voice search"
                  title={isListening ? "Listening... click to stop" : "Voice search"}
                  id="btn-search-mic"
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer ${
                    isListening
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  }`}
                >
                  <Mic className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload image"
                  title="Upload image"
                  id="btn-search-upload"
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onTriggerLens}
                  aria-label="Visual search"
                  title="Visual search"
                  id="btn-search-lens"
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsAiMode(!isAiMode)}
                  aria-label={isAiMode ? "AI mode active" : "Switch to AI mode"}
                  aria-pressed={isAiMode}
                  title={isAiMode ? "AI Mode Active" : "Switch to AI Mode"}
                  id="btn-search-ai-toggle"
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer ${
                    isAiMode
                      ? "bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-primary dark:border-dark-primary"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                </button>

                <button
                  type="submit"
                  disabled={!query.trim()}
                  aria-label="Submit search"
                  title="Search"
                  id="btn-execute-search"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Autocomplete Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div
                ref={suggestionsRef}
                className="w-full mt-1 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-1.5 text-left shadow-lg z-30"
                id="omni-suggestions-dropdown"
              >
                {suggestions.map((s, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleSuggestionClick(s)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-md text-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer text-left"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Search className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
                      <span className="truncate">{s}</span>
                    </span>
                    <CornerDownLeft className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            )}

            {/* Minimal Direct Answer / Web Results Toggle */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              role="group"
              aria-label="Search mode"
            >
              <button
                type="button"
                onClick={() => setIsAiMode(true)}
                aria-pressed={isAiMode}
                id="btn-mode-direct-answer"
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isAiMode
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Direct Answer</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAiMode(false)}
                aria-pressed={!isAiMode}
                id="btn-mode-web-results"
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  !isAiMode
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Web Results</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Minimal Footer */}
      <footer className="w-full pt-6 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
          OMNI Intelligent Search &amp; Discovery
        </p>
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate?.("about")}
            className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.("about")}
            className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
          >
            Terms
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.("world-updates")}
            className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
          >
            World Updates
          </button>
        </div>
      </footer>
    </div>
  );
}
