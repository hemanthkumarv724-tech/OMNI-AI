import React, { useState, useEffect, useRef } from "react";
import { 
  FileText, Upload, Sparkles, BookOpen, CheckCircle, Download, 
  HelpCircle, RefreshCw, Layers, Copy, Check, Bookmark, FolderPlus, 
  GraduationCap, Calendar, Share2, Search, ChevronLeft, ChevronRight, 
  ZoomIn, ZoomOut, RotateCcw, Trash2, Globe, Send, MessageSquare,
  Highlighter, ExternalLink
} from "lucide-react";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface StudentPDFReaderProps {
  theme: 'light' | 'dark';
}

type ProcessStatus = 'idle' | 'uploading' | 'processing' | 'extracting' | 'analyzing' | 'ready';

interface PDFPageData {
  pageNumber: number;
  content: string;
}

export default function StudentPDFReader({ theme }: StudentPDFReaderProps) {
  const [filename, setFilename] = useState<string>("");
  const [fileSize, setFileSize] = useState<string>("");
  const [pages, setPages] = useState<PDFPageData[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [customQuestion, setCustomQuestion] = useState<string>("");
  
  // Status and tabs
  const [processStatus, setProcessStatus] = useState<ProcessStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>('summarize');
  const [analysisResult, setAnalysisResult] = useState<string>("");
  const [loadingAnalysis, setLoadingAnalysis] = useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("en");
  
  // UI States
  const [copied, setCopied] = useState<boolean>(false);
  const [savedFolder, setSavedFolder] = useState<string | null>(null);
  const [pageJumpInput, setPageJumpInput] = useState<string>("1");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === 'dark';

  const totalPages = pages.length;

  // Sync page input with currentPage
  useEffect(() => {
    setPageJumpInput(currentPage.toString());
  }, [currentPage]);

  // PDF Text Search Logic: count matches across all pages
  const searchMatches = searchTerm.trim() ? pages.flatMap((p) => {
    const regex = new RegExp(searchTerm.trim(), "gi");
    const matches = p.content.match(regex);
    return matches ? matches.map(() => p.pageNumber) : [];
  }) : [];

  const handleNextSearchMatch = () => {
    if (searchMatches.length === 0) return;
    const futureMatches = searchMatches.filter(pn => pn > currentPage);
    if (futureMatches.length > 0) {
      setCurrentPage(futureMatches[0]);
    } else {
      setCurrentPage(searchMatches[0]);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    setFilename(file.name);
    setFileSize((file.size / (1024 * 1024)).toFixed(1) + " MB");
    setProcessStatus('uploading');
    setStatusMessage("Uploading PDF...");

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;

        setProcessStatus('processing');
        setStatusMessage("Processing PDF structure...");
        await new Promise(r => setTimeout(r, 400));

        setProcessStatus('extracting');
        setStatusMessage("Extracting text and pages...");

        try {
          const res = await fetch("/api/files/parse-pdf", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              base64,
              filename: file.name
            })
          });

          if (res.ok) {
            const data = await res.json();
            if (data.pages && Array.isArray(data.pages) && data.pages.length > 0) {
              const formattedPages: PDFPageData[] = data.pages.map((txt: string, idx: number) => ({
                pageNumber: idx + 1,
                content: txt
              }));
              setPages(formattedPages);
              setCurrentPage(1);
            } else if (data.fullText) {
              // Split into readable pages if single block
              const chunks = data.fullText.split(/\n\s*\n\s*\n/);
              const formattedPages: PDFPageData[] = chunks.map((c: string, idx: number) => ({
                pageNumber: idx + 1,
                content: c.trim()
              }));
              setPages(formattedPages.length > 0 ? formattedPages : [{ pageNumber: 1, content: data.fullText }]);
              setCurrentPage(1);
            }
          } else {
            // Fallback for non-PDF or parsing issues: read as text
            handleTextFallback(file);
          }
        } catch (err) {
          console.warn("PDF API parse fallback:", err);
          handleTextFallback(file);
        }

        setProcessStatus('analyzing');
        setStatusMessage("Analyzing document with Omni AI...");
        await handleRunAnalysis('summarize');
        setProcessStatus('ready');
        setStatusMessage("Ready");
      };

      reader.readAsDataURL(file);
    } catch (e) {
      console.error(e);
      setProcessStatus('ready');
    }
  };

  const handleTextFallback = (file: File) => {
    const textReader = new FileReader();
    textReader.onload = (event) => {
      const full = event.target?.result as string;
      if (full) {
        const lines = full.split("\n");
        const chunkSize = 25;
        const pageList: PDFPageData[] = [];
        for (let i = 0; i < lines.length; i += chunkSize) {
          pageList.push({
            pageNumber: Math.floor(i / chunkSize) + 1,
            content: lines.slice(i, i + chunkSize).join("\n")
          });
        }
        setPages(pageList.length > 0 ? pageList : [{ pageNumber: 1, content: full }]);
        setCurrentPage(1);
      }
    };
    textReader.readAsText(file);
  };

  const handleRunAnalysis = async (actionType: string, customQ?: string) => {
    setLoadingAnalysis(true);
    setActiveTab(actionType);

    const fullDocText = pages.map(p => `[Page ${p.pageNumber}]\n${p.content}`).join("\n\n");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch("/api/files/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          filename,
          textContent: fullDocText,
          action: actionType,
          question: customQ || customQuestion,
          page: currentPage,
          language: selectedLanguage === "te" ? "Telugu" : selectedLanguage === "hi" ? "Hindi" : "English"
        })
      });

      const raw = await res.text();
      let data: any = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }

      if (!res.ok || !data?.analysis) {
        setAnalysisResult(`Error: ${data?.message || data?.error || "Document analysis failed. Please try again."}`);
        return;
      }

      setAnalysisResult(data.analysis);
    } catch (e: any) {
      console.error(e);
      setAnalysisResult(
        e?.name === "AbortError"
          ? "Error: Document analysis timed out. Please try again."
          : "Error: Unable to analyze document right now. Please try again."
      );
    } finally {
      clearTimeout(timer);
      setLoadingAnalysis(false);
    }
  };

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseInt(pageJumpInput, 10);
    if (!isNaN(target) && target >= 1 && target <= totalPages) {
      setCurrentPage(target);
    } else {
      setPageJumpInput(currentPage.toString());
    }
  };

  const handleRemovePDF = () => {
    setFilename("");
    setFileSize("");
    setPages([]);
    setCurrentPage(1);
    setAnalysisResult("");
    setSearchTerm("");
    setProcessStatus('idle');
    setStatusMessage("");
  };

  const handleCopy = () => {
    if (!analysisResult) return;
    navigator.clipboard.writeText(analysisResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!analysisResult) return;
    const content = `Omni AI Academic Study Suite\nDocument: ${filename}\nPage Reference: Page ${currentPage} of ${totalPages}\nMode: ${activeTab.toUpperCase()}\nTimestamp: ${new Date().toLocaleString()}\n\n${analysisResult}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Omni_Notes_${filename.replace(/\.[^/.]+$/, "")}_${activeTab}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    fetch("/api/downloads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `Study Pack: ${filename} (${activeTab})`,
        type: "pdf",
        size: `${Math.max(1, Math.round(content.length / 1024))} KB`
      })
    }).catch(e => console.error(e));
  };

  const handleSaveToFolder = async (folderName: string) => {
    try {
      const token = localStorage.getItem("search_token");
      await fetch("/api/bookmarks", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          title: `${filename} - ${activeTab.toUpperCase()} Study Pack`,
          url: `omni://pdf/${encodeURIComponent(filename)}#${activeTab}`,
          type: "document",
          snippet: analysisResult.slice(0, 180) + "..."
        })
      });
      setSavedFolder(folderName);
      setTimeout(() => setSavedFolder(null), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const activePageObj = pages.length > 0 ? (pages.find(p => p.pageNumber === currentPage) || pages[0]) : { pageNumber: 1, content: "" };

  // Highlight search terms in page text
  const renderHighlightedPageText = (text: string) => {
    if (!searchTerm.trim()) return text;
    const parts = text.split(new RegExp(`(${searchTerm.trim()})`, "gi"));
    return parts.map((part, i) => {
      if (part.toLowerCase() === searchTerm.trim().toLowerCase()) {
        return (
          <mark 
            key={i} 
            className="bg-amber-400/80 text-black font-semibold rounded-xs px-0.5 shadow-xs"
          >
            {part}
          </mark>
        );
      }
      return part;
    });
  };

  const toolsTabs = [
    { id: 'summarize', label: 'Summarize PDF', icon: '📋' },
    { id: 'explain', label: 'Explain PDF', icon: '💡' },
    { id: 'ask', label: 'Ask PDF', icon: '💬' },
    { id: 'notes', label: 'Generate Notes', icon: '📓' },
    { id: 'important-questions', label: 'Important Questions', icon: '🎯' },
    { id: '2-mark', label: '2-Mark Q&A', icon: '📝' },
    { id: '5-mark', label: '5-Mark Answers', icon: '📘' },
    { id: '10-mark', label: '10-Mark Essays', icon: '🎓' },
    { id: 'mcq', label: 'Practice MCQs', icon: '🧩' },
    { id: 'flashcards', label: 'Flashcards', icon: '⚡' },
    { id: 'translate', label: 'Translate PDF', icon: '🌐' },
    { id: 'study-plan', label: 'Exam Revision Plan', icon: '📅' }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" id="student-pdf-reader-workspace">
      
      {/* ================= WORKSPACE HEADER ================= */}
      <div className="mb-5 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/60">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 mb-1.5">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Academic Syllabus & PDF Workspace</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white">PDF Reader & Student Helper</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload your document or notes to inspect pages, search text, and extract university-level answers.
          </p>
        </div>

        {/* Upload Action */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md shadow-rose-500/20 transition-all">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload PDF</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Asynchronous Pipeline Progress Banner */}
      {processStatus !== 'ready' && processStatus !== 'idle' && (
        <div className="mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs text-rose-300 animate-pulse">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-rose-400" />
            <span className="font-semibold">{statusMessage}</span>
          </div>
          <div className="flex items-center gap-2 text-[10px] uppercase font-mono tracking-wider text-rose-400/80">
            <span className={processStatus === 'uploading' ? 'text-white font-bold' : ''}>1. Upload</span>
            <span>→</span>
            <span className={processStatus === 'processing' ? 'text-white font-bold' : ''}>2. Process</span>
            <span>→</span>
            <span className={processStatus === 'extracting' ? 'text-white font-bold' : ''}>3. Extract</span>
            <span>→</span>
            <span className={processStatus === 'analyzing' ? 'text-white font-bold' : ''}>4. Analyze</span>
          </div>
        </div>
      )}

      {/* ================= WORKSPACE TOOLBAR ================= */}
      {pages.length > 0 && (
        <div className={`p-3 rounded-2xl border mb-4 flex flex-wrap items-center justify-between gap-3 ${
          isDark ? "bg-[#05091a]/90 border-slate-800" : "bg-white border-slate-200 shadow-sm"
        }`}>
          {/* Left: File Metadata & Remove */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-slate-100 truncate max-w-xs sm:max-w-md" title={filename}>
                {filename}
              </h3>
              <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                <span>{fileSize}</span>
                <span>•</span>
                <span className="text-rose-400 font-bold">Page {currentPage} of {totalPages}</span>
              </div>
            </div>
            <button
              onClick={handleRemovePDF}
              className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors ml-1 cursor-pointer"
              title="Remove PDF"
              id="btn-remove-pdf"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Center: Search inside PDF */}
          <div className="flex items-center gap-1.5 bg-slate-950/80 border border-slate-800 rounded-xl px-2.5 py-1">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search in PDF..."
              className="w-28 sm:w-36 bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-500"
            />
            {searchTerm && (
              <span className="text-[10px] text-cyan-400 font-mono font-bold px-1.5 py-0.5 rounded bg-cyan-500/10">
                {searchMatches.length} matches
              </span>
            )}
            {searchMatches.length > 0 && (
              <button
                onClick={handleNextSearchMatch}
                className="text-[10px] text-cyan-400 hover:underline cursor-pointer font-bold px-1"
                title="Jump to next match"
              >
                Next →
              </button>
            )}
          </div>

          {/* Right: Zoom & Navigation Controls */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoomLevel(prev => Math.max(prev - 15, 60))}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              title="Zoom Out"
              id="btn-zoom-out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            
            <span className="text-xs font-mono font-bold text-slate-300 w-12 text-center select-none">
              {zoomLevel}%
            </span>

            <button
              onClick={() => setZoomLevel(prev => Math.min(prev + 15, 180))}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              title="Zoom In"
              id="btn-zoom-in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setZoomLevel(100)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              title="Reset Zoom"
              id="btn-zoom-reset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-slate-800 mx-1" />

            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
              title="Previous Page"
              id="btn-prev-page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <form onSubmit={handlePageJump} className="flex items-center">
              <input
                type="text"
                value={pageJumpInput}
                onChange={(e) => setPageJumpInput(e.target.value)}
                className="w-8 py-0.5 text-center bg-slate-950 border border-slate-800 rounded-md text-xs font-bold text-slate-200 outline-none focus:border-rose-500"
                title="Jump to page"
              />
              <span className="text-xs text-slate-500 ml-1 font-mono">/ {totalPages}</span>
            </form>

            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
              title="Next Page"
              id="btn-next-page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= MAIN SPLIT VIEWPORT ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[580px]">
        
        {/* LEFT COLUMN (6 cols): PDF PREVIEW STAGE */}
        <div className="lg:col-span-6 flex flex-col">
          <div 
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileUpload(f);
            }}
            className={`flex-1 rounded-2xl border p-5 flex flex-col relative overflow-hidden transition-all select-text ${
              isDragging
                ? "border-rose-500 bg-rose-500/10 ring-2 ring-rose-500/30"
                : isDark 
                  ? "bg-[#030712]/95 border-slate-800/90 shadow-2xl" 
                  : "bg-slate-50 border-slate-200 shadow-sm"
            }`}
            id="pdf-document-viewer-panel"
          >
            {pages.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 my-auto">
                <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-4">
                  <FileText className="w-8 h-8" />
                </div>
                <h3 className="font-display font-bold text-lg text-white">No Document Loaded</h3>
                <p className="text-xs text-slate-400 mt-2 max-w-sm leading-relaxed">
                  Drag & drop your PDF, syllabus, or lecture notes here, or click below to select a file.
                </p>
                <label className="mt-5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-rose-500/25 transition-all">
                  <Upload className="w-4 h-4" />
                  <span>Choose PDF Document</span>
                  <input
                    type="file"
                    accept=".pdf,.txt,.docx"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f);
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <>
                {/* Top Sheet Header Simulation */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/60 text-[11px] text-slate-500 font-mono">
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-rose-400" />
                    <span>PAGE SHEET #{activePageObj.pageNumber}</span>
                  </span>
                  <span>{Math.round(activePageObj.content.length)} characters</span>
                </div>

                {/* Document Page Content Paper with Zoom scale */}
                <div className="flex-1 overflow-y-auto pr-1">
                  <div 
                    className="transition-transform origin-top-left"
                    style={{ transform: `scale(${zoomLevel / 100})`, width: `${100 / (zoomLevel / 100)}%` }}
                  >
                    <div className={`p-5 rounded-xl border text-left font-sans text-xs leading-relaxed whitespace-pre-wrap ${
                      isDark 
                        ? "bg-[#060b1e] border-slate-800/80 text-slate-200 shadow-inner" 
                        : "bg-white border-slate-200 text-slate-800 shadow-md"
                    }`}>
                      {renderHighlightedPageText(activePageObj.content)}
                    </div>
                  </div>
                </div>

                {/* Bottom Page Thumbnails / Jump Bar */}
                <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                    {pages.map((p) => (
                      <button
                        key={p.pageNumber}
                        onClick={() => setCurrentPage(p.pageNumber)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shrink-0 ${
                          p.pageNumber === currentPage
                            ? "bg-rose-600 text-white shadow-sm"
                            : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
                        }`}
                      >
                        Pg {p.pageNumber}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono shrink-0 pl-2">
                    Click page to view
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (6 cols): AI ACADEMIC & STUDY SUITE */}
        <div className="lg:col-span-6 flex flex-col">
          <div className={`flex-1 rounded-2xl border p-5 flex flex-col ${
            isDark ? "bg-[#05091a]/90 border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`} id="ai-study-assistant-panel">
            
            {/* Action Tools Carousel / Grid */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  AI Study Tools
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">Output Language:</span>
                  <select
                    value={selectedLanguage}
                    onChange={(e) => {
                      setSelectedLanguage(e.target.value);
                      handleRunAnalysis(activeTab);
                    }}
                    className={`text-[11px] font-bold py-1 px-2 rounded-lg border outline-none cursor-pointer ${
                      isDark ? "bg-slate-900 border-slate-700 text-slate-200" : "bg-slate-100 border-slate-300 text-slate-800"
                    }`}
                  >
                    <option value="en">English</option>
                    <option value="te">తెలుగు (Telugu)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </select>
                </div>
              </div>

              {/* Tools Pills */}
              <div className="flex flex-wrap gap-1.5">
                {toolsTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleRunAnalysis(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isActive
                          ? "bg-gradient-to-r from-rose-600 to-pink-600 text-white font-bold shadow-md shadow-rose-500/20"
                          : isDark
                            ? "bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                      }`}
                      id={`btn-tool-tab-${tab.id}`}
                    >
                      <span>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Ask PDF Input Bar */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (customQuestion.trim()) {
                  handleRunAnalysis('ask', customQuestion);
                }
              }}
              className="mb-4"
            >
              <div className={`flex items-center gap-2 p-1.5 rounded-xl border transition-all ${
                isDark ? "bg-slate-950 border-slate-800 focus-within:border-rose-500" : "bg-slate-50 border-slate-300 focus-within:border-rose-500"
              }`}>
                <MessageSquare className="w-4 h-4 text-rose-400 ml-2 shrink-0" />
                <input
                  type="text"
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  placeholder={filename ? `Ask a question about ${filename} (page ${currentPage})...` : "Ask a question about your document..."}
                  className="flex-1 bg-transparent border-none outline-none text-xs text-slate-200 placeholder:text-slate-500 py-1"
                  id="input-ask-pdf"
                />
                <button
                  type="submit"
                  disabled={loadingAnalysis || !customQuestion.trim()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer shadow-sm"
                  id="btn-submit-ask-pdf"
                >
                  Ask
                </button>
              </div>
            </form>

            {/* Generated AI Content Results Viewport */}
            <div className={`flex-1 overflow-y-auto p-4 rounded-xl border relative ${
              isDark ? "bg-[#030617] border-slate-800/80 text-slate-200" : "bg-slate-50 border-slate-200 text-slate-800"
            }`}>
              {loadingAnalysis ? (
                <div className="h-full flex items-center justify-center py-16">
                  <OmniSpiralLoader theme={theme} />
                </div>
              ) : analysisResult ? (
                <div className="space-y-3 text-left text-xs leading-relaxed whitespace-pre-wrap">
                  {analysisResult}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center py-16 text-center text-slate-500">
                  <GraduationCap className="w-10 h-10 opacity-30 mb-2" />
                  <p className="text-xs">Select any study tool above to extract university-ready answers.</p>
                </div>
              )}
            </div>

            {/* Results Action Bar: Copy, Download Notes, Save to Folder */}
            {analysisResult && (
              <div className="mt-3 pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-300 hover:bg-slate-100 text-slate-700"
                    }`}
                    title="Copy to clipboard"
                    id="btn-copy-pdf-notes"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? "Copied!" : "Copy Notes"}</span>
                  </button>

                  <button
                    onClick={handleDownload}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-300 hover:bg-slate-100 text-slate-700"
                    }`}
                    title="Download notes as TXT"
                    id="btn-download-pdf-notes"
                  >
                    <Download className="w-3.5 h-3.5 text-rose-400" />
                    <span>Download Notes</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleSaveToFolder("Study Workspaces")}
                    className={`py-1.5 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      savedFolder ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400" : isDark ? "border-slate-800 hover:bg-slate-800 text-slate-300" : "border-slate-300 hover:bg-slate-100 text-slate-700"
                    }`}
                    title="Save to Workspace Folder"
                    id="btn-save-pdf-to-folder"
                  >
                    <Bookmark className="w-3.5 h-3.5 text-pink-400" />
                    <span>{savedFolder ? "Saved to Workspace!" : "Save to Folder"}</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
