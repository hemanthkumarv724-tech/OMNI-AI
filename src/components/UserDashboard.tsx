import React, { useState, useEffect } from "react";
import { 
  History, Trash2, Download, Search, Sparkles, Image as ImageIcon, 
  Mic, User, Calendar, ShieldAlert, KeyRound, Check, FileText, Globe
} from "lucide-react";
import { SearchHistoryItem, UserProfile, SearchSettings } from "../types";

interface UserDashboardProps {
  user: UserProfile | null;
  theme: 'light' | 'dark';
  settings: SearchSettings;
  onUpdateSettings: (s: SearchSettings) => void;
  onBackHome: () => void;
  onSelectQuery?: (query: string, mode: 'web' | 'ai') => void;
}

export default function UserDashboard({ user, theme, settings, onUpdateSettings, onBackHome, onSelectQuery }: UserDashboardProps) {
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'text' | 'voice' | 'image'>('all');
  const [activeTab, setActiveTab] = useState<'history' | 'security' | 'files'>('history');
  const [copiedKey, setCopiedKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    loadHistory();
  }, [user]);

  const loadHistory = () => {
    setLoading(true);
    const token = localStorage.getItem("search_token");
    if (user && token) {
      fetch("/api/history", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => (res.ok ? res.json() : []))
        .then(data => {
          setHistory(Array.isArray(data) ? data : []);
          setLoading(false);
        })
        .catch(err => {
          console.error("Error loading search history:", err);
          setHistory([]);
          setLoading(false);
        });
    } else {
      try {
        const guestHist = JSON.parse(localStorage.getItem("omni_guest_history") || "[]");
        setHistory(Array.isArray(guestHist) ? guestHist : []);
      } catch (e) {
        console.error(e);
        setHistory([]);
      }
      setLoading(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    const token = localStorage.getItem("search_token");
    if (user && token) {
      try {
        const res = await fetch(`/api/history/${id}`, {
          method: "DELETE",
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          setHistory(prev => prev.filter(h => h.id !== id));
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      const updated = history.filter(h => h.id !== id);
      setHistory(updated);
      localStorage.setItem("omni_guest_history", JSON.stringify(updated));
    }
  };

  const handleClearAllHistory = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      setTimeout(() => setConfirmClearAll(false), 4000);
      return;
    }
    setConfirmClearAll(false);
    const token = localStorage.getItem("search_token");
    if (user && token) {
      try {
        const res = await fetch("/api/history", {
          method: "DELETE",
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          setHistory([]);
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      setHistory([]);
      localStorage.removeItem("omni_guest_history");
    }
  };

  const handleDownloadHistory = () => {
    const userName = user?.name || "Omni Guest";
    const headerText = `OMNI AI SEARCH - HISTORY EXPORT\nUser: ${userName}\nDate: ${new Date().toLocaleString()}\n==========================================\n\n`;
    const bodyText = history.map((h, i) => `${i+1}. [${new Date(h.timestamp).toLocaleString()}] (${h.type.toUpperCase()}/${h.mode.toUpperCase()}) "${h.query}"`).join("\n");
    
    const blob = new Blob([headerText + bodyText], { type: 'text/plain' });
    const element = document.createElement("a");
    element.href = URL.createObjectURL(blob);
    element.download = `${userName.toLowerCase().replace(/\s+/g, "_")}_omni_history.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const copyApiKeyToken = () => {
    navigator.clipboard.writeText("sk_omnisearch_2026_x87y213h908a79fd87s9");
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const isDark = theme === "dark";

  const filteredHistory = history.filter(h => {
    if (filterType === 'all') return true;
    return h.type === filterType;
  });

  // Calculate metrics
  const textCount = history.filter(h => h.type === 'text').length;
  const voiceCount = history.filter(h => h.type === 'voice').length;
  const imgCount = history.filter(h => h.type === 'image').length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="user-dashboard-view">
      
      {/* Title & User Bio Panel */}
      <div className={`p-6 rounded-2xl border mb-8 flex flex-col md:flex-row items-center justify-between gap-6 text-left ${
        isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-4">
          <img 
            src={user?.avatarUrl || "https://api.dicebear.com/7.x/adventurer/svg?seed=user"} 
            alt="User avatar large" 
            className="w-16 h-16 rounded-2xl border-2 border-blue-500/20 bg-slate-800 shadow-md"
          />
          <div>
            <h2 className="text-xl font-bold font-display">{user?.name || "OmniSearch Guest"}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
            <div className="flex items-center gap-1.5 mt-2 text-[10px] text-slate-500 font-mono">
              <Calendar className="w-3.5 h-3.5" />
              Member since {user?.joinedDate ? new Date(user.joinedDate).toLocaleDateString() : "July 2026"}
            </div>
          </div>
        </div>

        {/* Search Statistics */}
        <div className="flex gap-4 sm:gap-6 min-w-max">
          <div className="text-center px-4 py-2 bg-blue-500/5 rounded-xl border border-blue-500/10">
            <span className="text-[10px] text-slate-500 font-mono uppercase">Searches</span>
            <p className="text-xl font-bold text-blue-500 mt-0.5">{history.length || user?.searchCount || 0}</p>
          </div>
          <div className="text-center px-4 py-2 bg-purple-500/5 rounded-xl border border-purple-500/10">
            <span className="text-[10px] text-slate-500 font-mono uppercase">Voice Runs</span>
            <p className="text-xl font-bold text-purple-500 mt-0.5">{voiceCount}</p>
          </div>
          <div className="text-center px-4 py-2 bg-emerald-500/5 rounded-xl border border-emerald-500/10">
            <span className="text-[10px] text-slate-500 font-mono uppercase">Image Scans</span>
            <p className="text-xl font-bold text-emerald-500 mt-0.5">{imgCount}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left dashboard navigation links */}
        <div className="col-span-12 lg:col-span-3 space-y-2 text-left">
          {[
            { id: 'history', label: 'Search Activity', icon: History },
            { id: 'security', label: 'Keys & Security', icon: KeyRound },
            { id: 'files', label: 'Saved Uploads', icon: ImageIcon }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  active 
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/15" 
                    : (isDark ? "text-slate-400 hover:text-slate-200 hover:bg-slate-900" : "text-slate-600 hover:text-slate-900 hover:bg-slate-50")
                }`}
                id={`btn-dash-tab-${tab.id}`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {tab.label}
              </button>
            );
          })}

          <div className="pt-6 border-t border-slate-800/40 mt-6">
            <button
              onClick={onBackHome}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-center transition-all border cursor-pointer ${
                isDark 
                  ? "bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800" 
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
              id="btn-dash-back-home"
            >
              Back to Search Home
            </button>
          </div>
        </div>

        {/* Right dashboard content dynamic viewport */}
        <div className="col-span-12 lg:col-span-9">
          
          {/* View: Search History timeline */}
          {activeTab === 'history' && (
            <div className={`p-6 rounded-2xl border text-left ${
              isDark ? "bg-slate-900/20 border-slate-800" : "bg-white border-slate-200"
            }`} id="dash-history-panel">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-800/35 pb-4">
                <div>
                  <h3 className="font-display font-bold text-sm">Search Activity Timelines</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Manage and audit your active search entries.</p>
                </div>

                {history.length > 0 && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleDownloadHistory}
                      className={`py-1.5 px-3 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isDark ? "hover:bg-slate-800 border-slate-800 text-slate-300" : "hover:bg-slate-100 border-slate-200 text-slate-700"
                      }`}
                      id="btn-download-history"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download Log
                    </button>
                    <button
                      onClick={handleClearAllHistory}
                      className={`py-1.5 px-3 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        confirmClearAll
                          ? "bg-red-500 text-white border-red-500"
                          : "bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-400"
                      }`}
                      id="btn-clear-all-history"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {confirmClearAll ? "Confirm Clear" : "Clear All"}
                    </button>
                  </div>
                )}
              </div>

              {/* Filters row */}
              <div className="flex items-center gap-1.5 mb-6 overflow-x-auto pb-1">
                <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 mr-2 shrink-0">Filter by</span>
                {[
                  { id: 'all', label: 'All Searches', icon: History },
                  { id: 'text', label: 'Text Input', icon: Search },
                  { id: 'voice', label: 'Voice Commands', icon: Mic },
                  { id: 'image', label: 'Image Scans', icon: ImageIcon }
                ].map((type) => {
                  const Icon = type.icon;
                  const active = filterType === type.id;
                  return (
                    <button
                      key={type.id}
                      onClick={() => setFilterType(type.id as any)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                        active
                          ? (isDark ? "bg-slate-800 text-blue-400 border border-slate-700/60" : "bg-slate-100 text-slate-800")
                          : "text-slate-500 hover:text-slate-400"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {type.label}
                    </button>
                  );
                })}
              </div>

              {/* Timeline feed */}
              {loading ? (
                <div className="py-12 text-center">
                  <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-xs text-slate-500">Loading history timeline...</p>
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="py-16 text-center">
                  <History className="w-12 h-12 text-slate-500 opacity-25 mx-auto mb-2" />
                  <p className="text-xs text-slate-400">No matching search logs found.</p>
                  <p className="text-[10px] text-slate-500 mt-1">Queries you perform while logged in will display here.</p>
                </div>
              ) : (
                <div className="relative border-l border-slate-800 pl-4 ml-2.5 space-y-6">
                  {filteredHistory.map((item) => {
                    return (
                      <div key={item.id} className="relative group/timeline animate-fade-in text-left">
                        {/* Bullet circle icon indicator */}
                        <div className={`absolute -left-[24.5px] top-1.5 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          item.type === 'voice' 
                            ? "bg-purple-950 border-purple-500 text-purple-400" 
                            : (item.type === 'image' ? "bg-emerald-950 border-emerald-500 text-emerald-400" : "bg-blue-950 border-blue-500 text-blue-400")
                        }`}>
                          <div className="w-1.5 h-1.5 rounded-full bg-current" />
                        </div>

                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <span className="text-[9px] font-mono font-bold uppercase tracking-wide text-slate-500">
                              {new Date(item.timestamp).toLocaleDateString()} {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            <h4 
                              onClick={() => onSelectQuery && onSelectQuery(item.query, item.mode)}
                              className="text-xs font-bold text-slate-200 mt-0.5 hover:text-blue-400 cursor-pointer transition-colors flex items-center gap-1.5 group/link"
                              title="Click to re-search this query"
                            >
                              "{item.query}"
                              <Search className="w-3 h-3 text-blue-400 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                            </h4>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-sm bg-slate-800 text-slate-400 uppercase tracking-wide">
                                {item.type} query
                              </span>
                              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-sm bg-slate-800 text-slate-400 uppercase tracking-wide">
                                {item.mode} mode
                              </span>
                            </div>
                          </div>

                          <button 
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover/timeline:opacity-100"
                            title="Delete Search Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* View: API Keys & Security */}
          {activeTab === 'security' && (
            <div className={`p-6 rounded-2xl border text-left space-y-6 ${
              isDark ? "bg-slate-900/20 border-slate-800" : "bg-white border-slate-200"
            }`} id="dash-security-panel">
              <div>
                <h3 className="font-display font-bold text-sm flex items-center gap-1.5">
                  <KeyRound className="w-4.5 h-4.5 text-blue-500" />
                  Developer API Access
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">Utilize your OmniSearch account capabilities via custom API tokens.</p>
              </div>

              {/* API Token Box */}
              <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                <label className="text-[10px] font-mono text-slate-400 uppercase tracking-wide">Your Active API Token</label>
                <div className="flex items-center gap-3 mt-1.5">
                  <input
                    type="password"
                    readOnly
                    value="sk_omnisearch_2239408fh9082h3u"
                    className="flex-1 bg-slate-900 border border-slate-800 text-xs p-2 rounded-lg font-mono text-slate-400 outline-none"
                  />
                  <button
                    onClick={copyApiKeyToken}
                    className="py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold cursor-pointer shrink-0 transition-all active:scale-95 flex items-center gap-1"
                  >
                    {copiedKey ? <Check className="w-3.5 h-3.5" /> : "Copy"}
                  </button>
                </div>
              </div>

              {/* Safety controls */}
              <div className="pt-4 border-t border-slate-800/40 space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-display">Privacy Controls</h4>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/20 border border-slate-800/40">
                    <div>
                      <h5 className="text-xs font-bold text-slate-200">SafeSearch Filtering Mode</h5>
                      <p className="text-[10px] text-slate-500 mt-0.5">Block explicit contents from display during web crawlers results parsing.</p>
                    </div>
                    <select
                      value={settings.safeSearch}
                      onChange={(e) => onUpdateSettings({ ...settings, safeSearch: e.target.value as any })}
                      className="bg-slate-900 border border-slate-800 text-xs p-1.5 rounded-lg outline-none text-slate-300"
                    >
                      <option value="strict">Strict</option>
                      <option value="moderate">Moderate</option>
                      <option value="off">Off</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/20 border border-slate-800/40">
                    <div>
                      <h5 className="text-xs font-bold text-slate-200">Active Search Logs Tracking</h5>
                      <p className="text-[10px] text-slate-500 mt-0.5">Disable standard histories caching to allow full anonymous search sandboxes.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.trackingEnabled}
                      onChange={(e) => onUpdateSettings({ ...settings, trackingEnabled: e.target.checked })}
                      className="w-4.5 h-4.5 text-blue-600 border-slate-800 rounded focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* View: Saved Files */}
          {activeTab === 'files' && (
            <div className={`p-6 rounded-2xl border text-left ${
              isDark ? "bg-slate-900/20 border-slate-800" : "bg-white border-slate-200"
            }`} id="dash-files-panel">
              <div className="mb-6 border-b border-slate-800/40 pb-4">
                <h3 className="font-display font-bold text-sm">Saved Uploads & Vision Scans</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">Manage photographic logs scanned during AI Lens visual inputs.</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {/* Simulated Scanned Assets */}
                {[
                  { id: 1, name: "workspace_setup.jpg", date: "3 hours ago", size: "1.4 MB", url: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=400&q=80" },
                  { id: 2, name: "smart_watch_runner.jpg", date: "1 day ago", size: "820 KB", url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80" },
                  { id: 3, name: "historical_landmark.jpg", date: "5 days ago", size: "3.1 MB", url: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=400&q=80" }
                ].map((file) => (
                  <div key={file.id} className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950/40 flex flex-col group relative">
                    <img src={file.url} alt={file.name} className="h-28 w-full object-cover" />
                    <div className="p-2.5">
                      <h5 className="text-[11px] font-bold truncate text-slate-200">{file.name}</h5>
                      <span className="text-[9px] font-mono text-slate-500 block mt-1">{file.date} • {file.size}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
