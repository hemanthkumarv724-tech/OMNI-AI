import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Sparkles, Search, Globe, FileText, Brain, Image as ImageIcon,
  Sliders, Film, GraduationCap, Mic, Camera, AlignLeft,
  PenTool, ArrowRight, RefreshCw, X, Copy, Check,
  Languages, SpellCheck, ScanText, BookOpen, NotebookPen,
  Code2, FileStack, Clock, Upload, AlertCircle
} from "lucide-react";
import { AppView } from "../types";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface AIToolsViewProps {
  onNavigate: (view: AppView) => void;
  onSelectSearch?: (query: string, mode: "web" | "ai") => void;
  theme?: "light" | "dark";
}

type ToolCategoryId =
  | "all"
  | "language"
  | "vision"
  | "documents"
  | "productivity";

type InlineToolId =
  | "language-detection"
  | "text-summarizer"
  | "grammar-checker"
  | "ocr-extraction"
  | "document-synthesis"
  | "study-assistant"
  | "notes-summarization"
  | "writing-assistant"
  | "coding-assistant";

interface ToolItem {
  id: string;
  title: string;
  desc: string;
  category: Exclude<ToolCategoryId, "all">;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  ctaLabel: string;
  keywords: string[];
  action: () => void;
}

interface InlineToolConfig {
  id: InlineToolId;
  title: string;
  subtitle: string;
  inputLabel: string;
  placeholder: string;
  endpoint: "chat" | "files" | "ocr";
  action?: string;
  buildPrompt?: (input: string) => string;
}

const CATEGORIES: { id: ToolCategoryId; label: string }[] = [
  { id: "all", label: "All Tools" },
  { id: "language", label: "Language and Communication" },
  { id: "vision", label: "Image and Vision" },
  { id: "documents", label: "Documents and Education" },
  { id: "productivity", label: "AI Productivity" },
];

const INLINE_TOOL_CONFIGS: Record<InlineToolId, InlineToolConfig> = {
  "language-detection": {
    id: "language-detection",
    title: "Language Detection",
    subtitle: "Identify the language, script, and an English meaning for any text.",
    inputLabel: "Paste text to detect",
    placeholder: "Enter text in any language or transliterated script...",
    endpoint: "chat",
    buildPrompt: (input) =>
      `Identify the exact language, script (native or transliterated), confidence note, and concise English translation for the following text. Keep it clear and structured:\n\n${input}`,
  },
  "text-summarizer": {
    id: "text-summarizer",
    title: "Text Summarizer",
    subtitle: "Condense articles, essays, or transcripts into clear takeaways.",
    inputLabel: "Content to summarize",
    placeholder: "Paste an article, paragraph, or transcript...",
    endpoint: "chat",
    buildPrompt: (input) =>
      `Summarize the following text clearly with a brief overview followed by concise bullet-point key takeaways:\n\n${input}`,
  },
  "grammar-checker": {
    id: "grammar-checker",
    title: "Grammar Checker",
    subtitle: "Fix grammar, spelling, punctuation, and sentence clarity.",
    inputLabel: "Text to proofread",
    placeholder: "Paste a sentence, email, or paragraph to review...",
    endpoint: "chat",
    buildPrompt: (input) =>
      `Check and correct grammar, spelling, punctuation, and clarity in the text below. Provide:\n1. Corrected version\n2. Short list of key corrections made.\n\nText:\n${input}`,
  },
  "ocr-extraction": {
    id: "ocr-extraction",
    title: "OCR and Text Extraction",
    subtitle: "Upload an image to extract printed or handwritten text accurately.",
    inputLabel: "Optional focus or note",
    placeholder: "Optional: specify what region or language to extract...",
    endpoint: "ocr",
  },
  "document-synthesis": {
    id: "document-synthesis",
    title: "Document Synthesis",
    subtitle: "Generate structured summaries and key revision points from text or .txt/.md files.",
    inputLabel: "Document content",
    placeholder: "Paste document text here or upload a text/markdown file above...",
    endpoint: "files",
    action: "summarize",
  },
  "study-assistant": {
    id: "study-assistant",
    title: "Study Assistant",
    subtitle: "Break down topics into simple explanations, revision outlines, and practice questions.",
    inputLabel: "Topic or question",
    placeholder: "e.g., Explain virtual memory paging and give 3 quick review questions...",
    endpoint: "chat",
    buildPrompt: (input) =>
      `Act as a clear academic study assistant. Explain the following topic or question step by step, highlight key definitions, and include 3 quick self-check questions with brief answers:\n\n${input}`,
  },
  "notes-summarization": {
    id: "notes-summarization",
    title: "Notes and Summarization",
    subtitle: "Convert raw lecture or meeting notes into Cornell-style structured study notes.",
    inputLabel: "Raw notes",
    placeholder: "Paste rough lecture notes, meeting points, or study text...",
    endpoint: "files",
    action: "notes",
  },
  "writing-assistant": {
    id: "writing-assistant",
    title: "Writing Assistant",
    subtitle: "Draft emails, essays, outlines, and polished prose tailored to your goal.",
    inputLabel: "Writing request",
    placeholder: "Describe what you want to write, tone, and key points...",
    endpoint: "chat",
    buildPrompt: (input) =>
      `Assist with the following writing request and provide a polished, well-structured response:\n\n${input}`,
  },
  "coding-assistant": {
    id: "coding-assistant",
    title: "Coding Assistant",
    subtitle: "Write, explain, debug, and optimize code across modern languages.",
    inputLabel: "Coding task or snippet",
    placeholder: "e.g., Write a Python program for the Fibonacci series with explanation...",
    endpoint: "chat",
    buildPrompt: (input) =>
      `Act as a senior software engineer. Provide clean, working code with a concise explanation for the following request:\n\n${input}`,
  },
};

