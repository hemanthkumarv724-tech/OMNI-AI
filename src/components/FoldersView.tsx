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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[var(--omni-accent)]/35">
        <div className="flex items-center gap-3">
          <OmniLogo size={36} theme={theme} />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 mb-1">
              <Folder className="w-3 h-3 omni-accent-text" />
              <span>Cosmic Workspace System</span>
            </div>
            <h1 className="text-2xl font-medium font-display text-light-on-surface dark:text-dark-on-surface">Folders & Workspaces</h1>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Type-isolated cosmic workspaces for translations, uploaded PDFs, AI chats, and cinematic artwork.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreating(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#00D9FF] via-[#2563FF] to-[#7C3CFF] hover:opacity-90 text-white text-xs font-bold flex items-center gap-2 cursor-pointer  transition-all"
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
          <div className="flex items-center gap-1 p-1 bg-white dark:bg-dark-surface-container rounded-xl border border-[var(--omni-accent)]/35 backdrop-blur-md">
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
                    ? "bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 "
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search folders & Sort dropdown */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
              <input
                type="text"
                value={folderFilterQuery}
                onChange={e => setFolderFilterQuery(e.target.value)}
                placeholder="Search folders..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-[var(--omni-accent)]/35"
              />
            </div>

            <button
              onClick={() => setSortBy(sortBy === 'modified' ? 'name' : sortBy === 'name' ? 'count' : 'modified')}
              className="p-2 rounded-xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text cursor-pointer flex items-center gap-1 text-xs"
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
                      ? "bg-gradient-to-r from-[var(--omni-accent)]/15 via-[var(--omni-accent)] to-transparent border-[var(--omni-accent)]/35 shadow-md"
                      : "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline-variant dark:hover:border-dark-outline-variant hover:bg-white dark:hover:bg-dark-surface-container"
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
                            className="w-full px-2 py-0.5 rounded bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 text-xs text-white focus:outline-none"
                          />
                          <button
                            onClick={() => handleRenameFolder(folder.id)}
                            className="p-1 omni-accent-text hover:omni-accent-text"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h4 className={`text-xs font-bold truncate ${isActive ? "omni-accent-text" : "text-light-on-surface dark:text-dark-on-surface"}`}>
                            {folder.name}
                          </h4>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2 text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 font-mono">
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
                        folder.isFavorite ? "text-amber-400" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface-variant dark:hover:text-dark-on-surface-variant"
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
                      className="p-1 rounded-lg opacity-0 group-hover:opacity-100 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text transition-opacity cursor-pointer"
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
                            : "opacity-0 group-hover:opacity-100 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-red-400"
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
        <div className="lg:col-span-8 flex flex-col p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 min-h-[620px]">
          
          {/* Duplicate or Info Notice Banner */}
          {noticeMessage && (
            <div className="mb-4 px-4 py-2.5 rounded-2xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 omni-accent-text text-xs font-medium flex items-center justify-between animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 omni-accent-text shrink-0" />
                <span>{noticeMessage}</span>
              </div>
              <button
                onClick={() => setNoticeMessage(null)}
                className="omni-accent-text hover:text-light-on-surface dark:hover:text-dark-on-surface p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Active Folder Header */}
          {activeFolder && (
            <div className="pb-4 mb-4 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                    <h2 className="text-lg font-bold text-light-on-surface dark:text-dark-on-surface">{activeFolder.name}</h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                      {activeFolder.category || "Folder"}
                    </span>
                  </div>
                  <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono mt-0.5">
                    {folderItems.length} real items • Last modified: {new Date(activeFolder.modifiedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              {/* In-folder search + View Mode Toggle */}
              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                  <input
                    type="text"
                    value={inFolderSearch}
                    onChange={e => setInFolderSearch(e.target.value)}
                    placeholder="Search in this folder..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-[var(--omni-accent)]/35"
                  />
                  {inFolderSearch && (
                    <button 
                      onClick={() => setInFolderSearch("")} 
                      className="absolute right-2.5 top-2 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {activeFolder?.category === "translations" && onNavigate && (
                  <button
                    onClick={() => onNavigate("translator")}
                    className="px-3 py-1.5 rounded-xl omni-accent-bg hover:opacity-90 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Translation</span>
                  </button>
                )}

                <div className="flex items-center bg-white dark:bg-dark-surface-container p-0.5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? "bg-[var(--omni-accent-soft)] omni-accent-text" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`}
                    title="Grid View"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'list' ? "bg-[var(--omni-accent-soft)] omni-accent-text" : "text-light-on-surface-variant dark:text-dark-on-surface-variant"}`}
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
              <div className="w-8 h-8 border-2 border-[var(--omni-accent)]/35 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Loading folder contents...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-24 text-center my-auto p-8 rounded-2xl bg-white dark:bg-dark-surface-container border border-dashed border-light-outline-variant dark:border-dark-outline-variant">
              <div className="w-12 h-12 rounded-2xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 flex items-center justify-center mx-auto mb-3">
                <Folder className="w-6 h-6 omni-accent-text" />
              </div>
              <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface mb-1">
                {activeFolder?.name || "Folder"}
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant font-semibold mb-1">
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
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm mx-auto mb-5">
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
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[var(--omni-accent)] to-[var(--omni-accent-hover)] hover:from-[var(--omni-accent)] hover:to-[var(--omni-accent-hover)] text-light-on-surface dark:text-dark-on-surface font-bold text-xs inline-flex items-center gap-2 cursor-pointer transition-all hover:scale-105"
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
                  className="px-4 py-2 rounded-xl bg-pink-500 hover:bg-pink-400 text-light-on-surface dark:text-dark-on-surface font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-md shadow-pink-500/20"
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
                    className="p-4 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-[var(--omni-accent)]/35 transition-all flex flex-col justify-between group cursor-pointer"
                  >
                    <div>
                      {/* Item Type & Timestamp */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                            {item.type}
                          </span>
                          {isTranslation && (
                            <>
                              <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                                {item.sourceLang || "AUTO"}
                              </span>
                              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-bold">→</span>
                              <span className="px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                                {item.targetLang || "EN"}
                              </span>
                            </>
                          )}
                        </div>
                        <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ""}
                        </span>
                      </div>

                      {/* Image / Cinematic Thumbnail if present */}
                      {(item.imageUrl || item.originalImageUrl) && (
                        <div className="w-full h-36 rounded-xl overflow-hidden mb-3 border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low relative">
                          <img 
                            src={item.imageUrl || item.originalImageUrl} 
                            alt={item.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {item.preset && (
                            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-md text-[10px] omni-accent-text font-bold border border-[var(--omni-accent)]/35">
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
                                <label className="text-[10px] omni-accent-text uppercase font-bold block mb-1">
                                  Original Text ({item.sourceLang || "Source"}):
                                </label>
                                <textarea
                                  value={editOriginalText}
                                  onChange={e => setEditOriginalText(e.target.value)}
                                  rows={2}
                                  className="w-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface border border-[var(--omni-accent)]/35 rounded-xl p-2.5 resize-none focus:outline-none focus:border-[var(--omni-accent)]/35 font-sans"
                                  placeholder="Original text..."
                                />
                              </div>
                              <div>
                                <label className="text-[10px] omni-accent-text uppercase font-bold block mb-1">
                                  Translated Text ({item.targetLang || "Translation"}):
                                </label>
                                <textarea
                                  value={editTranslatedText}
                                  onChange={e => setEditTranslatedText(e.target.value)}
                                  rows={2}
                                  className="w-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs omni-accent-text border border-[var(--omni-accent)]/35 rounded-xl p-2.5 resize-none focus:outline-none focus:border-[var(--omni-accent)]/35 font-sans"
                                  placeholder="Translated text..."
                                />
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="p-2.5 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs">
                                <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase font-bold block mb-0.5">
                                  Original Text ({item.sourceLang || "Source"})
                                </span>
                                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 leading-relaxed font-normal">
                                  {item.sourceText || item.snippet || item.title}
                                </p>
                              </div>
                              <div className="p-2.5 rounded-xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 text-xs">
                                <span className="text-[10px] omni-accent-text uppercase font-bold block mb-0.5">
                                  Translated Text ({item.targetLang || "Translation"})
                                </span>
                                <p className="omni-accent-text font-medium line-clamp-2 leading-relaxed">
                                  {item.translatedText || item.snippet || item.title}
                                </p>
                              </div>
                            </>
                          )}
                        </div>
                      ) : (
                        <>
                          <h4 className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface group-hover:omni-accent-text transition-colors line-clamp-2 mb-1">
                            {item.title}
                          </h4>
                          {item.snippet && (
                            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 mb-3 leading-relaxed">
                              {item.snippet}
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    {/* Item Actions */}
                    <div 
                      className="pt-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs"
                      onClick={e => e.stopPropagation()}
                    >
                      {isEditingThisTranslation ? (
                        <div className="flex items-center gap-2 w-full justify-end">
                          <button
                            onClick={() => handleSaveTranslation(item)}
                            disabled={isSavingTranslation}
                            className="px-3 py-1.5 rounded-lg omni-accent-bg hover:opacity-90 font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Save</span>
                          </button>
                          <button
                            onClick={handleCancelEditTranslation}
                            className="px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium text-xs cursor-pointer"
                          >
                            <span>Cancel</span>
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleItemClick(item)}
                            className="omni-accent-text hover:omni-accent-text font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <span>Open</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleCopyText(item.id, item.translatedText || item.snippet || item.title)}
                              className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                              title="Copy text"
                            >
                              {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>

                            {isTranslation && (
                              <button
                                onClick={() => handleStartEditTranslation(item)}
                                className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text"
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
                                className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                                title="Download text file"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              onClick={() => setMovingItem(item)}
                              className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text"
                              title="Move to another folder"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => isTranslation ? handleDeleteTranslation(item) : handleRemoveItem(item)}
                              className={`px-1.5 py-1 rounded transition-colors cursor-pointer ${
                                confirmDeleteItemId === item.id
                                  ? "bg-red-500/20 text-red-400 text-[10px] font-semibold"
                                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-red-400"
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
                    className="p-3.5 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-[var(--omni-accent)]/35 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 shrink-0">
                          {item.type}
                        </span>
                        {isTranslation && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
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
                              className="w-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs text-light-on-surface dark:text-dark-on-surface border border-[var(--omni-accent)]/35 rounded-lg px-2.5 py-1"
                              placeholder="Original text"
                            />
                            <input
                              type="text"
                              value={editTranslatedText}
                              onChange={e => setEditTranslatedText(e.target.value)}
                              className="w-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-xs omni-accent-text border border-[var(--omni-accent)]/35 rounded-lg px-2.5 py-1"
                              placeholder="Translated text"
                            />
                          </div>
                        ) : (
                          <>
                            <h4 className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface group-hover:omni-accent-text truncate">
                              {item.title}
                            </h4>
                            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate mt-0.5">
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
                      <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono hidden sm:inline">
                        {item.timestamp ? new Date(item.timestamp).toLocaleDateString() : ""}
                      </span>

                      {isEditingThisTranslation ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleSaveTranslation(item)}
                            disabled={isSavingTranslation}
                            className="px-2.5 py-1 rounded omni-accent-bg hover:opacity-90 text-xs font-bold flex items-center gap-1"
                          >
                            <Save className="w-3 h-3" /> Save
                          </button>
                          <button
                            onClick={handleCancelEditTranslation}
                            className="px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleItemClick(item)}
                            className="text-xs omni-accent-text hover:omni-accent-text font-semibold px-2 py-1"
                          >
                            Open
                          </button>

                          <button
                            onClick={() => handleCopyText(item.id, item.translatedText || item.snippet || item.title)}
                            className="p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                            title="Copy text"
                          >
                            {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>

                          {isTranslation && (
                            <button
                              onClick={() => handleStartEditTranslation(item)}
                              className="p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text"
                              title="Edit translation"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            onClick={() => setMovingItem(item)}
                            className="p-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text"
                            title="Move to another folder"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => isTranslation ? handleDeleteTranslation(item) : handleRemoveItem(item)}
                            className={`px-1.5 py-1 rounded transition-colors cursor-pointer ${
                              confirmDeleteItemId === item.id
                                ? "bg-red-500/20 text-red-400 text-[10px] font-semibold"
                                : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-red-400"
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
          <div className="w-full max-w-md p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 relative">
            <button
              onClick={() => setIsCreating(false)}
              className="absolute top-4 right-4 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 flex items-center justify-center omni-accent-text">
                <FolderPlus className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface">Create New Folder</h3>
            </div>

            <form onSubmit={handleCreateFolder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">Folder Name</label>
                <input
                  type="text"
                  value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  placeholder="e.g. Thesis Research, Telugu Translations, Exam Notes"
                  required
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs text-white placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-[var(--omni-accent)]/35"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">Folder Type / Category</label>
                <select
                  value={newFolderCategory}
                  onChange={e => setNewFolderCategory(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs text-white focus:outline-none focus:border-[var(--omni-accent)]/35"
                >
                  {FOLDER_CATEGORIES.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">Folder Accent Color</label>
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

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl omni-accent-bg hover:opacity-90 font-bold text-xs cursor-pointer"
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
          <div className="w-full max-w-sm p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 relative">
            <button
              onClick={() => setMovingItem(null)}
              className="absolute top-4 right-4 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <ArrowRightLeft className="w-4 h-4 omni-accent-text" />
              <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">Move Item</h3>
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4 line-clamp-1">
              Select target folder for: <strong className="text-light-on-surface dark:text-dark-on-surface">{movingItem.title}</strong>
            </p>

            <div className="space-y-1.5 max-h-56 overflow-y-auto mb-5">
              {folders.filter(f => f.id !== activeFolderId).map(f => (
                <button
                  key={f.id}
                  onClick={() => setTargetMoveFolderId(f.id)}
                  className={`w-full p-2.5 rounded-xl text-left text-xs font-medium flex items-center justify-between cursor-pointer border ${
                    targetMoveFolderId === f.id
                      ? "bg-[var(--omni-accent-soft)] border-[var(--omni-accent)]/35 omni-accent-text font-bold"
                      : "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <Folder className="w-3.5 h-3.5 omni-accent-text shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </div>
                  {targetMoveFolderId === f.id && <Check className="w-3.5 h-3.5 omni-accent-text" />}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setMovingItem(null)}
                className="px-3 py-1.5 rounded-xl text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                Cancel
              </button>
              <button
                onClick={handleMoveItemConfirm}
                disabled={!targetMoveFolderId}
                className="px-4 py-1.5 rounded-xl omni-accent-bg hover:omni-accent-bg disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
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
          <div className="w-full max-w-lg p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 relative">
            <button
              onClick={() => setPreviewItem(null)}
              className="absolute top-4 right-4 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface p-1"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                {previewItem.type}
              </span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono">
                {previewItem.timestamp ? new Date(previewItem.timestamp).toLocaleString() : ""}
              </span>
            </div>

            <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface mb-4">{previewItem.title}</h3>

            {previewItem.sourceText && (
              <div className="mb-3 p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase font-bold block mb-1">Source Text ({previewItem.sourceLang})</span>
                <p className="text-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">{previewItem.sourceText}</p>
              </div>
            )}

            {previewItem.translatedText && (
              <div className="mb-4 p-3 rounded-xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35">
                <span className="text-[10px] omni-accent-text uppercase font-bold block mb-1">Translation ({previewItem.targetLang})</span>
                <p className="text-xs omni-accent-text leading-relaxed font-medium">{previewItem.translatedText}</p>
              </div>
            )}

            {previewItem.snippet && !previewItem.sourceText && (
              <div className="mb-4 p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">{previewItem.snippet}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <button
                onClick={() => handleCopyText(previewItem.id, previewItem.translatedText || previewItem.snippet || previewItem.title)}
                className="px-3.5 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                {copiedId === previewItem.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedId === previewItem.id ? "Copied!" : "Copy Content"}</span>
              </button>

              <button
                onClick={() => setPreviewItem(null)}
                className="px-4 py-2 rounded-xl omni-accent-bg hover:opacity-90 font-bold text-xs cursor-pointer"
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
