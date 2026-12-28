import React, { useState, useEffect } from "react";
import { 
  Bookmark, Search, Copy, Check, Trash2, FolderPlus, Download, 
  ExternalLink, Sparkles, FileText, Globe, Film, Image as ImageIcon, 
  MessageSquare, ChevronRight, Folder
} from "lucide-react";
import { BookmarkItem, FolderItem, AppView } from "../types";
import OmniLogo from "./OmniLogo";

interface SavedViewProps {
  theme: 'light' | 'dark';
  onNavigate: (view: AppView, params?: any) => void;
  onSelectSearch?: (q: string, mode: 'web' | 'ai') => void;
}

type SavedCategory = 'all' | 'searches' | 'ai-answers' | 'translations' | 'pdfs' | 'images' | 'cinematic';

export default function SavedView({ theme, onNavigate, onSelectSearch }: SavedViewProps) {
  const isDark = theme === "dark";
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<SavedCategory>('all');
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [movingItemId, setMovingItemId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSavedItems = () => {
    setLoading(true);
    const token = localStorage.getItem("search_token");
    fetch("/api/bookmarks", {
      headers: token ? { "Authorization": `Bearer ${token}` } : {}
    })
      .then(async res => (res.ok ? res.json() : []))
      .then(data => {
        if (Array.isArray(data)) {
          setItems(data);
        }
        setLoading(false);
      })
      .catch(e => {
        console.error(e);
        setLoading(false);
      });
  };

  const loadFolders = () => {
    fetch("/api/folders")
      .then(async res => (res.ok ? res.json() : []))
      .then(data => {
        if (Array.isArray(data)) {
          const seen = new Set<string>();
          const deduped: FolderItem[] = [];
          data.forEach((f: FolderItem) => {
            const norm = (f.name || "").trim().toLowerCase();
            if (!seen.has(norm)) {
              seen.add(norm);
              deduped.push(f);
            }
          });
          setFolders(deduped);
        }
      })
      .catch(e => console.error(e));
  };

  useEffect(() => {
    loadSavedItems();
    loadFolders();
  }, []);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string) => {
    const token = localStorage.getItem("search_token");
    try {
      const res = await fetch(`/api/bookmarks/${id}`, {
        method: "DELETE",
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
      });
      if (res.ok) {
        setItems(prev => prev.filter(item => item.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMoveToFolder = async (itemId: string, folderId: string) => {
    const token = localStorage.getItem("search_token");
    try {
      const res = await fetch(`/api/bookmarks/${itemId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ folderId })
      });
      if (res.ok) {
        setItems(prev => prev.map(item => item.id === itemId ? { ...item, folderId } : item));
        setMovingItemId(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDownload = (item: BookmarkItem) => {
    const content = `OMNI SAVED ITEM EXPORT\nTitle: ${item.title}\nType: ${item.type || 'Bookmark'}\nSaved Date: ${new Date(item.savedAt).toLocaleString()}\n\nContent / Notes:\n${item.snippet || item.query || item.url || ''}\n\nURL: ${item.url}`;
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `omni-saved-${item.id.slice(0, 8)}.txt`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);

    // Track in global downloads
    const token = localStorage.getItem("search_token");
    fetch("/api/downloads", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        title: `Saved Item: ${item.title}`,
        type: "document",
        format: "TXT",
        size: "12 KB",
        url: "#"
      })
    }).catch(e => console.error(e));
  };

  const handleOpenItem = (item: BookmarkItem) => {
    const t = (item.type || "").toLowerCase();
    if (t.includes("translat")) {
      onNavigate("translator");
    } else if (t.includes("pdf") || t.includes("study")) {
      onNavigate("pdf-reader");
    } else if (t.includes("cinematic")) {
      onNavigate("cinematic-studio");
    } else if (t.includes("image")) {
      onNavigate("image-generator");
    } else if (t.includes("chat") || t.includes("ai")) {
      onNavigate("ai-mode");
    } else if (item.query && onSelectSearch) {
      onSelectSearch(item.query, 'web');
    } else if (item.url && item.url !== "#") {
      try {
        const parsed = new URL(item.url, window.location.origin);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          const anchor = document.createElement("a");
          anchor.href = parsed.href;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          document.body.appendChild(anchor);
          anchor.click();
          document.body.removeChild(anchor);
        }
      } catch {
        // Ignore malformed URLs
      }
    }
  };

  // Filter items by category and search query
  const filteredItems = items.filter(item => {
    const t = (item.type || "").toLowerCase();
    let matchesCategory = true;
    if (selectedCategory === 'searches') matchesCategory = t.includes("search");
    else if (selectedCategory === 'ai-answers') matchesCategory = t.includes("ai") || t.includes("chat") || t.includes("answer");
    else if (selectedCategory === 'translations') matchesCategory = t.includes("translat");
    else if (selectedCategory === 'pdfs') matchesCategory = t.includes("pdf") || t.includes("study") || t.includes("syllabus");
    else if (selectedCategory === 'images') matchesCategory = t.includes("image");
    else if (selectedCategory === 'cinematic') matchesCategory = t.includes("cinematic");

    if (!matchesCategory) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (item.title || "").toLowerCase().includes(q) || (item.snippet || "").toLowerCase().includes(q) || (item.query || "").toLowerCase().includes(q);
  });

  const categories: { id: SavedCategory; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: 'All Items', icon: Bookmark },
    { id: 'searches', label: 'Searches', icon: Search },
    { id: 'ai-answers', label: 'AI Answers', icon: Sparkles },
    { id: 'translations', label: 'Translations', icon: Globe },
    { id: 'pdfs', label: 'PDF Notes', icon: FileText },
    { id: 'images', label: 'Images', icon: ImageIcon },
    { id: 'cinematic', label: 'Cinematic', icon: Film },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="saved-workspace-view">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[var(--omni-accent)]/35">
        <div className="flex items-center gap-3">
          <OmniLogo size={36} theme={theme} />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 mb-1">
              <Bookmark className="w-3 h-3 omni-accent-text" />
              <span>Personal Knowledge Vault</span>
            </div>
            <h1 className="text-2xl font-medium font-display text-light-on-surface dark:text-dark-on-surface">Saved Answers & Notes</h1>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Access bookmarked answers, saved translations, academic summaries, and generated studio assets.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Search inside saved items */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search saved items..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-[var(--omni-accent)]/35 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
        {categories.map(cat => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-all border ${
                isSelected
                  ? "bg-[var(--omni-accent-soft)] border-[var(--omni-accent)]/35 omni-accent-text "
                  : "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isSelected ? "omni-accent-text" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`} />
              <span>{cat.label}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${isSelected ? "bg-[var(--omni-accent-soft)] omni-accent-text" : "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant"}`}>
                {cat.id === 'all' ? items.length : items.filter(item => (item.type || "").toLowerCase().includes(cat.id.replace('s', ''))).length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Items List Viewport */}
      {loading ? (
        <div className="py-12 text-center">
          <div className="w-8 h-8 border-2 border-[var(--omni-accent)]/35 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Loading saved items...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant my-8">
          <div className="w-14 h-14 rounded-2xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 flex items-center justify-center mx-auto mb-4">
            <Bookmark className="w-6 h-6 omni-accent-text" />
          </div>
          <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface mb-1">No Saved Items Found</h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md mx-auto mb-6">
            {searchQuery 
              ? `No saved items match "${searchQuery}". Try a different keyword.` 
              : "Click the bookmark icon on any search result, AI answer, or translation to store it securely in your personal vault."
            }
          </p>
          <button
            onClick={() => onNavigate("home")}
            className="px-4 py-2 rounded-xl omni-accent-bg hover:opacity-90 font-bold text-xs cursor-pointer inline-flex items-center gap-2"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Search & Discover</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map(item => {
            const folderObj = folders.find(f => f.id === item.folderId);
            return (
              <div 
                key={item.id}
                className="p-4 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-[var(--omni-accent)]/35 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                      {item.type || "Bookmark"}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono">
                      {new Date(item.savedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface group-hover:omni-accent-text transition-colors line-clamp-2 mb-1.5">
                    {item.title}
                  </h3>

                  {item.snippet && (
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-3 mb-3 leading-relaxed">
                      {item.snippet}
                    </p>
                  )}

                  {folderObj && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                      <Folder className="w-3 h-3 omni-accent-text" />
                      <span>{folderObj.name}</span>
                    </div>
                  )}
                </div>

                {/* Card Actions Toolbar */}
                <div className="pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-2">
                  <button
                    onClick={() => handleOpenItem(item)}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--omni-accent-soft)] hover:bg-[var(--omni-accent-soft)] omni-accent-text text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Open</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleCopy(item.id, item.snippet || item.title)}
                      className="p-1.5 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer transition-colors"
                      title="Copy to Clipboard"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      onClick={() => handleDownload(item)}
                      className="p-1.5 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer transition-colors"
                      title="Download text export"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    {/* Move to Folder dropdown toggle */}
                    <div className="relative">
                      <button
                        onClick={() => setMovingItemId(movingItemId === item.id ? null : item.id)}
                        className="p-1.5 rounded-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text cursor-pointer transition-colors"
                        title="Move to Folder"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                      </button>

                      {movingItemId === item.id && (
                        <div className="absolute right-0 bottom-full mb-2 w-48 rounded-xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95">
                          <div className="text-[10px] uppercase font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant px-2 py-1 mb-1">
                            Move to Folder:
                          </div>
                          <div className="max-h-36 overflow-y-auto space-y-1">
                            {folders.map(f => (
                              <button
                                key={f.id}
                                onClick={() => handleMoveToFolder(item.id, f.id)}
                                className="w-full text-left px-2 py-1 rounded text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high hover:omni-accent-text flex items-center gap-1.5 cursor-pointer truncate"
                              >
                                <Folder className="w-3 h-3 omni-accent-text shrink-0" />
                                <span className="truncate">{f.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-red-400 cursor-pointer transition-colors"
                      title="Remove from Saved"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
