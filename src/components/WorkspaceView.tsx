import React, { useState, useEffect } from "react";
import {
  Layers,
  Folder,
  Clock,
  Bookmark,
  FileText,
  Search,
  ChevronRight,
  ExternalLink,
  ArrowRight,
  Sparkles,
  RefreshCw,
  FolderPlus,
  MessageSquare,
  Image as ImageIcon,
  UploadCloud,
  Download,
  Terminal,
  Film,
  Globe,
  BookOpen,
  Edit3,
  Check
} from "lucide-react";
import { AppView } from "../types";

interface WorkspaceViewProps {
  theme: "light" | "dark";
  onNavigate: (view: AppView) => void;
  onSelectSearch?: (query: string, mode: "web" | "ai") => void;
}

type WorkspaceTab = "folders" | "recent" | "saved" | "files" | "history";

// 10 System Folders requested
const SYSTEM_FOLDERS = [
  { id: "f-searches", name: "My Searches", desc: "Saved web searches and live queries", icon: Search, color: "text-[#00D9FF]", border: "hover:border-[#00D9FF]/50", bg: "from-[#00D9FF]/15 to-[#2563FF]/10" },
  { id: "f-aichats", name: "AI Chats", desc: "Multimodal Gemini dialogues and coding threads", icon: MessageSquare, color: "text-[#7C3CFF]", border: "hover:border-[#7C3CFF]/50", bg: "from-[#7C3CFF]/15 to-[#E83EFF]/10" },
  { id: "f-study", name: "Study Materials", desc: "Lecture notes, flashcards, and exam revisions", icon: BookOpen, color: "omni-accent-text", border: "hover:border-[var(--omni-accent)]/35", bg: "from-[#2563FF]/15 to-[#00D9FF]/10" },
  { id: "f-pdfs", name: "PDFs", desc: "Scholarly documents, whitepapers, and textbooks", icon: FileText, color: "omni-accent-text", border: "hover:border-[var(--omni-accent)]/50", bg: "from-[#FF4FD8]/15 to-[#FF7A00]/10" },
  { id: "f-images", name: "Images", desc: "Synthesized artwork, prompt generations, and assets", icon: ImageIcon, color: "omni-accent-text", border: "hover:border-[var(--omni-accent)]/50", bg: "from-[#E83EFF]/15 to-[#7C3CFF]/10" },
  { id: "f-translations", name: "Translations", desc: "Multilingual dialect analyses and transcripts", icon: Globe, color: "text-[#00D9FF]", border: "hover:border-[#00D9FF]/50", bg: "from-[#00D9FF]/15 to-[#7C3CFF]/10" },
  { id: "f-cinematic", name: "Cinematic Images", desc: "Hollywood aspect ratio compositions and renders", icon: Film, color: "text-[#FF7A00]", border: "hover:border-[#FF7A00]/50", bg: "from-[#FF7A00]/15 to-[#E83EFF]/10" },
  { id: "f-projects", name: "Projects", desc: "Active research initiatives and software specs", icon: Folder, color: "omni-accent-text", border: "hover:border-[var(--omni-accent)]/35", bg: "from-[#2563FF]/15 to-[#7C3CFF]/10" },
  { id: "f-saved", name: "Saved Answers", desc: "Curated AI answers, quotes, and research bookmarks", icon: Bookmark, color: "text-[#00D9FF]", border: "hover:border-[#00D9FF]/50", bg: "from-[#00D9FF]/15 to-[#2563FF]/10" },
  { id: "f-notes", name: "Notes", desc: "Scratchpad ideas, code snippets, and memoranda", icon: Edit3, color: "text-[#7C3CFF]", border: "hover:border-[#7C3CFF]/50", bg: "from-[#7C3CFF]/15 to-[#FF4FD8]/10" },
];

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  theme,
  onNavigate,
  onSelectSearch
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("folders");
  const [folders, setFolders] = useState<any[]>([]);
  const [recentSearches, setRecentSearches] = useState<any[]>([]);
  const [savedArticles, setSavedArticles] = useState<any[]>([]);
  const [pdfStudies, setPdfStudies] = useState<any[]>([]);
  const [aiChats, setAiChats] = useState<any[]>([]);
  const [generatedImages, setGeneratedImages] = useState<any[]>([]);
  const [downloads, setDownloads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWorkspaceData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("search_token") || localStorage.getItem("aether_auth_token");
      const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      // 1. Fetch Folders
      const foldersRes = await fetch("/api/folders", { headers: authHeaders });
      if (foldersRes.ok) {
        const foldersData = await foldersRes.json();
        const seenNames = new Set<string>();
        const uniqueFolders: any[] = [];
        (foldersData || []).forEach((f: any) => {
          const norm = (f.name || "").trim().toLowerCase();
          if (!seenNames.has(norm)) {
            seenNames.add(norm);
            uniqueFolders.push(f);
          }
        });
        setFolders(uniqueFolders);
      }

      // 2. Fetch Recent Searches
      const historyRes = await fetch("/api/history", { headers: authHeaders });
      if (historyRes.ok) {
        const historyData = await historyRes.json();
        const seenQueries = new Set<string>();
        const uniqueHistory: any[] = [];
        (historyData || []).forEach((h: any) => {
          const norm = (h.query || "").trim().toLowerCase();
          if (!seenQueries.has(norm) && norm) {
            seenQueries.add(norm);
            uniqueHistory.push(h);
          }
        });
        setRecentSearches(uniqueHistory.slice(0, 20));
      }

      // 3. Fetch Saved Articles & Answers
      const savedRes = await fetch("/api/bookmarks", { headers: authHeaders });
      if (savedRes.ok) {
        const savedData = await savedRes.json();
        const seenSaved = new Set<string>();
        const uniqueSaved: any[] = [];
        (savedData || []).forEach((s: any) => {
          const key = `${(s.title || "").trim().toLowerCase()}::${(s.url || "").trim()}`;
          if (!seenSaved.has(key)) {
            seenSaved.add(key);
            uniqueSaved.push(s);
          }
        });
        setSavedArticles(uniqueSaved);
      }

      // 4. Fetch PDF Studies
      const pdfsRes = await fetch("/api/folders/f-pdfs/items", { headers: authHeaders });
      if (pdfsRes.ok) {
        const pdfsData = await pdfsRes.json();
        setPdfStudies(pdfsData.items || []);
      }

      // 5. Fetch AI Chats
      const chatsRes = await fetch("/api/folders/f-aichats/items", { headers: authHeaders });
      if (chatsRes.ok) {
        const chatsData = await chatsRes.json();
        setAiChats(chatsData.items || []);
      }

      // 6. Fetch Generated Images
      const imagesRes = await fetch("/api/folders/f-images/items", { headers: authHeaders });
      if (imagesRes.ok) {
        const imagesData = await imagesRes.json();
        setGeneratedImages(imagesData.items || []);
      }

      // 7. Downloads
      const downloadsRes = await fetch("/api/downloads", { headers: authHeaders });
      if (downloadsRes.ok) {
        const downloadsData = await downloadsRes.json();
        setDownloads(downloadsData.items || downloadsData || []);
      }
    } catch (err) {
      console.error("Failed to load workspace data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
  }, []);

  const getFolderItemCount = (folderId: string, folderName: string) => {
    const existing = folders.find(
      (f) => f.id === folderId || f.name.toLowerCase() === folderName.toLowerCase()
    );
    if (existing && existing.itemCount !== undefined) return existing.itemCount;
    if (folderId === "f-searches") return recentSearches.length;
    if (folderId === "f-aichats") return aiChats.length;
    if (folderId === "f-pdfs") return pdfStudies.length;
    if (folderId === "f-images") return generatedImages.length;
    if (folderId === "f-saved") return savedArticles.length;
    return 0;
  };

  // The 5 Tabs requested: Folders, Recent, Saved, Files, History
  const tabs = [
    { id: "folders" as WorkspaceTab, label: "Folders", icon: Folder, count: 10 },
    { id: "recent" as WorkspaceTab, label: "Recent", icon: Clock, count: recentSearches.length },
    { id: "saved" as WorkspaceTab, label: "Saved", icon: Bookmark, count: savedArticles.length },
    { id: "files" as WorkspaceTab, label: "Files", icon: FileText, count: pdfStudies.length + generatedImages.length },
    { id: "history" as WorkspaceTab, label: "History", icon: Search, count: recentSearches.length }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-in fade-in duration-200">
      {/* Workspace Cosmic Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[var(--omni-accent)]/35">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 omni-accent-text ">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-light-on-surface dark:text-dark-on-surface font-display">
                  Workspace
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                  OMNI Personal Storage
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-xl">
                Dedicated personal repository for searches, AI chats, study materials, PDFs, and generated assets.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchWorkspaceData}
            className="p-2.5 rounded-xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text hover:border-[var(--omni-accent)]/35 transition-all cursor-pointer shadow-sm"
            title="Refresh workspace"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin omni-accent-text" : ""}`} />
          </button>
          <button
            onClick={() => onNavigate("folders")}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[var(--omni-accent)] via-[var(--omni-accent)] to-[var(--omni-accent-hover)] hover:from-[var(--omni-accent)] hover:to-[var(--omni-accent-hover)] text-white text-xs font-semibold flex items-center gap-2  transition-all cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Open Folder Manager</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Navigation: Folders, Recent, Saved, Files, History */}
      <div className="flex items-center gap-2 overflow-x-auto py-4 border-b border-[var(--omni-accent)]/35 no-scrollbar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-[var(--omni-accent)]/20 via-[var(--omni-accent)] to-[var(--omni-accent-hover)]/25 omni-accent-text border border-[var(--omni-accent)]/35 "
                  : "bg-white dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface border border-[var(--omni-accent)]/35 hover:border-[var(--omni-accent)]/35"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? "omni-accent-text" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`} />
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold ${
                isActive ? "bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Content Panels */}
      <div className="py-6">
        
        {/* ================= 1. FOLDERS TAB (10 REAL FOLDERS) ================= */}
        {activeTab === "folders" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-display">
                  <Folder className="w-4 h-4 omni-accent-text" />
                  <span>My Workspace Folders (10)</span>
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Organized cloud containers categorizing your personal searches, chats, documents, and creations.
                </p>
              </div>
              <button
                onClick={() => onNavigate("folders")}
                className="text-xs font-semibold omni-accent-text hover:omni-accent-text flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Manage Folders</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
              {SYSTEM_FOLDERS.map((folder) => {
                const FolderIcon = folder.icon;
                const count = getFolderItemCount(folder.id, folder.name);

                return (
                  <div
                    key={folder.id}
                    onClick={() => onNavigate("folders")}
                    className={`p-4 rounded-2xl bg-white dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high border border-[var(--omni-accent)]/35 ${folder.border} transition-all cursor-pointer group flex flex-col justify-between shadow-sm  min-h-[140px]`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className={`p-2.5 rounded-xl bg-gradient-to-br ${folder.bg} border border-white/5`}>
                          <FolderIcon className={`w-4 h-4 ${folder.color}`} />
                        </div>
                        <span className="text-[11px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:omni-accent-text transition-colors">
                          {count} {count === 1 ? "item" : "items"}
                        </span>
                      </div>
                      <h3 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface group-hover:text-light-on-surface dark:hover:text-dark-on-surface mt-3 line-clamp-1 transition-colors">
                        {folder.name}
                      </h3>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 line-clamp-2 leading-relaxed">
                        {folder.desc}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--omni-accent)]/35 flex items-center justify-between mt-2">
                      <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-light-on-surface-variant dark:hover:text-dark-on-surface-variant">
                        Open Folder
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:omni-accent-text transition-colors" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= 2. RECENT TAB ================= */}
        {activeTab === "recent" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-display">
                  <Clock className="w-4 h-4 text-[#00D9FF]" />
                  <span>Recent Activity & Searches ({recentSearches.length})</span>
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Your most recent search queries and workspace interactions.
                </p>
              </div>
            </div>

            {recentSearches.length === 0 && !loading ? (
              <div className="p-12 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-center">
                <Search className="w-10 h-10 text-light-on-surface-variant dark:text-dark-on-surface-variant mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">No recent activity</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">Queries you execute will automatically be recorded here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {recentSearches.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onSelectSearch?.(item.query, item.mode || "web")}
                    className="p-3.5 rounded-xl bg-white dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high border border-[var(--omni-accent)]/35 hover:border-[#00D9FF]/40 transition-all flex items-center justify-between group cursor-pointer shadow-sm "
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <Search className="w-3.5 h-3.5 omni-accent-text group-hover:omni-accent-text shrink-0" />
                      <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:text-light-on-surface dark:hover:text-dark-on-surface truncate">
                        {item.query}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:omni-accent-text opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= 3. SAVED TAB ================= */}
        {activeTab === "saved" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-display">
                  <Bookmark className="w-4 h-4 omni-accent-text" />
                  <span>Saved Answers & Bookmarks ({savedArticles.length})</span>
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Answers, articles, and citations you have saved for future reference.
                </p>
              </div>
            </div>

            {savedArticles.length === 0 && !loading ? (
              <div className="p-12 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-center">
                <Bookmark className="w-10 h-10 text-light-on-surface-variant dark:text-dark-on-surface-variant mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">No saved answers yet</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">Bookmark research answers from search results to collect them here.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {savedArticles.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-white dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high border border-[var(--omni-accent)]/35 hover:border-[var(--omni-accent)]/35 transition-all flex flex-col justify-between shadow-sm "
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 uppercase">
                          {item.type || "Saved"}
                        </span>
                        {item.savedAt && (
                          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {new Date(item.savedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface mt-2 line-clamp-2">
                        {item.title}
                      </h4>
                      {item.snippet && (
                        <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 line-clamp-2">
                          {item.snippet}
                        </p>
                      )}
                    </div>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 text-[11px] omni-accent-text hover:omni-accent-text flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span className="truncate">{item.url.replace(/^https?:\/\//, "")}</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= 4. FILES TAB ================= */}
        {activeTab === "files" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-display">
                <FileText className="w-4 h-4 omni-accent-text" />
                <span>Files & Generated Assets ({pdfStudies.length + generatedImages.length})</span>
              </h2>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                PDF documents, textbooks, and AI-synthesized imagery.
              </p>
            </div>

            {/* PDFs Section */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 omni-accent-text" />
                <span>PDF Documents ({pdfStudies.length})</span>
              </h3>
              {pdfStudies.length === 0 ? (
                <div className="p-6 rounded-xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-center">
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">No PDF files uploaded yet. Use PDF Reader to analyze documents.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {pdfStudies.map((file) => (
                    <div
                      key={file.id}
                      onClick={() => onNavigate("pdf-reader")}
                      className="p-3.5 rounded-xl bg-white dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high border border-[var(--omni-accent)]/35 hover:border-[var(--omni-accent)]/50 transition-all flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <FileText className="w-4 h-4 omni-accent-text shrink-0" />
                        <div className="truncate">
                          <p className="text-xs font-medium text-light-on-surface dark:text-dark-on-surface truncate">{file.title || "PDF Document"}</p>
                          <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{file.size || "Document"}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Generated Images Section */}
            <div className="space-y-3 pt-4 border-t border-[var(--omni-accent)]/35">
              <h3 className="text-xs font-bold uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-2">
                <ImageIcon className="w-3.5 h-3.5 omni-accent-text" />
                <span>Generated Artwork & Media ({generatedImages.length})</span>
              </h3>
              {generatedImages.length === 0 ? (
                <div className="p-6 rounded-xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-center">
                  <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">No generated images yet. Visit Image Generator or Cinematic Studio.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {generatedImages.map((img) => (
                    <div
                      key={img.id}
                      onClick={() => onNavigate("image-generator")}
                      className="aspect-square rounded-xl overflow-hidden border border-[var(--omni-accent)]/35 hover:border-[var(--omni-accent)]/50 transition-all relative group cursor-pointer"
                    >
                      {img.imageUrl ? (
                        <img src={img.imageUrl} alt={img.title || "Generated"} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="w-full h-full bg-white dark:bg-dark-surface-container flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2 flex items-end">
                        <p className="text-[10px] text-light-on-surface dark:text-dark-on-surface truncate font-medium">{img.title || "Asset"}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= 5. HISTORY TAB ================= */}
        {activeTab === "history" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2 font-display">
                  <Search className="w-4 h-4 omni-accent-text" />
                  <span>Search History ({recentSearches.length})</span>
                </h2>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Complete history of searches across Web and AI Modes.
                </p>
              </div>
              <button
                onClick={() => onNavigate("history")}
                className="text-xs font-semibold omni-accent-text hover:omni-accent-text flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Full History Console</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentSearches.length === 0 && !loading ? (
              <div className="p-12 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-center">
                <Search className="w-10 h-10 text-light-on-surface-variant dark:text-dark-on-surface-variant mx-auto mb-3" />
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Your search logs are empty.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentSearches.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => onSelectSearch?.(item.query, item.mode || "web")}
                    className="p-3.5 rounded-xl bg-white dark:bg-dark-surface-container hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high border border-[var(--omni-accent)]/35 hover:border-[var(--omni-accent)]/35 transition-all flex items-center justify-between group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        item.mode === "ai" ? "bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35" : "bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35"
                      }`}>
                        {item.mode || "web"}
                      </span>
                      <span className="text-xs text-light-on-surface dark:text-dark-on-surface group-hover:text-light-on-surface dark:hover:text-dark-on-surface truncate font-medium">
                        {item.query}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : "Recent"}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:omni-accent-text" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default WorkspaceView;
