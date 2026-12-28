import React, { useState, useRef } from "react";
import { 
  Camera, Upload, Sparkles, Brain, Check, Copy, RefreshCw, 
  Search, Tag, ShoppingBag, BookOpen, Layers, ArrowRight
} from "lucide-react";
import { VisionResult } from "../types";

interface ImageUnderstandingViewProps {
  theme: 'light' | 'dark';
  onSearchQuery?: (q: string, mode: 'web' | 'ai') => void;
}

export default function ImageUnderstandingView({ theme, onSearchQuery }: ImageUnderstandingViewProps) {
  const [imagePreview, setImagePreview] = useState<string>("https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80");
  const [analysisMode, setAnalysisMode] = useState<'general' | 'textbook' | 'diagram' | 'ocr'>('general');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<VisionResult | null>({
    description: "Visual inspection detects an advanced microchip integrated circuit board with silicon architecture, copper conducting traces, and surface-mount components.",
    labels: ["microprocessor", "integrated circuit", "silicon wafer", "computer hardware", "semiconductor"],
    similarQueries: ["semiconductor fabrication steps", "how CPUs work diagram", "VLSI design principles 2026"],
    detectedObjects: [
      { name: "CPU Die / Core", confidence: 0.99 },
      { name: "Capacitor Array", confidence: 0.94 },
      { name: "Gold Wire Bonds", confidence: 0.91 }
    ],
    suggestedProducts: [
      { name: "Development Microcontroller Kit", price: "$34.99", imageUrl: "https://images.unsplash.com/photo-1553406830-ef2513450d76?w=300", url: "https://example.com" }
    ]
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === "dark";

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        setImagePreview(base64);
        performAnalysis(base64);
      }
    };
    reader.readAsDataURL(file);
  };

  const performAnalysis = async (base64Img: string, overrideMode?: 'general' | 'textbook' | 'diagram' | 'ocr') => {
    setLoading(true);
    setErrorMsg(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    try {
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: base64Img,
          mode: overrideMode || analysisMode
        })
      });

      const raw = await res.text();
      let data: any = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }

      if (!res.ok) {
        setErrorMsg(data?.error || data?.message || "Image analysis failed. Please try again.");
        return;
      }
      setResult(data);
    } catch (e: any) {
      console.error(e);
      setErrorMsg(
        e?.name === "AbortError"
          ? "Image analysis timed out. Please try again."
          : "Failed to analyze image. Please try again."
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="image-understanding-view">
      {/* Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 mb-2">
          <Brain className="w-3.5 h-3.5" />
          <span>Multimodal Vision & Lens AI</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-medium font-display">Image Understanding & Textbook Solver</h1>
        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
          Upload scientific diagrams, textbook homework problems, or photos to get immediate breakdowns.
        </p>
      </div>

      {/* Grid: Image on Left, Intelligence on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Image Canvas & Upload */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`p-4 rounded-2xl border flex flex-col items-center justify-center ${
            isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
          }`}>
            <div className="relative w-full aspect-square max-h-80 rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center border border-light-outline-variant dark:border-dark-outline-variant">
              <img
                src={imagePreview}
                alt="Selected reference"
                className="w-full h-full object-contain"
              />
              {loading && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white">
                  <RefreshCw className="w-6 h-6 animate-spin omni-accent-text" />
                  <span className="text-xs font-semibold">Running Neural Vision Scan...</span>
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="w-full flex items-center justify-between gap-2 mt-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2.5 px-4 rounded-xl omni-accent-bg hover:omni-accent-bg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Image / Diagram</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
          </div>

          {/* Analysis Mode Switcher */}
          <div className={`p-4 rounded-2xl border ${
            isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant"
          }`}>
            <span className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-2">Analysis Mode</span>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'general', label: 'General Lens Scan' },
                { id: 'textbook', label: 'Textbook Solver' },
                { id: 'diagram', label: 'Diagram Breakdown' },
                { id: 'ocr', label: 'Text OCR Extraction' }
              ].map(m => (
                <button
                  key={m.id}
                  onClick={() => {
                    const nextMode = m.id as 'general' | 'textbook' | 'diagram' | 'ocr';
                    setAnalysisMode(nextMode);
                    performAnalysis(imagePreview, nextMode);
                  }}
                  className={`p-2 rounded-xl text-xs font-semibold text-left border transition-all cursor-pointer ${
                    analysisMode === m.id
                      ? "bg-[var(--omni-accent-soft)] border-[var(--omni-accent)]/35 omni-accent-text"
                      : isDark
                        ? "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                        : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Visual Findings & Explanations */}
        <div className="lg:col-span-7 space-y-4">
          {errorMsg && (
            <div className={`p-3 rounded-xl border text-xs font-medium ${
              isDark ? "bg-red-950/30 border-red-900/60 text-red-300" : "bg-red-50 border-red-200 text-red-700"
            }`}>
              {errorMsg}
            </div>
          )}
          {result && (
            <div className={`p-6 rounded-2xl border space-y-6 ${
              isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
            }`}>
              {/* Description */}
              <div>
                <span className="text-xs font-bold omni-accent-text uppercase tracking-wider block mb-1">Visual Overview</span>
                <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface font-medium">
                  {result.description}
                </p>
              </div>

              {/* Detected Objects */}
              {result.detectedObjects && result.detectedObjects.length > 0 && (
                <div>
                  <span className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-2">Detected Objects & Confidence</span>
                  <div className="flex flex-wrap gap-2">
                    {result.detectedObjects.map((obj, i) => (
                      <div key={i} className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs">
                        <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">{obj.name}</span>
                        <span className="text-[10px] text-emerald-400 font-mono">{(obj.confidence * 100).toFixed(0)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags / Labels */}
              {result.labels && (
                <div>
                  <span className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-2">Visual Semantic Tags</span>
                  <div className="flex flex-wrap gap-1.5">
                    {result.labels.map((lbl, i) => (
                      <span key={i} className="text-xs px-2.5 py-1 rounded-md bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                        #{lbl}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Matching Searches */}
              {result.similarQueries && (
                <div>
                  <span className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-2">Related Research Inquiries</span>
                  <div className="space-y-1.5">
                    {result.similarQueries.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => onSearchQuery && onSearchQuery(q, 'web')}
                        className="w-full text-left p-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-xs omni-accent-text font-semibold flex items-center justify-between group cursor-pointer"
                      >
                        <span>{q}</span>
                        <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
