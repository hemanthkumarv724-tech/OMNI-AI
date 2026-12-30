import React, { useState, useEffect, useRef } from "react";
import { Search, Mic, Camera, ArrowRight, Upload } from "lucide-react";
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
}: SearchHomeProps) {
  const [query, setQuery] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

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
  }, [settings.language]);

  const handleVoiceSearch = () => {
    if (!recognitionRef.current) return;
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
    const clean = query.trim();
    if (!clean) return;
    onSearch(clean, "ai");
  };

  return (
    <div
      className="relative min-h-[calc(100dvh-4rem)] w-full max-w-3xl mx-auto px-4 sm:px-6 pb-16 flex flex-col items-center justify-center gap-7 overflow-x-clip"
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

      {/* OMNI Logo */}
      <div className="flex flex-col items-center text-center gap-3.5">
        <button
          type="button"
          onClick={() => searchInputRef.current?.focus()}
          title="OMNI"
          aria-label="OMNI"
          className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
        >
          <OmniSpiralLogo size={46} animated={true} theme={theme} />
        </button>

        <h1
          id="hero-omni-title"
          className="font-display font-medium text-4xl sm:text-[52px] sm:leading-[58px] tracking-tight text-light-on-surface dark:text-dark-on-surface"
        >
          OMNI
        </h1>
      </div>

      {/* Main Search Bar */}
      <form
        onSubmit={handleSubmit}
        role="search"
        id="omni-search-bar"
        className="w-full flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-[var(--omni-accent)] shadow-[0_2px_12px_rgba(26,25,21,0.04)] dark:shadow-none transition-colors duration-150"
      >
        <Search
          className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant ml-0.5 shrink-0"
          aria-hidden="true"
        />

        <textarea
          ref={searchInputRef}
          rows={1}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              const clean = query.trim();
              if (clean) {
                onSearch(clean, "ai");
              }
            }
          }}
          enterKeyHint="search"
          aria-label="Search or ask anything"
          placeholder="Ask OMNI anything... ✨"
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
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer ${
              isListening
                ? "omni-accent-bg"
                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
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
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTriggerLens}
            aria-label="Visual search"
            title="Visual search"
            id="btn-search-lens"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={!query.trim()}
            aria-label="Submit search"
            title="Search"
            id="btn-execute-search"
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 h-10 rounded-xl omni-accent-bg active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer text-xs font-semibold shrink-0"
          >
            <span className="hidden sm:inline">Search</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
