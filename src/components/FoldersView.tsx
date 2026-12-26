import React, { useState, useEffect } from "react";
import { 
  Folder, FolderPlus, Trash2, Edit3, Plus, Search, 
  FileText, ExternalLink, Bookmark, Check, Sparkles, Image as ImageIcon,
  MessageSquare, Globe, BookOpen, MoreVertical, ArrowRightLeft, 
  Download, Filter, Film, Star, LayoutGrid, List, Clock, ChevronRight,
  Share2, ArrowUpDown, X, Copy, Eye, Save
} from "lucide-react";
import { FolderItem, AppView } from "../types";
import OmniLogo from "./OmniLogo";

interface FoldersViewProps {
  theme: 'light' | 'dark';
  onSelectSearch?: (q: string, mode: 'web' | 'ai') => void;
  onNavigate?: (view: AppView, params?: any) => void;
}

interface FolderItemDetail {
  id: string;
  folderId?: string;
  type: string;
  title: string;
  snippet?: string;
  url?: string;
  timestamp?: string;
  createdAt?: string;
  sourceLang?: string;
  targetLang?: string;
  sourceText?: string;
  translatedText?: string;
  imageUrl?: string;
  originalImageUrl?: string;
  preset?: string;
  pageCount?: number;
  size?: number | string;
  messageCount?: number;
  mode?: string;
  searchType?: string;
}

const FOLDER_CATEGORIES = [
  { id: "searches", label: "My Searches", icon: Search, color: "#3b82f6" },
  { id: "aichats", label: "AI Chats", icon: MessageSquare, color: "#06b6d4" },
  { id: "study", label: "Study Materials", icon: BookOpen, color: "#10b981" },
  { id: "pdfs", label: "PDFs", icon: FileText, color: "#ef4444" },
  { id: "images", label: "Images", icon: ImageIcon, color: "#f59e0b" },
  { id: "translations", label: "Translations", icon: Globe, color: "#ec4899" },
  { id: "cinematic", label: "Cinematic Images", icon: Film, color: "#f43f5e" },
  { id: "projects", label: "Projects", icon: Folder, color: "#6366f1" },
  { id: "saved", label: "Saved Answers", icon: Bookmark, color: "#14b8a6" },
  { id: "notes", label: "Notes", icon: Edit3, color: "#eab308" },
];

