import React, { useState, useEffect } from "react";
import { 
  Globe, ArrowLeftRight, Volume2, Copy, Check, Download, Trash2, 
  Sparkles, RefreshCw, Languages, Bookmark, BookmarkCheck, AlertCircle,
  Folder, ArrowRight
} from "lucide-react";
import { TranslationRecord } from "../types";
import OmniSpiralLoader from "./OmniSpiralLoader";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface LanguageOption {
  code: string;
  name: string;
  native: string;
}

interface TranslatorViewProps {
  theme: 'light' | 'dark';
  initialTranslation?: {
    sourceText?: string;
    sourceLang?: string;
    targetLang?: string;
    translatedText?: string;
  } | null;
  onNavigate?: (view: any, payload?: any) => void;
}

export default function TranslatorView({ theme, initialTranslation, onNavigate }: TranslatorViewProps) {
  const [sourceText, setSourceText] = useState(initialTranslation?.sourceText || "");
  const [translatedText, setTranslatedText] = useState(initialTranslation?.translatedText || "");
  const [sourceLang, setSourceLang] = useState(initialTranslation?.sourceLang || "auto");
  const [targetLang, setTargetLang] = useState(initialTranslation?.targetLang || "en");
  
  const [languages, setLanguages] = useState<LanguageOption[]>([]);
  const [languagesLoading, setLanguagesLoading] = useState(true);
  const [languagesError, setLanguagesError] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  
  const [savedHistory, setSavedHistory] = useState<TranslationRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [detectedLang, setDetectedLang] = useState<string | null>(null);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

  // Load languages dynamically from /api/languages
  const fetchLanguages = async () => {
    setLanguagesLoading(true);
    setLanguagesError(false);
    try {
      const res = await fetch("/api/languages");
      if (!res.ok) throw new Error("Failed to fetch languages");
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setLanguages(data);
      } else {
        throw new Error("Empty language list");
      }
    } catch (e) {
      console.error("Language fetch error:", e);
      setLanguagesError(true);
      // Sensible fallback so user is never blocked while showing retry option
      setLanguages([
        { code: "en", name: "English", native: "English" },
        { code: "te", name: "Telugu", native: "తెలుగు" },
        { code: "hi", name: "Hindi", native: "हिन्दी" },
        { code: "ta", name: "Tamil", native: "தமிழ்" },
        { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
        { code: "ml", name: "Malayalam", native: "മലയാളം" },
        { code: "bn", name: "Bengali", native: "বাংলা" },
        { code: "es", name: "Spanish", native: "Español" },
        { code: "fr", name: "French", native: "Français" },
        { code: "de", name: "German", native: "Deutsch" },
        { code: "ja", name: "Japanese", native: "日本語" },
        { code: "ar", name: "Arabic", native: "العربية" }
      ]);
    } finally {
      setLanguagesLoading(false);
    }
  };

  // Load saved translations from database /api/translations
  const fetchSavedTranslations = async () => {
    setHistoryLoading(true);
    try {
      const token = localStorage.getItem("search_token");
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/translations", { headers });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setSavedHistory(data);
        }
      }
    } catch (e) {
      console.error("Error fetching translations history:", e);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchLanguages();
    fetchSavedTranslations();
  }, []);

  // Update when initialTranslation prop changes
  useEffect(() => {
    if (initialTranslation) {
      if (initialTranslation.sourceText) setSourceText(initialTranslation.sourceText);
      if (initialTranslation.translatedText) setTranslatedText(initialTranslation.translatedText);
      if (initialTranslation.sourceLang) setSourceLang(initialTranslation.sourceLang);
      if (initialTranslation.targetLang) setTargetLang(initialTranslation.targetLang);
      setSaved(true);
    }
  }, [initialTranslation]);

  // Main translation action
  const handleTranslate = async (customText?: string, overrideTargetLang?: string) => {
    const textToTranslate = customText !== undefined ? customText : sourceText;
    const activeTargetLang = overrideTargetLang || targetLang;
    if (!textToTranslate.trim() || loading) return;

    setLoading(true);
    setError(null);
    setSaved(false);
    setDetectedLang(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 35000);

    try {
      const token = localStorage.getItem("search_token");
      const headers: Record<string, string> = {
        "Content-Type": "application/json"
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/translate", {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          text: textToTranslate.trim(),
          sourceLang,
          targetLang: activeTargetLang
        })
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

      if (!res.ok) {
        if (res.status === 503 && data.configured === false) {
          throw new Error("Translation service is not configured.");
        }
        throw new Error(
          data.message ||
            data.error ||
            (res.status === 504
              ? "Translation timed out. Please try again."
              : "Translation failed. Please try again.")
        );
      }

      const result = data.translation || data.translatedText || "";
      if (!result) {
        throw new Error("Translation service returned an empty result. Please try again.");
      }
      setTranslatedText(result);
      const detected = data.detectedLanguage || data.detected_language || null;
      if (typeof detected === "string" && detected.trim()) {
        setDetectedLang(detected.trim());
      }
    } catch (err: any) {
      console.error("Translation failed:", err);
      if (err?.name === "AbortError") {
        setError("Translation timed out. Please try again.");
      } else if (err instanceof TypeError || /failed to fetch/i.test(err?.message || "")) {
        setError("Unable to reach the translation service. Please check your connection and try again.");
      } else {
        setError(err?.message || "Translation failed.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  // Swap languages & text
  const handleSwap = () => {
    // If source is auto, we switch source to current target, and target to English
    const newSource = sourceLang === "auto" ? targetLang : targetLang;
    const newTarget = sourceLang === "auto" ? "en" : sourceLang;
    
    setSourceLang(newSource);
    setTargetLang(newTarget);
    
    // Swap texts
    if (translatedText.trim()) {
      const tempSource = sourceText;
      setSourceText(translatedText);
      setTranslatedText(tempSource);
    }
    setError(null);
  };

  // Clear all
  const handleClear = () => {
    setSourceText("");
    setTranslatedText("");
    setError(null);
    setSaved(false);
    setDetectedLang(null);
    setTtsStatus(null);
  };

  // Copy translated text
  const handleCopy = () => {
    if (!translatedText) return;
    navigator.clipboard.writeText(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Text-To-Speech (Listen)
  const handleListen = (textToSpeak: string, langCode: string) => {
    setTtsStatus(null);
    if (!('speechSynthesis' in window)) {
      setTtsStatus("Audio playback is not supported in this browser environment.");
      setTimeout(() => setTtsStatus(null), 4000);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      // Select appropriate speech synthesis locale
      const localeMap: Record<string, string> = {
        te: 'te-IN',
        hi: 'hi-IN',
        ta: 'ta-IN',
        kn: 'kn-IN',
        ml: 'ml-IN',
        bn: 'bn-IN',
        en: 'en-US',
        es: 'es-ES',
        fr: 'fr-FR',
        de: 'de-DE',
        ja: 'ja-JP',
        ar: 'ar-SA',
        zh: 'zh-CN',
        ru: 'ru-RU',
        pt: 'pt-BR',
        it: 'it-IT'
      };

      const resolvedLocale = localeMap[langCode] || langCode;
      utterance.lang = resolvedLocale;
      utterance.rate = 0.95;

      utterance.onerror = (e) => {
        console.warn("Speech synthesis notice:", e);
        setTtsStatus(`Speech synthesis for "${langCode.toUpperCase()}" is unavailable on this device.`);
        setTimeout(() => setTtsStatus(null), 4000);
      };

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      setTtsStatus("Failed to initiate text-to-speech audio.");
      setTimeout(() => setTtsStatus(null), 4000);
    }
  };

  // Download translation as TXT file
  const handleDownload = () => {
    if (!translatedText) return;
    const sourceName = languages.find(l => l.code === sourceLang)?.name || sourceLang;
    const targetName = languages.find(l => l.code === targetLang)?.name || targetLang;
    
    const fileContent = `Source Language: ${sourceName} (${sourceLang.toUpperCase()})
Target Language: ${targetName} (${targetLang.toUpperCase()})

Original:
${sourceText}

Translation:
${translatedText}
`;

    const blob = new Blob([fileContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `translation_${sourceLang}_to_${targetLang}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Save translation to Database & Translations folder
  const handleSaveTranslation = async () => {
    if (!sourceText.trim() || !translatedText.trim()) return;

    try {
      const token = localStorage.getItem("search_token");
      const headers: Record<string, string> = {
        "Content-Type": "application/json"
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch("/api/translations", {
        method: "POST",
        headers,
        body: JSON.stringify({
          source_language: sourceLang,
          sourceLang,
          target_language: targetLang,
          targetLang,
          source_text: sourceText.trim(),
          sourceText: sourceText.trim(),
          translated_text: translatedText.trim(),
          translatedText: translatedText.trim(),
          folderId: "f-translations"
        })
      });

      if (res.ok) {
        setSaved(true);
        fetchSavedTranslations();
      }
    } catch (e) {
      console.error("Failed to save translation:", e);
    }
  };

  // Delete saved translation from database
  const handleDeleteSaved = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/translations/${id}`, { method: "DELETE" });
      if (res.ok) {
        setSavedHistory(prev => prev.filter(item => item.id !== id));
      }
    } catch (err) {
      console.error("Failed to delete translation:", err);
    }
  };

  // Quick preset pills
  const quickPills = [
    { code: "te", label: "తెలుగు (Telugu)" },
    { code: "hi", label: "हिन्दी (Hindi)" },
    { code: "ta", label: "தமிழ் (Tamil)" },
    { code: "en", label: "English" },
    { code: "es", label: "Español" },
    { code: "fr", label: "Français" },
    { code: "de", label: "Deutsch" },
    { code: "ja", label: "日本語" }
  ];

  const sourceLangLabel =
    sourceLang === "auto"
      ? "Auto Detect"
      : languages.find(l => l.code === sourceLang)?.name || sourceLang.toUpperCase();
  const targetLangEntry = languages.find(l => l.code === targetLang);
  const targetLangLabel = targetLangEntry?.name || targetLang.toUpperCase();
  const targetLangBadge = (
    targetLangEntry?.name ||
    quickPills.find(p => p.code === targetLang)?.label ||
    targetLang
  ).toUpperCase();

  return (
    <div
      id="translator-view"
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 min-h-[calc(100vh-5rem)] flex flex-col justify-between gap-12 relative z-10"
    >
      <main className="flex-1 flex flex-col gap-8 py-2">
        {/* Suite Eyebrow + Heading + Subtitle + Quick-Select Language Chips */}
        <section
          aria-labelledby="translator-heading"
          className="flex flex-col items-start gap-4"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <Globe
              className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-medium tracking-wide uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
              OMNI Intelligent Suite &bull; Translator
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <h1
              id="translator-heading"
              className="font-display text-3xl sm:text-5xl md:text-[56px] md:leading-[64px] font-bold tracking-tight uppercase text-light-on-surface dark:text-dark-on-surface text-balance"
            >
              TRANSLATOR
            </h1>
            <p className="font-body text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Translate text between supported languages.
            </p>
          </div>

          {/* Supported Language Quick-Select Chips */}
          <div
            id="language-chips"
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Target language quick select"
          >
            {quickPills.map(pill => {
              const isActive = targetLang === pill.code;
              return (
                <button
                  key={pill.code}
                  id={`quick-lang-${pill.code}`}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => {
                    setTargetLang(pill.code);
                    if (sourceText.trim()) {
                      handleTranslate(undefined, pill.code);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary ${
                    isActive
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                      : "bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Language API Warning Banner if API fails */}
        {languagesError && (
          <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-warning/50 flex items-center justify-between gap-3 text-xs text-light-on-surface dark:text-dark-on-surface">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-warning" />
              <span>Unable to load supported languages dynamically. Using local fallback list.</span>
            </div>
            <button
              type="button"
              onClick={fetchLanguages}
              className="px-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high font-semibold cursor-pointer shrink-0 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* TTS notification banner */}
        {ttsStatus && (
          <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{ttsStatus}</span>
          </div>
        )}

        {/* Dual-Pane Translator Card */}
        <section
          aria-label="Translation workspace"
          className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant overflow-hidden flex flex-col"
        >
          {/* Language Selector Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 p-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container">
            <div className="flex-1 flex items-center gap-2 px-4 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary transition-colors">
              <Sparkles
                className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                aria-hidden="true"
              />
              <label htmlFor="source-language-selector" className="sr-only">
                Source language
              </label>
              <select
                id="source-language-selector"
                value={sourceLang}
                aria-busy={languagesLoading}
                onChange={(e) => setSourceLang(e.target.value)}
                className="flex-1 min-w-0 bg-transparent border-none focus:ring-0 focus:outline-none p-0 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                <option
                  value="auto"
                  className="bg-light-surface dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                >
                  Auto Detect Language
                </option>
                {languages.map(lang => (
                  <option
                    key={`src-${lang.code}`}
                    value={lang.code}
                    className="bg-light-surface dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                  >
                    {lang.name} {lang.native !== lang.name ? `(${lang.native})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <button
              id="swap-languages-button"
              type="button"
              onClick={handleSwap}
              aria-label="Swap languages"
              title="Swap source and target languages"
              className="self-center inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <div className="flex-1 flex items-center gap-2 px-4 py-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary dark:focus-within:border-dark-primary transition-colors">
              <label htmlFor="target-language-selector" className="sr-only">
                Target language
              </label>
              <select
                id="target-language-selector"
                value={targetLang}
                aria-busy={languagesLoading}
                onChange={(e) => {
                  const nextLang = e.target.value;
                  setTargetLang(nextLang);
                  if (sourceText.trim()) {
                    handleTranslate(undefined, nextLang);
                  }
                }}
                className="flex-1 min-w-0 bg-transparent border-none focus:ring-0 focus:outline-none p-0 text-sm font-semibold text-light-on-surface dark:text-dark-on-surface cursor-pointer"
              >
                {languages.map(lang => (
                  <option
                    key={`tgt-${lang.code}`}
                    value={lang.code}
                    className="bg-light-surface dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                  >
                    {lang.name} {lang.native !== lang.name ? `(${lang.native})` : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Source & Result Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-light-outline-variant dark:divide-dark-outline-variant">
            {/* Source Text Pane */}
            <div className="p-6 flex flex-col justify-between gap-4 min-h-72">
              <div className="flex flex-col gap-4 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium tracking-wider uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    SOURCE TEXT
                  </span>
                  <button
                    id="clear-translation-button"
                    type="button"
                    onClick={handleClear}
                    disabled={!sourceText && !translatedText && !error}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    title="Clear text and results"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>

                <label htmlFor="source-text-input" className="sr-only">
                  Source text to translate
                </label>
                <textarea
                  id="source-text-input"
                  rows={5}
                  value={sourceText}
                  onChange={(e) => {
                    setSourceText(e.target.value);
                    setError(null);
                    setSaved(false);
                  }}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      handleTranslate();
                    }
                  }}
                  placeholder="Enter text to translate..."
                  className="w-full flex-1 bg-transparent border-none focus:ring-0 focus:outline-none p-0 resize-none font-body text-lg sm:text-xl leading-relaxed text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70"
                />

                {!sourceText && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Try:
                    </span>
                    {[
                      "Hello, how are you?",
                      "Welcome to our college campus!",
                      "Good morning and have a wonderful day."
                    ].map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSourceText(sample);
                          handleTranslate(sample);
                        }}
                        className="text-xs px-3 py-1 rounded-full bg-light-surface dark:bg-dark-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer transition-colors"
                      >
                        &ldquo;{sample}&rdquo;
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span
                  id="char-count"
                  className="font-mono text-[13px] font-medium tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  {sourceText.length} chars
                </span>

                <button
                  id="translate-action-button"
                  type="button"
                  onClick={() => handleTranslate()}
                  disabled={loading || !sourceText.trim()}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2 min-h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Translating...</span>
                    </>
                  ) : (
                    <>
                      <span>Translate</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Translation Result Pane */}
            <div className="p-6 flex flex-col justify-between gap-4 min-h-72 bg-light-surface-container-low dark:bg-dark-surface-container-low">
              <div className="flex flex-col gap-4 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-medium tracking-wider uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">
                      TRANSLATION RESULT
                    </span>
                    <span
                      id="result-lang-badge"
                      className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium uppercase text-light-on-surface dark:text-dark-on-surface truncate"
                    >
                      {targetLangBadge}
                    </span>
                  </div>
                  <OmniSpiralLogo
                    size={20}
                    animated={false}
                    theme={theme}
                    className="opacity-70 shrink-0"
                  />
                </div>

                <div className="flex-1 overflow-y-auto pr-1">
                  {loading ? (
                    <div className="h-full min-h-[140px] flex items-center justify-center">
                      <OmniSpiralLoader theme={theme} />
                    </div>
                  ) : error ? (
                    <div className="h-full min-h-[140px] flex flex-col items-center justify-center gap-3 p-4 rounded-lg bg-light-error/5 dark:bg-dark-error/10 border border-light-error/30 dark:border-dark-error/30 text-center">
                      <AlertCircle className="w-6 h-6 text-light-error dark:text-dark-error" />
                      <div>
                        <p className="text-sm font-semibold text-light-error dark:text-dark-error">
                          {error}
                        </p>
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                          Please check your connection and try again.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTranslate()}
                        className="mt-1 px-4 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    </div>
                  ) : translatedText ? (
                    <p
                      id="translated-text-output"
                      className="font-body text-lg sm:text-xl leading-relaxed text-light-on-surface dark:text-dark-on-surface select-text whitespace-pre-wrap"
                    >
                      {translatedText}
                    </p>
                  ) : (
                    <div className="h-full min-h-[140px] flex flex-col items-center justify-center gap-1.5 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant select-none">
                      <p className="text-sm font-medium">Enter text to translate.</p>
                      <p className="text-xs opacity-75">
                        Select a target language and click Translate
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {detectedLang
                      ? `Detected: ${detectedLang}`
                      : `${sourceLangLabel} → ${targetLangLabel}`}
                  </span>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      id="listen-translation-button"
                      type="button"
                      onClick={() =>
                        handleListen(
                          translatedText || sourceText,
                          translatedText ? targetLang : sourceLang
                        )
                      }
                      disabled={!sourceText && !translatedText}
                      title="Listen aloud"
                      aria-label="Listen aloud"
                      className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      id="download-translation-button"
                      type="button"
                      onClick={handleDownload}
                      disabled={!translatedText}
                      title="Download translation.txt"
                      aria-label="Download translation"
                      className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      id="save-translation-button"
                      type="button"
                      onClick={handleSaveTranslation}
                      disabled={!translatedText}
                      title={saved ? "Saved to Translations folder" : "Save to Translations folder"}
                      aria-label={saved ? "Saved" : "Save translation"}
                      className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {saved ? (
                        <BookmarkCheck className="w-4 h-4 text-success" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  id="copy-translation-button"
                  type="button"
                  onClick={handleCopy}
                  disabled={!translatedText}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-40 disabled:cursor-not-allowed text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-success" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span id="copy-label">{copied ? "Copied" : "Copy Result"}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Saved Translations History Section */}
        <section
          id="saved-translations-section"
          aria-labelledby="saved-translations-heading"
          className="pt-8 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5">
              <h2
                id="saved-translations-heading"
                className="font-display text-xl font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface"
              >
                Saved Translations
              </h2>
              <span className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {savedHistory.length}
              </span>
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("folders")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer whitespace-nowrap"
              >
                <Folder className="w-3.5 h-3.5" />
                <span>Open in Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {historyLoading ? (
            <div className="p-8 text-center rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex justify-center mb-2">
                <OmniSpiralLoader theme={theme} />
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Loading saved translations...
              </p>
            </div>
          ) : savedHistory.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-dashed border-light-outline-variant dark:border-dark-outline-variant">
              <Languages className="w-6 h-6 text-light-on-surface-variant dark:text-dark-on-surface-variant mx-auto mb-2" />
              <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                No saved translations yet
              </p>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-sm mx-auto">
                Translate text above and click the bookmark icon to keep entries in your Translations folder.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedHistory.map((item) => {
                const srcCode = (item.sourceLang || item.source_language || "auto").toUpperCase();
                const tgtCode = (item.targetLang || item.target_language || "en").toUpperCase();
                const srcTxt = item.sourceText || item.source_text || "";
                const tgtTxt = item.translatedText || item.translated_text || "";
                const dateStr = item.timestamp || item.created_at || new Date().toISOString();

                const loadIntoEditor = () => {
                  setSourceText(srcTxt);
                  setTranslatedText(tgtTxt);
                  if (item.sourceLang || item.source_language) {
                    setSourceLang(item.sourceLang || item.source_language || "auto");
                  }
                  if (item.targetLang || item.target_language) {
                    setTargetLang(item.targetLang || item.target_language || "en");
                  }
                  setDetectedLang(null);
                  setError(null);
                  setSaved(true);
                };

                return (
                  <article
                    key={item.id}
                    id={`saved-translation-card-${item.id}`}
                    onClick={loadIntoEditor}
                    className="p-5 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-4 bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary/60 dark:hover:border-dark-primary/60"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <span className="font-mono font-medium text-light-on-surface dark:text-dark-on-surface">
                          {srcCode} &rarr; {tgtCode}
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline">&middot;</span>
                        <span className="font-mono tabular-nums ml-auto">
                          {new Date(dateStr).toLocaleDateString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Original
                        </span>
                        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 leading-relaxed">
                          {srcTxt}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Translation
                        </span>
                        <p className="text-sm font-medium text-light-on-surface dark:text-dark-on-surface line-clamp-2 leading-relaxed">
                          {tgtTxt}
                        </p>
                      </div>
                    </div>

                    <div
                      className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2 text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={loadIntoEditor}
                        className="inline-flex items-center gap-1 font-semibold text-light-on-surface dark:text-dark-on-surface hover:text-light-on-surface-variant dark:hover:text-dark-on-surface-variant cursor-pointer transition-colors"
                      >
                        <span>Open in Translator</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(tgtTxt);
                            setCopiedCardId(item.id);
                            setTimeout(() => setCopiedCardId(null), 2000);
                          }}
                          className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
                          title="Copy translation"
                          aria-label="Copy saved translation"
                        >
                          {copiedCardId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-success" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const content = `Source Language: ${srcCode}\nTarget Language: ${tgtCode}\n\nOriginal:\n${srcTxt}\n\nTranslation:\n${tgtTxt}\n`;
                            const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url;
                            a.download = `translation_${srcCode}_${tgtCode}.txt`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
                          title="Download file"
                          aria-label="Download saved translation"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteSaved(item.id, e)}
                          className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
                          title="Delete saved translation"
                          aria-label="Delete saved translation"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Minimal Footer (Shell Parity with Home) */}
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