export default function AIToolsView({ onNavigate, theme = "dark" }: AIToolsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ToolCategoryId>("all");

  const [activeToolId, setActiveToolId] = useState<InlineToolId | null>(null);
  const [modalPrompt, setModalPrompt] = useState("");
  const [modalResult, setModalResult] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedImageData, setUploadedImageData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const openInlineTool = (id: InlineToolId) => {
    abortRef.current?.abort();
    setActiveToolId(id);
    setModalPrompt("");
    setModalResult(null);
    setModalError(null);
    setUploadedFileName(null);
    setUploadedImageData(null);
    setLoading(false);
    setCopied(false);
  };

  const closeInlineTool = () => {
    abortRef.current?.abort();
    setActiveToolId(null);
    setLoading(false);
    setModalError(null);
  };

  const toolsList: ToolItem[] = useMemo(
    () => [
      // Language and Communication
      {
        id: "translator",
        title: "AI Translator",
        desc: "Translate across Telugu, Hindi, Tamil, English, Spanish, French, German, Japanese, and more.",
        category: "language",
        icon: Globe,
        ctaLabel: "Open",
        keywords: ["translate", "telugu", "hindi", "tamil", "multilingual", "language"],
        action: () => onNavigate("translator"),
      },
      {
        id: "language-detection",
        title: "Language Detection",
        desc: "Identify any language or transliterated script with an English meaning.",
        category: "language",
        icon: Languages,
        ctaLabel: "Open",
        keywords: ["detect", "script", "identify", "transliteration"],
        action: () => openInlineTool("language-detection"),
      },
      {
        id: "text-summarizer",
        title: "Text Summarizer",
        desc: "Condense articles, essays, and transcripts into concise bullet-point takeaways.",
        category: "language",
        icon: AlignLeft,
        ctaLabel: "Open",
        keywords: ["summarize", "summary", "tldr", "short", "article"],
        action: () => openInlineTool("text-summarizer"),
      },
      {
        id: "grammar-checker",
        title: "Grammar Checker",
        desc: "Proofread spelling, punctuation, grammar, and clarity with clear corrections.",
        category: "language",
        icon: SpellCheck,
        ctaLabel: "Open",
        keywords: ["grammar", "spelling", "proofread", "fix text", "punctuation"],
        action: () => openInlineTool("grammar-checker"),
      },

      // Image and Vision
      {
        id: "image-understanding",
        title: "Image Understanding",
        desc: "Analyze scenes, diagrams, textbook problems, and objects inside uploaded photos.",
        category: "vision",
        icon: Brain,
        ctaLabel: "Open",
        keywords: ["vision", "photo", "analyze", "diagram", "identify"],
        action: () => onNavigate("image-understanding"),
      },
      {
        id: "lens",
        title: "Visual Discovery",
        desc: "Capture from camera or upload an image for visual lookup and inspection.",
        category: "vision",
        icon: Camera,
        ctaLabel: "Open",
        keywords: ["camera", "lens", "visual search", "scan", "object"],
        action: () => onNavigate("lens"),
      },
      {
        id: "image-generator",
        title: "Image Generator",
        desc: "Compose visual prompts and generate artwork when an image model is configured.",
        category: "vision",
        icon: ImageIcon,
        ctaLabel: "Open",
        keywords: ["generate", "create image", "art", "illustration", "prompt"],
        action: () => onNavigate("image-generator"),
      },
      {
        id: "image-editor",
        title: "Image Editor",
        desc: "Crop, filter, adjust color grading, and save edited images directly in your browser.",
        category: "vision",
        icon: Sliders,
        ctaLabel: "Open",
        keywords: ["edit", "filter", "color", "crop", "adjust"],
        action: () => onNavigate("image-editor"),
      },
      {
        id: "ocr-extraction",
        title: "OCR and Text Extraction",
        desc: "Extract printed or handwritten text accurately from PNG, JPG, or WebP images.",
        category: "vision",
        icon: ScanText,
        ctaLabel: "Open",
        keywords: ["ocr", "extract text", "handwriting", "receipt", "screenshot"],
        action: () => openInlineTool("ocr-extraction"),
      },
      {
        id: "cinematic-studio",
        title: "Cinematic Studio",
        desc: "Compose wide-aspect scenes with lighting, lens, and framing presets.",
        category: "vision",
        icon: Film,
        ctaLabel: "Open",
        keywords: ["cinema", "video", "wide", "studio", "framing"],
        action: () => onNavigate("cinematic-studio"),
      },

      // Documents and Education
      {
        id: "pdf-reader",
        title: "PDF Reader",
        desc: "Open PDFs and textbooks for page-by-page Q&A, exam answers, MCQs, and flashcards.",
        category: "documents",
        icon: FileText,
        ctaLabel: "Open",
        keywords: ["pdf", "reader", "textbook", "mcq", "citations"],
        action: () => onNavigate("pdf-reader"),
      },
      {
        id: "document-synthesis",
        title: "Document Synthesis",
        desc: "Synthesize uploaded text files or pasted documents into structured study summaries.",
        category: "documents",
        icon: FileStack,
        ctaLabel: "Open",
        keywords: ["synthesis", "document", "analyze", "report", "markdown"],
        action: () => openInlineTool("document-synthesis"),
      },
      {
        id: "student-helper",
        title: "Student Helper",
        desc: "Exam-ready 2/5/10-mark answers, syllabus revision, and bilingual practice support.",
        category: "documents",
        icon: GraduationCap,
        ctaLabel: "Open",
        keywords: ["student", "exam", "homework", "syllabus", "university"],
        action: () => onNavigate("student-assistant"),
      },
      {
        id: "study-assistant",
        title: "Study Assistant",
        desc: "Get clear concept breakdowns, key definitions, and self-check practice questions.",
        category: "documents",
        icon: BookOpen,
        ctaLabel: "Open",
        keywords: ["study", "learn", "explain", "flashcards", "quiz"],
        action: () => openInlineTool("study-assistant"),
      },
      {
        id: "notes-summarization",
        title: "Notes and Summarization",
        desc: "Turn rough lecture or meeting notes into structured Cornell-style study notes.",
        category: "documents",
        icon: NotebookPen,
        ctaLabel: "Open",
        keywords: ["notes", "cornell", "lecture", "meeting", "revision"],
        action: () => openInlineTool("notes-summarization"),
      },

      // AI Productivity
      {
        id: "ai-assistant",
        title: "AI Assistant",
        desc: "Direct conversational answers, reasoning, and multi-turn chat.",
        category: "productivity",
        icon: Sparkles,
        ctaLabel: "Open",
        keywords: ["chat", "assistant", "direct answer", "reasoning", "ask"],
        action: () => onNavigate("ai-mode"),
      },
      {
        id: "web-search",
        title: "Web Search",
        desc: "Search the live web with deduplicated real results and clickable sources.",
        category: "productivity",
        icon: Search,
        ctaLabel: "Open",
        keywords: ["search", "web", "sources", "links", "news"],
        action: () => onNavigate("home"),
      },
      {
        id: "voice-assistant",
        title: "Voice Assistant",
        desc: "Hands-free spoken queries with live transcription and voice responses.",
        category: "productivity",
        icon: Mic,
        ctaLabel: "Open",
        keywords: ["voice", "speech", "mic", "audio", "talk"],
        action: () => onNavigate("voice"),
      },
      {
        id: "writing-assistant",
        title: "Writing Assistant",
        desc: "Draft essays, emails, outlines, and clear prose in your preferred tone.",
        category: "productivity",
        icon: PenTool,
        ctaLabel: "Open",
        keywords: ["write", "email", "essay", "draft", "outline"],
        action: () => openInlineTool("writing-assistant"),
      },
      {
        id: "coding-assistant",
        title: "Coding Assistant",
        desc: "Generate, explain, refactor, and debug code with concise explanations.",
        category: "productivity",
        icon: Code2,
        ctaLabel: "Open",
        keywords: ["code", "python", "javascript", "typescript", "debug", "program"],
        action: () => openInlineTool("coding-assistant"),
      },
      {
        id: "world-updates",
        title: "World Updates & Clock",
        desc: "Live weather, global updates, and synchronized world timezones.",
        category: "productivity",
        icon: Clock,
        ctaLabel: "Open",
        keywords: ["clock", "time", "weather", "updates", "timezone"],
        action: () => onNavigate("world-updates"),
      },
    ],
    [onNavigate]
  );

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return toolsList.filter((tool) => {
      if (selectedCategory !== "all" && tool.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tool.title.toLowerCase().includes(q) ||
        tool.desc.toLowerCase().includes(q) ||
        tool.keywords.some((kw) => kw.includes(q))
      );
    });
  }, [toolsList, searchQuery, selectedCategory]);

  const groupedSections = useMemo(() => {
    const targetCategories =
      selectedCategory === "all"
        ? CATEGORIES.filter((c) => c.id !== "all")
        : CATEGORIES.filter((c) => c.id === selectedCategory);

    return targetCategories
      .map((cat) => ({
        id: cat.id as Exclude<ToolCategoryId, "all">,
        label: cat.label,
        items: filteredTools.filter((t) => t.category === cat.id),
      }))
      .filter((section) => section.items.length > 0);
  }, [filteredTools, selectedCategory]);

  const activeConfig = activeToolId ? INLINE_TOOL_CONFIGS[activeToolId] : null;

  const parseJsonSafely = async (res: Response) => {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return {};
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setModalError("Please select a PNG, JPG, or WebP image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === "string") {
        setUploadedImageData(result);
        setUploadedFileName(file.name);
        setModalError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTextFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === "string") {
        setModalPrompt(result.slice(0, 12000));
        setUploadedFileName(file.name);
        setModalError(null);
      }
    };
    reader.readAsText(file);
  };

  const handleRunModalTool = async () => {
    if (!activeConfig) return;

    if (activeConfig.endpoint === "ocr") {
      if (!uploadedImageData) {
        setModalError("Please upload an image first to extract text.");
        return;
      }
    } else if (!modalPrompt.trim()) {
      setModalError("Please enter text or upload a file to continue.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setModalResult(null);
    setModalError(null);

    try {
      if (activeConfig.endpoint === "ocr") {
        const res = await fetch("/api/vision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: uploadedImageData,
            mode: "ocr",
            question: modalPrompt.trim() || undefined,
          }),
          signal: controller.signal,
        });
        const data = await parseJsonSafely(res);
        if (!res.ok) {
          throw new Error(data.error || data.message || `OCR request failed (${res.status}).`);
        }
        const extracted = typeof data.description === "string" ? data.description.trim() : "";
        if (!extracted) {
          throw new Error("No readable text was returned for this image.");
        }
        setModalResult(extracted);
      } else if (activeConfig.endpoint === "files") {
        const res = await fetch("/api/files/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: uploadedFileName || activeConfig.title,
            textContent: modalPrompt.trim(),
            action: activeConfig.action || "summarize",
          }),
          signal: controller.signal,
        });
        const data = await parseJsonSafely(res);
        if (!res.ok) {
          throw new Error(data.message || data.error || `Document analysis failed (${res.status}).`);
        }
        if (!data.analysis) {
          throw new Error("The service returned an empty analysis.");
        }
        setModalResult(data.analysis);
      } else {
        const promptText = activeConfig.buildPrompt
          ? activeConfig.buildPrompt(modalPrompt.trim())
          : modalPrompt.trim();

        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: promptText }),
          signal: controller.signal,
        });
        const data = await parseJsonSafely(res);
        if (!res.ok) {
          throw new Error(data.error || data.message || `AI service request failed (${res.status}).`);
        }
        if (!data.answer) {
          throw new Error("The AI service returned an empty response.");
        }
        setModalResult(data.answer);
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setModalError(err?.message || "Unable to complete the request. Please retry.");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  const handleCopy = () => {
    if (!modalResult) return;
    navigator.clipboard.writeText(modalResult).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canRun =
    !loading &&
    (activeConfig?.endpoint === "ocr" ? Boolean(uploadedImageData) : Boolean(modalPrompt.trim()));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10" id="ai-tools-view">
      {/* Header */}
      <div className="mb-8 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-light-on-surface dark:text-dark-on-surface">
            AI Tools
          </h1>
          <p className="text-sm sm:text-base text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 max-w-2xl">
            Every OMNI language, vision, document, study, and productivity tool in one place.
          </p>
        </div>

        {/* Tool Search */}
        <div className="relative w-full md:w-80">
          <Search
            className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools..."
            aria-label="Search AI tools"
            id="ai-tools-search"
            className="w-full pl-10 pr-9 py-2.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary outline-none text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <nav
        aria-label="Tool categories"
        className="flex flex-wrap items-center gap-2 mb-8"
      >
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap border ${
                isActive
                  ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-light-primary dark:border-dark-primary"
                  : "bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-outline dark:hover:border-dark-outline"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </nav>

      {/* Categorized Tools Sections */}
      {groupedSections.length > 0 ? (
        <div className="space-y-10">
          {groupedSections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={`tools-section-${section.id}`}
              className="space-y-4"
            >
              <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <h2
                  id={`tools-section-${section.id}`}
                  className="font-display text-xl font-semibold tracking-tight text-light-on-surface dark:text-dark-on-surface"
                >
                  {section.label}
                </h2>
                <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {section.items.length} {section.items.length === 1 ? "tool" : "tools"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                {section.items.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <article
                      key={tool.id}
                      id={`tool-card-${tool.id}`}
                      className="h-full p-5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline transition-colors flex flex-col justify-between gap-5"
                    >
                      <div className="flex flex-col gap-2">
                        <header className="flex items-center justify-between gap-3">
                          <h3 className="font-title text-base sm:text-lg font-medium text-light-on-surface dark:text-dark-on-surface">
                            {tool.title}
                          </h3>
                          <Icon
                            className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                            aria-hidden="true"
                          />
                        </header>
                        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                          {tool.desc}
                        </p>
                      </div>

                      <footer>
                        <button
                          type="button"
                          onClick={tool.action}
                          className="inline-flex items-center gap-2 px-4 py-2 min-h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>{tool.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-10 text-center space-y-3">
          <p className="text-base font-medium text-light-on-surface dark:text-dark-on-surface">
            No tools match &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Try a different keyword or browse another category.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("all");
              }}
              className="px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary text-xs font-semibold transition-colors cursor-pointer"
            >
              Show all tools
            </button>
          </div>
        </div>
      )}

      {/* Inline Working Tool Modal */}
      {activeConfig && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inline-tool-modal-title"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-6 space-y-4 shadow-xl text-light-on-surface dark:text-dark-on-surface">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h3
                  id="inline-tool-modal-title"
                  className="text-lg font-display font-semibold"
                >
                  {activeConfig.title}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  {activeConfig.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={closeInlineTool}
                aria-label="Close"
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-1.5 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* OCR Image Upload */}
            {activeConfig.endpoint === "ocr" && (
              <div className="space-y-3">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadedFileName ? "Replace image" : "Upload image"}</span>
                  </button>
                  {uploadedFileName && (
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate max-w-xs">
                      {uploadedFileName}
                    </span>
                  )}
                </div>
                {uploadedImageData && (
                  <img
                    src={uploadedImageData}
                    alt="Selected upload for text extraction"
                    className="max-h-48 rounded-md border border-light-outline-variant dark:border-dark-outline-variant object-contain bg-light-surface dark:bg-dark-surface"
                  />
                )}
              </div>
            )}

            {/* Text File Upload for Document Synthesis / Notes */}
            {activeConfig.endpoint === "files" && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <input
                    ref={textFileInputRef}
                    type="file"
                    accept=".txt,.md,.csv,.json"
                    className="hidden"
                    onChange={handleTextFileUpload}
                  />
                  <button
                    type="button"
                    onClick={() => textFileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Load text file</span>
                  </button>
                  {uploadedFileName && (
                    <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate max-w-[200px]">
                      {uploadedFileName}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    closeInlineTool();
                    onNavigate("pdf-reader");
                  }}
                  className="text-xs underline text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                >
                  Open full PDF Reader
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                {activeConfig.inputLabel}
              </label>
              <textarea
                value={modalPrompt}
                onChange={(e) => setModalPrompt(e.target.value)}
                placeholder={activeConfig.placeholder}
                rows={activeConfig.endpoint === "ocr" ? 2 : 5}
                className="w-full p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 outline-none focus:border-light-primary dark:focus:border-dark-primary resize-y leading-relaxed"
              />
            </div>

            {modalError && (
              <div className="flex items-start gap-2 p-3 rounded-md border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeInlineTool}
                className="px-4 py-2 rounded-full text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleRunModalTool}
                disabled={!canRun}
                className="px-5 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-40 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                {loading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" />
                )}
                <span>{activeConfig.endpoint === "ocr" ? "Extract Text" : "Run"}</span>
              </button>
            </div>

            {loading && <OmniSpiralLoader className="mt-2" theme={theme} />}

            {modalResult && !loading && (
              <div className="mt-2 p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant max-h-80 overflow-y-auto space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant text-xs">
                  <span className="font-semibold">Output</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="text-sm whitespace-pre-wrap leading-relaxed font-body">
                  {modalResult}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