export default function FoldersView({ theme, onSelectSearch, onNavigate }: FoldersViewProps) {
  const isDark = theme === "dark";
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string>("f-translations");
  const [folderTab, setFolderTab] = useState<'all' | 'recent' | 'favorites' | 'shared'>('all');
  const [folderFilterQuery, setFolderFilterQuery] = useState("");
  const [sortBy, setSortBy] = useState<'name' | 'modified' | 'count'>('modified');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Folder contents
  const [folderItems, setFolderItems] = useState<FolderItemDetail[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [inFolderSearch, setInFolderSearch] = useState("");

  // Create & Rename Modal state
  const [isCreating, setIsCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState("#3b82f6");
  const [newFolderCategory, setNewFolderCategory] = useState("translations");

  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState("");

  // Move item state
  const [movingItem, setMovingItem] = useState<FolderItemDetail | null>(null);
  const [targetMoveFolderId, setTargetMoveFolderId] = useState<string>("");

  // Item preview / modal
  const [previewItem, setPreviewItem] = useState<FolderItemDetail | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  // Translation editing state
  const [editingTranslationId, setEditingTranslationId] = useState<string | null>(null);
  const [editOriginalText, setEditOriginalText] = useState("");
  const [editTranslatedText, setEditTranslatedText] = useState("");
  const [isSavingTranslation, setIsSavingTranslation] = useState(false);
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  const loadFolders = () => {
    fetch("/api/folders")
      .then(async res => (res.ok ? res.json() : []))
      .then(data => {
        if (Array.isArray(data)) {
          // Strict deduplication by normalized folder name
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
          if (!activeFolderId && deduped.length > 0) {
            setActiveFolderId(deduped[0].id);
          }
        }
      })
      .catch(e => console.error("Error loading folders:", e));
  };

  const loadFolderItems = (folderId: string) => {
    setItemsLoading(true);
    fetch(`/api/folders/${folderId}/items`)
      .then(async res => (res.ok ? res.json() : null))
      .then(data => {
        if (data && Array.isArray(data.items)) {
          setFolderItems(data.items);
        } else {
          setFolderItems([]);
        }
        setItemsLoading(false);
      })
      .catch(e => {
        console.error("Error loading folder items:", e);
        setFolderItems([]);
        setItemsLoading(false);
      });
  };

  useEffect(() => {
    loadFolders();
  }, []);

  useEffect(() => {
    if (activeFolderId) {
      loadFolderItems(activeFolderId);
    }
  }, [activeFolderId]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newFolderName.trim(),
          color: newFolderColor,
          category: newFolderCategory
        })
      });

      if (res.ok) {
        const created = await res.json();
        if (created.alreadyExists) {
          setActiveFolderId(created.id);
          setNewFolderName("");
          setIsCreating(false);
          setNoticeMessage(`Folder "${created.name}" already exists. Opened existing folder.`);
          setTimeout(() => setNoticeMessage(null), 4000);
          return;
        }

        setFolders(prev => {
          const norm = created.name.trim().toLowerCase();
          if (prev.some(f => f.id === created.id || f.name.trim().toLowerCase() === norm)) {
            return prev;
          }
          return [...prev, created];
        });
        setActiveFolderId(created.id);
        setNewFolderName("");
        setIsCreating(false);
        setNoticeMessage(`Folder "${created.name}" created successfully.`);
        setTimeout(() => setNoticeMessage(null), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRenameFolder = async (folderId: string) => {
    if (!editingFolderName.trim()) {
      setEditingFolderId(null);
      return;
    }
    try {
      const res = await fetch(`/api/folders/${folderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editingFolderName.trim() })
      });
      if (res.ok) {
        setFolders(prev => prev.map(f => f.id === folderId ? { ...f, name: editingFolderName.trim() } : f));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setEditingFolderId(null);
      setEditingFolderName("");
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    if (confirmDeleteFolderId !== folderId) {
      setConfirmDeleteFolderId(folderId);
      setTimeout(() => setConfirmDeleteFolderId(prev => prev === folderId ? null : prev), 4000);
      return;
    }
    setConfirmDeleteFolderId(null);
    try {
      const res = await fetch(`/api/folders/${folderId}`, { method: "DELETE" });
      if (res.ok) {
        setFolders(prev => prev.filter(f => f.id !== folderId));
        if (activeFolderId === folderId) {
          const next = folders.find(f => f.id !== folderId);
          if (next) setActiveFolderId(next.id);
        }
        setNoticeMessage("Folder deleted.");
        setTimeout(() => setNoticeMessage(null), 3000);
      } else {
        setNoticeMessage("Failed to delete folder.");
        setTimeout(() => setNoticeMessage(null), 3500);
      }
    } catch (e) {
      console.error(e);
      setNoticeMessage("Failed to delete folder.");
      setTimeout(() => setNoticeMessage(null), 3500);
    }
  };

  const handleToggleFavorite = async (folder: FolderItem) => {
    const newVal = !folder.isFavorite;
    try {
      const res = await fetch(`/api/folders/${folder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite: newVal })
      });
      if (res.ok) {
        setFolders(prev => prev.map(f => f.id === folder.id ? { ...f, isFavorite: newVal } : f));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveItem = async (item: FolderItemDetail) => {
    try {
      const res = await fetch(`/api/folders/${activeFolderId}/items/${item.id}?itemType=${item.type}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setFolderItems(prev => prev.filter(i => i.id !== item.id));
        setFolders(prev => prev.map(f => f.id === activeFolderId ? { ...f, itemCount: Math.max(0, (f.itemCount || 1) - 1) } : f));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMoveItemConfirm = async () => {
    if (!movingItem || !targetMoveFolderId) return;
    try {
      const res = await fetch(`/api/folders/${activeFolderId}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: movingItem.id,
          itemType: movingItem.type,
          targetFolderId: targetMoveFolderId
        })
      });
      if (res.ok) {
        setFolderItems(prev => prev.filter(i => i.id !== movingItem.id));
        setMovingItem(null);
        loadFolders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleStartEditTranslation = (item: FolderItemDetail) => {
    setEditingTranslationId(item.id);
    setEditOriginalText(item.sourceText || item.snippet || "");
    setEditTranslatedText(item.translatedText || item.title || "");
  };

  const handleCancelEditTranslation = () => {
    setEditingTranslationId(null);
    setEditOriginalText("");
    setEditTranslatedText("");
  };

  const handleSaveTranslation = async (item: FolderItemDetail) => {
    if (!editOriginalText.trim() && !editTranslatedText.trim()) return;
    setIsSavingTranslation(true);
    try {
      const res = await fetch(`/api/translations/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceText: editOriginalText,
          translatedText: editTranslatedText,
          source_text: editOriginalText,
          translated_text: editTranslatedText
        })
      });

      if (res.ok) {
        setFolderItems(prev => prev.map(i => {
          if (i.id === item.id) {
            return {
              ...i,
              sourceText: editOriginalText,
              translatedText: editTranslatedText,
              snippet: editTranslatedText
            };
          }
          return i;
        }));
        setEditingTranslationId(null);
        setNoticeMessage("Translation saved successfully.");
        setTimeout(() => setNoticeMessage(null), 3000);
      } else {
        setNoticeMessage("Failed to save translation changes.");
        setTimeout(() => setNoticeMessage(null), 3500);
      }
    } catch (err) {
      console.error("Save translation error:", err);
    } finally {
      setIsSavingTranslation(false);
    }
  };

  const handleDeleteTranslation = async (item: FolderItemDetail) => {
    if (confirmDeleteItemId !== item.id) {
      setConfirmDeleteItemId(item.id);
      setTimeout(() => setConfirmDeleteItemId(prev => prev === item.id ? null : prev), 4000);
      return;
    }
    setConfirmDeleteItemId(null);
    try {
      const res = await fetch(`/api/translations/${item.id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setFolderItems(prev => prev.filter(i => i.id !== item.id));
        setFolders(prev => prev.map(f => {
          if (f.id === activeFolderId || f.category === "translations") {
            return { ...f, itemCount: Math.max(0, (f.itemCount || 1) - 1) };
          }
          return f;
        }));
        setNoticeMessage("Translation deleted.");
        setTimeout(() => setNoticeMessage(null), 3000);
      } else {
        setNoticeMessage("Failed to delete translation.");
        setTimeout(() => setNoticeMessage(null), 3500);
      }
    } catch (err) {
      console.error("Delete translation error:", err);
      setNoticeMessage("Failed to delete translation.");
      setTimeout(() => setNoticeMessage(null), 3500);
    }
  };

  const handleItemClick = (item: FolderItemDetail) => {
    if (item.type === "translation") {
      if (onNavigate) {
        onNavigate("translator", {
          sourceText: item.sourceText,
          translatedText: item.translatedText,
          sourceLang: item.sourceLang,
          targetLang: item.targetLang
        });
        return;
      }
      setPreviewItem(item);
    } else if (item.type === "pdf") {
      if (onNavigate) onNavigate("pdf-reader");
    } else if (item.type === "cinematic") {
      if (onNavigate) onNavigate("cinematic-studio");
    } else if (item.type === "image") {
      if (onNavigate) onNavigate("image-editor");
    } else if (item.type === "chat") {
      if (onNavigate) onNavigate("ai-mode");
    } else if (item.type === "search" && item.title) {
      if (onSelectSearch) onSelectSearch(item.title, (item.mode as any) || "web");
    } else {
      setPreviewItem(item);
    }
  };

  const activeFolder = folders.find(f => f.id === activeFolderId) || folders[0];

  // Filter folders
  const filteredFolders = folders.filter(f => {
    if (folderTab === 'favorites' && !f.isFavorite) return false;
    if (folderTab === 'recent') {
      const d = new Date(f.modifiedAt).getTime();
      const oneWeek = 7 * 24 * 60 * 60 * 1000;
      if (Date.now() - d > oneWeek) return false;
    }
    if (folderTab === 'shared') {
      if (f.ownerEmail !== 'global' && f.ownerEmail !== 'team') return false;
    }
    if (folderFilterQuery.trim()) {
      const q = folderFilterQuery.toLowerCase();
      return f.name.toLowerCase().includes(q) || (f.category || '').toLowerCase().includes(q);
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'count') return (b.itemCount || 0) - (a.itemCount || 0);
    return new Date(b.modifiedAt).getTime() - new Date(a.modifiedAt).getTime();
  });

  // Filter in-folder items strictly inside the active folder
  const filteredItems = folderItems.filter(item => {
    if (!inFolderSearch.trim()) return true;
    const q = inFolderSearch.toLowerCase();
    return (
      (item.title || "").toLowerCase().includes(q) ||
      (item.snippet || "").toLowerCase().includes(q) ||
      (item.sourceText || "").toLowerCase().includes(q) ||
      (item.translatedText || "").toLowerCase().includes(q)
    );
  });

  const getFolderIcon = (category?: string, name?: string) => {
    const val = (category || name || "").toLowerCase();
    if (val.includes("translat")) return Globe;
    if (val.includes("pdf")) return FileText;
    if (val.includes("study") || val.includes("college")) return BookOpen;
    if (val.includes("cinematic")) return Film;
    if (val.includes("image")) return ImageIcon;
    if (val.includes("chat")) return MessageSquare;
    if (val.includes("search")) return Search;
    if (val.includes("download")) return Download;
    if (val.includes("saved")) return Bookmark;
    return Folder;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="folders-management-view">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-violet-500/20">
        <div className="flex items-center gap-3">
          <OmniLogo size={36} theme={theme} />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-400/30 mb-1">
              <Folder className="w-3 h-3 text-cyan-400" />
              <span>Cosmic Workspace System</span>
            </div>
            <h1 className="text-2xl font-bold font-display text-white">Folders & Workspaces</h1>
            <p className="text-xs text-slate-400">
              Type-isolated cosmic workspaces for translations, uploaded PDFs, AI chats, and cinematic artwork.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreating(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00D9FF] via-[#2563FF] to-[#7C3CFF] hover:opacity-90 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(0,217,255,0.3)] transition-all"
            id="btn-create-new-folder"
          >
            <FolderPlus className="w-4 h-4" />
            <span>+ New Folder</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Folders Navigation & Search (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Tabs: All | Recent | Favorites | Shared */}
          <div className="flex items-center gap-1 p-1 bg-[#0A1028]/80 rounded-xl border border-violet-500/25 backdrop-blur-md">
            {[
              { id: 'all', label: 'All' },
              { id: 'recent', label: 'Recent' },
              { id: 'favorites', label: 'Favorites' },
              { id: 'shared', label: 'Shared' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFolderTab(tab.id as any)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  folderTab === tab.id
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-[0_0_10px_rgba(0,217,255,0.2)]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search folders & Sort dropdown */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={folderFilterQuery}
                onChange={e => setFolderFilterQuery(e.target.value)}
                placeholder="Search folders..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#0A1028]/80 border border-violet-500/25 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>

            <button
              onClick={() => setSortBy(sortBy === 'modified' ? 'name' : sortBy === 'name' ? 'count' : 'modified')}
              className="p-2 rounded-xl bg-[#0A1028] border border-violet-500/25 text-slate-400 hover:text-cyan-400 cursor-pointer flex items-center gap-1 text-xs"
              title={`Sort by: ${sortBy}`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Folders List */}
          <div className="space-y-1.5 max-h-[620px] overflow-y-auto pr-1">
            {filteredFolders.map(folder => {
              const Icon = getFolderIcon(folder.category, folder.name);
              const isActive = folder.id === activeFolderId;
              const isEditing = editingFolderId === folder.id;

              return (
                <div
                  key={folder.id}
                  onClick={() => {
                    setActiveFolderId(folder.id);
                    setInFolderSearch("");
                  }}
                  className={`group relative flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-transparent border-cyan-500/50 shadow-md shadow-cyan-500/10"
                      : "bg-[#0a0f24]/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div 
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
                      style={{ 
                        backgroundColor: `${folder.color || "#3b82f6"}20`, 
                        borderColor: `${folder.color || "#3b82f6"}40`,
                        color: folder.color || "#3b82f6"
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                          <input
                            type="text"
                            value={editingFolderName}
                            onChange={e => setEditingFolderName(e.target.value)}
                            onKeyDown={e => e.key === "Enter" && handleRenameFolder(folder.id)}
                            autoFocus
                            className="w-full px-2 py-0.5 rounded bg-slate-900 border border-cyan-400 text-xs text-white focus:outline-none"
                          />
                          <button
                            onClick={() => handleRenameFolder(folder.id)}
                            className="p-1 text-cyan-400 hover:text-cyan-300"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h4 className={`text-xs font-bold truncate ${isActive ? "text-cyan-300" : "text-slate-200"}`}>
                            {folder.name}
                          </h4>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5 font-mono">
                        <span>{folder.itemCount || 0} items</span>
                        <span>•</span>
                        <span>{new Date(folder.modifiedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Folder Quick Actions */}
                  <div className="flex items-center gap-1 pl-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(folder);
                      }}
                      className={`p-1 rounded-lg transition-colors cursor-pointer ${
                        folder.isFavorite ? "text-amber-400" : "text-slate-600 hover:text-slate-400"
                      }`}
                      title={folder.isFavorite ? "Remove from Favorites" : "Add to Favorites"}
                    >
                      <Star className={`w-3.5 h-3.5 ${folder.isFavorite ? "fill-amber-400" : ""}`} />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFolderId(folder.id);
                        setEditingFolderName(folder.name);
                      }}
                      className="p-1 rounded-lg opacity-0 group-hover:opacity-100 text-slate-500 hover:text-cyan-400 transition-opacity cursor-pointer"
                      title="Rename"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {!folder.isSystem && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteFolder(folder.id);
                        }}
                        className={`px-1.5 py-1 rounded-lg transition-opacity cursor-pointer ${
                          confirmDeleteFolderId === folder.id
                            ? "opacity-100 bg-red-500/20 text-red-400 text-[10px] font-semibold"
                            : "opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400"
                        }`}
                        title={confirmDeleteFolderId === folder.id ? "Click again to confirm delete" : "Delete Folder"}
                      >
                        {confirmDeleteFolderId === folder.id ? "Delete?" : <Trash2 className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Right: Active Folder Contents & Search (8 Cols) */}
        <div className="lg:col-span-8 flex flex-col p-6 rounded-3xl bg-[#030712] border border-cyan-500/20 min-h-[620px] shadow-2xl">
          
          {/* Duplicate or Info Notice Banner */}
          {noticeMessage && (
            <div className="mb-4 px-4 py-2.5 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-200 text-xs font-medium flex items-center justify-between animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{noticeMessage}</span>
              </div>
              <button
                onClick={() => setNoticeMessage(null)}
                className="text-cyan-400 hover:text-white p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Active Folder Header */}
          {activeFolder && (
            <div className="pb-4 mb-4 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-2xl flex items-center justify-center border"
                  style={{
                    backgroundColor: `${activeFolder.color || "#3b82f6"}20`,
                    borderColor: `${activeFolder.color || "#3b82f6"}40`,
                    color: activeFolder.color || "#3b82f6"
                  }}
                >
                  {React.createElement(getFolderIcon(activeFolder.category, activeFolder.name), { className: "w-5 h-5" })}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white">{activeFolder.name}</h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                      {activeFolder.category || "Folder"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {folderItems.length} real items • Last modified: {new Date(activeFolder.modifiedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* In-folder search + View Mode Toggle */}
              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={inFolderSearch}
                    onChange={e => setInFolderSearch(e.target.value)}
                    placeholder="Search in this folder..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  {inFolderSearch && (
                    <button 
                      onClick={() => setInFolderSearch("")} 
                      className="absolute right-2.5 top-2 text-slate-500 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {activeFolder?.category === "translations" && onNavigate && (
                  <button
                    onClick={() => onNavigate("translator")}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-cyan-500/20 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Translation</span>
                  </button>
                )}

                <div className="flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? "bg-cyan-500/20 text-cyan-400" : "text-slate-400"}`}
                    title="Grid View"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'list' ? "bg-cyan-500/20 text-cyan-400" : "text-slate-400"}`}
                    title="List View"
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Folder Content Listing */}
          {itemsLoading ? (
            <div className="py-24 text-center my-auto">
              <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-400">Loading folder contents...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-24 text-center my-auto p-8 rounded-2xl bg-[#0a0f24]/50 border border-dashed border-slate-800">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center mx-auto mb-3">
                <Folder className="w-6 h-6 text-cyan-400" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">
                {activeFolder?.name || "Folder"}
              </h3>
              <p className="text-xs text-slate-300 font-semibold mb-1">
                {inFolderSearch
                  ? `No items match "${inFolderSearch}".`
                  : activeFolder?.category === "translations"
                  ? "No translations yet."
                  : activeFolder?.category === "pdfs"
                  ? "No PDFs yet."
                  : activeFolder?.category === "study"
                  ? "No study materials yet."
                  : activeFolder?.category === "images"
                  ? "No images yet."
                  : activeFolder?.category === "aichats"
                  ? "No chats yet."
                  : activeFolder?.category === "cinematic"
                  ? "No cinematic images yet."
                  : activeFolder?.category === "notes"
                  ? "No notes yet."
                  : activeFolder?.category === "saved"
                  ? "No saved answers yet."
                  : activeFolder?.category === "searches"
                  ? "No searches yet."
                  : `No ${activeFolder?.name?.toLowerCase() || "items"} yet.`}
              </p>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-5">
                {inFolderSearch
                  ? "Try searching with a different keyword."
                  : activeFolder?.category === "translations"
                  ? "Your saved translations will appear here."
                  : activeFolder?.category === "pdfs"
                  ? "Upload PDF documents to view them here."
                  : activeFolder?.category === "study"
                  ? "Save notes or exam summaries here."
                  : activeFolder?.category === "images"
                  ? "Generated AI images will appear here."
                  : activeFolder?.category === "aichats"
                  ? "Your conversations will appear here."
                  : activeFolder?.category === "cinematic"
                  ? "Images created in Cinematic Studio will appear here."
                  : activeFolder?.category === "notes"
                  ? "Your notes will appear here."
                  : activeFolder?.category === "saved"
                  ? "Answers you bookmark will appear here."
                  : activeFolder?.category === "searches"
                  ? "Your search queries will appear here."
                  : `Items saved in ${activeFolder?.name} will appear here.`}
              </p>
              {activeFolder?.category === "translations" && onNavigate && (
                <button
                  onClick={() => onNavigate("translator")}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-cyan-500/25 transition-all hover:scale-105"
                  id="btn-open-translator-empty"
                >
                  <Globe className="w-4 h-4" />
                  <span>Open Translator →</span>
                </button>
              )}
              {activeFolder?.category === "pdfs" && onNavigate && (
                <button
                  onClick={() => onNavigate("pdf-reader")}
                  className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-md shadow-red-500/20"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Upload PDF Document</span>
                </button>
              )}
              {activeFolder?.category === "cinematic" && onNavigate && (
                <button
                  onClick={() => onNavigate("cinematic-studio")}
                  className="px-4 py-2 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-md shadow-pink-500/20"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Create in Cinematic Studio</span>
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            /* Grid View */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto pr-1">
              {filteredItems.map(item => {
                const isTranslation = item.type === "translation" || activeFolder?.category === "translations";
                const isEditingThisTranslation = editingTranslationId === item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => !isEditingThisTranslation && handleItemClick(item)}
                    className="p-4 rounded-2xl bg-[#0a0f24] border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col justify-between group shadow-lg cursor-pointer"
                  >
                    <div>
                      {/* Item Type & Timestamp */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                            {item.type}
                          </span>
                          {isTranslation && (
                            <>
                              <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider bg-violet-500/15 text-violet-300 border border-violet-500/30">
                                {item.sourceLang || "AUTO"}
                              </span>
                              <span className="text-[10px] text-slate-500 font-bold">→</span>
                              <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                                {item.targetLang || "EN"}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ""}
                        </span>
                      </div>

                      {/* Image / Cinematic Thumbnail if present */}
                      {(item.imageUrl || item.originalImageUrl) && (
                        <div className="w-full h-36 rounded-xl overflow-hidden mb-3 border border-slate-800 bg-slate-950 relative">
                          <img 
                            src={item.imageUrl || item.originalImageUrl} 
                            alt={item.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {item.preset && (
                            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] text-cyan-300 font-bold border border-cyan-500/30">
                              {item.preset}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Translation Details display with Edit Mode */}
                      {isTranslation ? (
                        <div className="space-y-2 mb-3">
                          {isEditingThisTranslation ? (
                            <div className="space-y-2" onClick={e => e.stopPropagation()}>
                              <div>
                                <label className="text-[10px] text-violet-400 uppercase font-bold block mb-1">
                                  Original Text ({item.sourceLang || "Source"}):
                                </label>
                                <textarea
                                  value={editOriginalText}
                                  onChange={e => setEditOriginalText(e.target.value)}
                                  rows={2}
                                  className="w-full bg-slate-950 text-xs text-slate-200 border border-violet-500/60 rounded-xl p-2.5 resize-none focus:outline-none focus:border-violet-400 font-sans"
                                  placeholder="Original text..."
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-cyan-400 uppercase font-bold block mb-1">
                                  Translated Text ({item.targetLang || "Translation"}):
                                </label>
                                <textarea
                                  value={editTranslatedText}
                                  onChange={e => setEditTranslatedText(e.target.value)}
                                  rows={2}
                                  className="w-full bg-slate-950 text-xs text-cyan-200 border border-cyan-500/60 rounded-xl p-2.5 resize-none focus:outline-none focus:border-cyan-400 font-sans"
                                  placeholder="Translated text..."
                                />
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
                                <span className="text-[10px] text-slate-400 uppercase font-bold block mb-0.5">
                                  Original Text ({item.sourceLang || "Source"})
                                </span>
                                <p className="text-slate-300 line-clamp-2 leading-relaxed font-normal">
                                  {item.sourceText || item.snippet || item.title}
                                </p>
                              </div>
                              <div className="p-2.5 rounded-xl bg-cyan-950/20 border border-cyan-500/30 text-xs">
                                <span className="text-[10px] text-cyan-400 uppercase font-bold block mb-0.5">
                                  Translated Text ({item.targetLang || "Translation"})
                                </span>
                                <p className="text-cyan-200 font-medium line-clamp-2 leading-relaxed">
                                  {item.translatedText || item.snippet || item.title}
                                </p>
                              </div>
                            </>
                          )}
                        </div>
                      ) : (
                        <>
                          <h4 className="font-bold text-sm text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-2 mb-1">
                            {item.title}
                          </h4>
                          {item.snippet && (
                            <p className="text-xs text-slate-400 line-clamp-2 mb-3 leading-relaxed">
                              {item.snippet}
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    {/* Item Actions */}
                    <div 
                      className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs"
                      onClick={e => e.stopPropagation()}
                    >
                      {isEditingThisTranslation ? (
                        <div className="flex items-center gap-2 w-full justify-end">
                          <button
                            onClick={() => handleSaveTranslation(item)}
                            disabled={isSavingTranslation}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-cyan-500/20"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </button>
                          <button
                            onClick={handleCancelEditTranslation}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-xs cursor-pointer"
                          >
                            <span>Cancel</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleItemClick(item)}
                            className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <span>Open</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleCopyText(item.id, item.translatedText || item.snippet || item.title)}
                              className="p-1 rounded text-slate-400 hover:text-white"
                              title="Copy text"
                            >
                              {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>

                            {isTranslation && (
                              <button
                                onClick={() => handleStartEditTranslation(item)}
                                className="p-1 rounded text-slate-400 hover:text-cyan-300"
                                title="Edit translation"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {item.type === "translation" && item.translatedText && (
                              <button
                                onClick={() => {
                                  const content = `Source Language: ${item.sourceLang}\nTarget Language: ${item.targetLang}\n\nOriginal:\n${item.sourceText}\n\nTranslation:\n${item.translatedText}\n`;
                                  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
                                  const url = URL.createObjectURL(blob);
                                  const a = document.createElement("a");
                                  a.href = url;
                                  a.download = `translation_${item.sourceLang}_${item.targetLang}.txt`;
                                  a.click();
                                  URL.revokeObjectURL(url);
                                }}
                                className="p-1 rounded text-slate-400 hover:text-slate-200"
                                title="Download text file"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              onClick={() => setMovingItem(item)}
                              className="p-1 rounded text-slate-400 hover:text-purple-400"
                              title="Move to another folder"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => isTranslation ? handleDeleteTranslation(item) : handleRemoveItem(item)}
                              className={`px-1.5 py-1 rounded transition-colors cursor-pointer ${
                                confirmDeleteItemId === item.id
                                  ? "bg-red-500/20 text-red-400 text-[10px] font-semibold"
                                  : "text-slate-400 hover:text-red-400"
                              }`}
                              title={confirmDeleteItemId === item.id ? "Click again to confirm delete" : "Delete item"}
                            >
                              {confirmDeleteItemId === item.id ? "Delete?" : <Trash2 className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="space-y-2 overflow-y-auto pr-1">
              {filteredItems.map(item => {
                const isTranslation = item.type === "translation" || activeFolder?.category === "translations";
                const isEditingThisTranslation = editingTranslationId === item.id;

                return (
                  <div
                    key={item.id}
                    onClick={() => !isEditingThisTranslation && handleItemClick(item)}
                    className="p-3.5 rounded-2xl bg-[#0a0f24] border border-slate-800 hover:border-cyan-500/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shrink-0">
                          {item.type}
                        </span>
                        {isTranslation && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-violet-500/15 text-violet-300 border border-violet-500/30">
                            {item.sourceLang || "AUTO"} → {item.targetLang || "EN"}
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {isEditingThisTranslation ? (
                          <div className="space-y-1.5" onClick={e => e.stopPropagation()}>
                            <input
                              type="text"
                              value={editOriginalText}
                              onChange={e => setEditOriginalText(e.target.value)}
                              className="w-full bg-slate-950 text-xs text-slate-200 border border-violet-500/60 rounded-lg px-2.5 py-1"
                              placeholder="Original text"
                            />
                            <input
                              type="text"
                              value={editTranslatedText}
                              onChange={e => setEditTranslatedText(e.target.value)}
                              className="w-full bg-slate-950 text-xs text-cyan-200 border border-cyan-500/60 rounded-lg px-2.5 py-1"
                              placeholder="Translated text"
                            />
                          </div>
                        ) : (
                          <>
                            <h4 className="font-bold text-xs text-slate-100 group-hover:text-cyan-300 truncate">
                              {item.title}
                            </h4>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {item.translatedText || item.snippet || item.sourceText || ""}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div 
                      className="flex items-center gap-2 shrink-0 justify-end"
                      onClick={e => e.stopPropagation()}
                    >
                      <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">
                        {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ""}
                      </span>

                      {isEditingThisTranslation ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleSaveTranslation(item)}
                            disabled={isSavingTranslation}
                            className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1"
                          >
                            <Save className="w-3 h-3" /> Save
                          </button>
                          <button
                            onClick={handleCancelEditTranslation}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleItemClick(item)}
                            className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold px-2 py-1"
                          >
                            Open
                          </button>

                          <button
                            onClick={() => handleCopyText(item.id, item.translatedText || item.snippet || item.title)}
                            className="p-1 text-slate-400 hover:text-white"
                            title="Copy text"
                          >
                            {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>

                          {isTranslation && (
                            <button
                              onClick={() => handleStartEditTranslation(item)}
                              className="p-1 text-slate-400 hover:text-cyan-300"
                              title="Edit translation"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() => setMovingItem(item)}
                            className="p-1 text-slate-400 hover:text-purple-400"
                            title="Move to another folder"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => isTranslation ? handleDeleteTranslation(item) : handleRemoveItem(item)}
                            className={`px-1.5 py-1 rounded transition-colors cursor-pointer ${
                              confirmDeleteItemId === item.id
                                ? "bg-red-500/20 text-red-400 text-[10px] font-semibold"
                                : "text-slate-400 hover:text-red-400"
                            }`}
                            title={confirmDeleteItemId === item.id ? "Click again to confirm delete" : "Delete item"}
                          >
                            {confirmDeleteItemId === item.id ? "Delete?" : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>

      </div>

      {/* ================= MODAL: CREATE NEW FOLDER ================= */}
      {isCreating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md p-6 rounded-3xl bg-[#0a0f24] border border-cyan-500/30 shadow-2xl relative">
            <button
              onClick={() => setIsCreating(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                <FolderPlus className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-white">Create New Folder</h3>
            </div>

            <form onSubmit={handleCreateFolder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Folder Name</label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  placeholder="e.g. Thesis Research, Telugu Translations, Exam Notes"
                  required
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Folder Type / Category</label>
                <select
                  value={newFolderCategory}
                  onChange={e => setNewFolderCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  {FOLDER_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Folder Accent Color</label>
                <div className="flex items-center gap-2">
                  {["#3b82f6", "#06b6d4", "#8b5cf6", "#ec4899", "#10b981", "#f59e0b", "#ef4444"].map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewFolderColor(color)}
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                        newFolderColor === color ? "scale-125 ring-2 ring-white ring-offset-2 ring-offset-slate-950" : ""
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer shadow-lg shadow-cyan-500/20"
                >
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: MOVE ITEM TO FOLDER ================= */}
      {movingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm p-6 rounded-3xl bg-[#0a0f24] border border-cyan-500/30 shadow-2xl relative">
            <button
              onClick={() => setMovingItem(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <ArrowRightLeft className="w-4 h-4 text-purple-400" />
              <h3 className="text-sm font-bold text-white">Move Item</h3>
            </div>
            <p className="text-xs text-slate-400 mb-4 line-clamp-1">
              Select target folder for: <strong className="text-slate-200">{movingItem.title}</strong>
            </p>

            <div className="space-y-1.5 max-h-56 overflow-y-auto mb-5">
              {folders.filter(f => f.id !== activeFolderId).map(f => (
                <button
                  key={f.id}
                  onClick={() => setTargetMoveFolderId(f.id)}
                  className={`w-full p-2.5 rounded-xl text-left text-xs font-medium flex items-center justify-between cursor-pointer border ${
                    targetMoveFolderId === f.id
                      ? "bg-purple-500/20 border-purple-400 text-purple-300 font-bold"
                      : "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Folder className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </div>
                  {targetMoveFolderId === f.id && <Check className="w-3.5 h-3.5 text-purple-400" />}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setMovingItem(null)}
                className="px-3 py-1.5 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleMoveItemConfirm}
                disabled={!targetMoveFolderId}
                className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shadow-lg shadow-purple-600/20"
              >
                Confirm Move
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: PREVIEW ITEM DETAILS ================= */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-lg p-6 rounded-3xl bg-[#0a0f24] border border-cyan-500/30 shadow-2xl relative">
            <button
              onClick={() => setPreviewItem(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                {previewItem.type}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {previewItem.timestamp ? new Date(previewItem.timestamp).toLocaleString() : ""}
              </span>
            </div>

            <h3 className="text-base font-bold text-white mb-4">{previewItem.title}</h3>

            {previewItem.sourceText && (
              <div className="mb-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Source Text ({previewItem.sourceLang})</span>
                <p className="text-xs text-slate-200 leading-relaxed">{previewItem.sourceText}</p>
              </div>
            )}

            {previewItem.translatedText && (
              <div className="mb-4 p-3 rounded-xl bg-cyan-950/20 border border-cyan-500/30">
                <span className="text-[10px] text-cyan-400 uppercase font-bold block mb-1">Translation ({previewItem.targetLang})</span>
                <p className="text-xs text-cyan-200 leading-relaxed font-medium">{previewItem.translatedText}</p>
              </div>
            )}

            {previewItem.snippet && !previewItem.sourceText && (
              <div className="mb-4 p-3 rounded-xl bg-slate-900 border border-slate-800">
                <p className="text-xs text-slate-300 leading-relaxed">{previewItem.snippet}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                onClick={() => handleCopyText(previewItem.id, previewItem.translatedText || previewItem.snippet || previewItem.title)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedId === previewItem.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === previewItem.id ? "Copied!" : "Copy Content"}</span>
              </button>

              <button
                onClick={() => setPreviewItem(null)}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
