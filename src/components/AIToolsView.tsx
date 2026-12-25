import React, { useState } from "react";
import {
  Sparkles, Search, Globe, FileText, Brain, Image as ImageIcon,
  Sliders, Film, GraduationCap, Mic, Camera, AlignLeft,
  PenTool, ArrowRight, RefreshCw, X, Copy, Check
} from "lucide-react";
import { AppView } from "../types";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface AIToolsViewProps {
  onNavigate: (view: AppView) => void;
  onSelectSearch?: (query: string, mode: 'web' | 'ai') => void;
  theme?: 'light' | 'dark';
}

export default function AIToolsView({ onNavigate, theme = "dark" }: AIToolsViewProps) {
  const [activeModalTool, setActiveModalTool] = useState<string | null>(null);
  const [modalPrompt, setModalPrompt] = useState("");
  const [modalResult, setModalResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const toolsList = [
    {
      id: "ai-assistant",
      title: "AI Assistant",
      desc: "Multimodal reasoning, coding, and dynamic problem solving.",
      icon: Sparkles,
      action: () => onNavigate("ai-mode")
    },
    {
      id: "web-search",
      title: "Web Search",
      desc: "Fast live web search with source extraction and citations.",
      icon: Search,
      action: () => onNavigate("home")
    },
    {
      id: "translator",
      title: "Translator",
      desc: "Auto-detect and translate seamlessly across Telugu, Hindi, Tamil, English, and global languages.",
      icon: Globe,
      action: () => onNavigate("translator")
    },
    {
      id: "pdf-reader",
      title: "Document Reader",
      desc: "Analyze PDFs and study notes with structured summaries, MCQs, and citations.",
      icon: FileText,
      action: () => onNavigate("pdf-reader")
    },
    {
      id: "image-understanding",
      title: "Image Understanding",
      desc: "Extract text, solve math problems, and identify objects from uploaded images.",
      icon: Brain,
      action: () => onNavigate("image-understanding")
    },
    {
      id: "image-generator",
      title: "Image Generator",
      desc: "Create detailed illustrations, visual concepts, and product imagery from prompts.",
      icon: ImageIcon,
      action: () => onNavigate("image-generator")
    },
    {
      id: "image-editor",
      title: "Image Editor",
      desc: "Adjust color grading, aspect framing, filters, and image enhancements.",
      icon: Sliders,
      action: () => onNavigate("image-editor")
    },
    {
      id: "cinematic-studio",
      title: "Cinematic Studio",
      desc: "Compose wide aspect scenes with controlled lighting and framing presets.",
      icon: Film,
      action: () => onNavigate("cinematic-studio")
    },
    {
      id: "student-helper",
      title: "Student Helper",
      desc: "Step-by-step exam answers, syllabus revision, and bilingual practice questions.",
      icon: GraduationCap,
      action: () => onNavigate("student-assistant")
    },
    {
      id: "voice-assistant",
      title: "Voice Assistant",
      desc: "Hands-free spoken queries and live conversational voice responses.",
      icon: Mic,
      action: () => onNavigate("voice")
    },
    {
      id: "lens",
      title: "Visual Discovery",
      desc: "Capture or upload images for instant OCR, inspection, and object lookup.",
      icon: Camera,
      action: () => onNavigate("lens")
    },
    {
      id: "summarizer",
      title: "Summarizer",
      desc: "Condense articles, essays, research notes, and transcripts into concise points.",
      icon: AlignLeft,
      action: () => openModalTool("Summarizer")
    },
    {
      id: "writing-assistant",
      title: "Writing Assistant",
      desc: "Draft essays, clear emails, structured outlines, and polished prose.",
      icon: PenTool,
      action: () => openModalTool("Writing Assistant")
    },
    {
      id: "world-updates",
      title: "World Updates & Clock",
      desc: "Live weather, finance, global updates, and synchronized world clock.",
      icon: Globe,
      action: () => onNavigate("world-updates")
    }
  ];

  const openModalTool = (toolName: string) => {
    setActiveModalTool(toolName);
    setModalPrompt("");
    setModalResult(null);
  };

  const handleRunModalTool = async () => {
    if (!modalPrompt.trim() || !activeModalTool) return;
    setLoading(true);
    setModalResult(null);
    try {
      const promptText = activeModalTool === "Summarizer"
        ? `Task: Summarizer\nPlease summarize the following content clearly and concisely with key takeaways and bullet points:\n\n${modalPrompt}`
        : `Task: Writing Assistant\nPlease assist with this writing request, providing a polished and comprehensive result:\n\n${modalPrompt}`;

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: promptText })
      });
      const data = await res.json();
      setModalResult(data.answer || "Processing completed successfully.");
    } catch (e) {
      console.error(e);
      setModalResult("Error communicating with AI engine. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!modalResult) return;
    navigator.clipboard.writeText(modalResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10" id="ai-tools-view">
      {/* Header */}
      <div className="mb-10 pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <h1 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-light-on-surface dark:text-dark-on-surface">
          OMNI Intelligent Suite
        </h1>
        <p className="text-sm sm:text-base text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 max-w-2xl">
          Focused tools built into the search engine for translation, visual analysis, study support, and synthesis.
        </p>
      </div>

      {/* Tools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
        {toolsList.map((tool) => {
          const Icon = tool.icon;
          return (
            <article
              key={tool.id}
              className="h-full p-6 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline transition-colors flex flex-col justify-between gap-6"
              id={`tool-card-${tool.id}`}
            >
              <div className="flex flex-col gap-2">
                <header className="flex items-center justify-between gap-3">
                  <h2 className="font-title text-lg font-medium text-light-on-surface dark:text-dark-on-surface">
                    {tool.title}
                  </h2>
                  <Icon className="w-5 h-5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" aria-hidden="true" />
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
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </footer>
            </article>
          );
        })}
      </div>

      {/* Inline Tool Modal (Summarizer, Writing Assistant) */}
      {activeModalTool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low p-6 space-y-4 shadow-xl text-light-on-surface dark:text-dark-on-surface">
            <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <h3 className="text-lg font-display font-semibold">{activeModalTool}</h3>
              <button
                onClick={() => setActiveModalTool(null)}
                aria-label="Close"
                className="text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-1.5 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
                Input your content or prompt
              </label>
              <textarea
                value={modalPrompt}
                onChange={(e) => setModalPrompt(e.target.value)}
                placeholder="Enter or paste text here..."
                rows={5}
                className="w-full p-3.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 outline-none focus:border-light-primary dark:focus:border-dark-primary resize-none leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => setActiveModalTool(null)}
                className="px-4 py-2 rounded-full text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRunModalTool}
                disabled={loading || !modalPrompt.trim()}
                className="px-5 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary disabled:opacity-40 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
                <span>Generate</span>
              </button>
            </div>

            {loading && <OmniSpiralLoader className="mt-2" theme={theme} />}

            {modalResult && !loading && (
              <div className="mt-2 p-4 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant max-h-80 overflow-y-auto space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant text-xs">
                  <span className="font-semibold">Result</span>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="text-sm whitespace-pre-wrap leading-relaxed">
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
