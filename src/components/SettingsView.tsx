import React, { useState } from "react";
import { 
  Settings, Palette, Sliders, Sparkles, Shield, 
  Check, Trash2, PauseCircle, PlayCircle, ExternalLink,
  Download, ArrowLeft, RefreshCw, Moon, Sun
} from "lucide-react";
import { SearchSettings } from "../types";

interface SettingsViewProps {
  theme: 'light' | 'dark';
  settings: SearchSettings;
  onUpdateSettings: (s: SearchSettings) => void;
  onClose?: () => void;
}

export default function SettingsView({ theme, settings, onUpdateSettings, onClose }: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<'appearance' | 'search' | 'ai' | 'privacy'>('appearance');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [historyStatus, setHistoryStatus] = useState<string | null>(null);
  const [localSettings, setLocalSettings] = useState<SearchSettings>({
    safeSearch: settings.safeSearch || 'moderate',
    region: settings.region || 'US',
    language: settings.language || 'en',
    theme: settings.theme || theme,
    trackingEnabled: settings.trackingEnabled !== false,
    aiAutoAnswer: settings.aiAutoAnswer !== false,
    historyPaused: settings.historyPaused || false,
    accentColor: settings.accentColor || '#06b6d4',
    fontSize: settings.fontSize || 'base',
    resultsPerPage: settings.resultsPerPage || 10,
    openInNewTab: settings.openInNewTab !== false,
    aiModel: settings.aiModel || 'gemini-3.5-flash-lite',
    responseLength: settings.responseLength || 'balanced',
    aiTone: settings.aiTone || 'academic',
    citations: settings.citations !== false,
    personalization: settings.personalization !== false
  });

  const isDark = theme === "dark";

  const updateField = <K extends keyof SearchSettings>(field: K, value: SearchSettings[K]) => {
    const updated = { ...localSettings, [field]: value };
    setLocalSettings(updated);
    onUpdateSettings(updated);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleClearHistory = async () => {
    try {
      localStorage.removeItem("omni_guest_history");
      const token = localStorage.getItem("search_token");
      const res = await fetch("/api/history", {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      setHistoryStatus(res.ok ? "History cleared successfully." : "Unable to clear history.");
      setTimeout(() => setHistoryStatus(null), 3000);
    } catch (e) {
      console.error(e);
      setHistoryStatus("Unable to clear history.");
      setTimeout(() => setHistoryStatus(null), 3000);
    }
  };

  const handleExportData = () => {
    const data = {
      settings: localSettings,
      exportedAt: new Date().toISOString(),
      platform: "Omni AI"
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Omni_Settings_Export_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const accentOptions = [
    { label: "Cyan", color: "#06b6d4" },
    { label: "Electric Blue", color: "#3b82f6" },
    { label: "Purple", color: "#8b5cf6" },
    { label: "Emerald", color: "#10b981" },
    { label: "Amber", color: "#f59e0b" },
    { label: "Rose", color: "#f43f5e" }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="settings-view">
      
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/60">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mb-1.5">
            <Settings className="w-3.5 h-3.5" />
            <span>Preferences & Controls</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white">System Settings</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Personalize search algorithms, neural AI models, appearance themes, and security controls.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(savedSuccess || historyStatus) && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-medium">
              <Check className="w-3.5 h-3.5 text-success" />
              <span>{historyStatus || "Saved"}</span>
            </span>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 mb-6 overflow-x-auto">
        {[
          { id: 'appearance', label: 'Appearance', icon: Palette },
          { id: 'search', label: 'Search Engine', icon: Sliders },
          { id: 'ai', label: 'AI Preferences', icon: Sparkles },
          { id: 'privacy', label: 'Privacy & Security', icon: Shield }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-cyan-600 text-white shadow-md shadow-cyan-600/25"
                  : isDark
                    ? "bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                    : "bg-white text-slate-600 hover:text-slate-900 border border-slate-200"
              }`}
              id={`tab-settings-${tab.id}`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className={`p-6 rounded-2xl border ${
        isDark ? "bg-slate-900/80 border-slate-800" : "bg-white border-slate-200 shadow-sm"
      }`}>
        
        {/* 1. APPEARANCE TAB */}
        {activeTab === 'appearance' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-200 mb-1">Theme Mode</h3>
              <p className="text-xs text-slate-400 mb-3">Choose between high-contrast dark futuristic mode and clean daylight mode.</p>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                <button
                  type="button"
                  onClick={() => updateField('theme', 'dark')}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer font-semibold text-xs transition-all ${
                    localSettings.theme === 'dark' ? "bg-cyan-500/15 border-cyan-500 text-cyan-300" : "border-slate-800 text-slate-400 hover:bg-slate-800"
                  }`}
                >
                  <Moon className="w-4 h-4 text-cyan-400" />
                  <span>Futuristic Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField('theme', 'light')}
                  className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer font-semibold text-xs transition-all ${
                    localSettings.theme === 'light' ? "bg-cyan-500/15 border-cyan-500 text-cyan-300" : "border-slate-800 text-slate-400 hover:bg-slate-800"
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Clean Light</span>
                </button>
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-5">
              <h3 className="text-sm font-bold text-slate-200 mb-1">Accent Highlight Color</h3>
              <p className="text-xs text-slate-400 mb-3">Select the primary glowing neon tint for interactive buttons and focused states.</p>
              <div className="flex items-center gap-3">
                {accentOptions.map(opt => (
                  <button
                    key={opt.color}
                    type="button"
                    onClick={() => updateField('accentColor', opt.color)}
                    className={`w-8 h-8 rounded-full cursor-pointer transition-transform flex items-center justify-center ${
                      localSettings.accentColor === opt.color ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-slate-900" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: opt.color }}
                    title={opt.label}
                  >
                    {localSettings.accentColor === opt.color && <Check className="w-4 h-4 text-white" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-5">
              <h3 className="text-sm font-bold text-slate-200 mb-1">Interface Font Scaling</h3>
              <p className="text-xs text-slate-400 mb-3">Adjust UI typography sizing for optimal reading on your display.</p>
              <div className="flex items-center gap-2 max-w-sm">
                {(['sm', 'base', 'lg'] as const).map(size => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => updateField('fontSize', size)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer uppercase ${
                      localSettings.fontSize === size
                        ? "bg-cyan-600 text-white border-cyan-500"
                        : "border-slate-800 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {size === 'sm' ? 'Compact' : size === 'base' ? 'Standard' : 'Spacious'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. SEARCH ENGINE TAB */}
        {activeTab === 'search' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-200 mb-1">SafeSearch Content Filter</h3>
              <p className="text-xs text-slate-400 mb-3">Filter explicit or adult content from search results.</p>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {(['strict', 'moderate', 'off'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateField('safeSearch', mode)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold capitalize border transition-all cursor-pointer ${
                      localSettings.safeSearch === mode
                        ? "bg-cyan-600 text-white border-cyan-500"
                        : "border-slate-800 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-5">
              <h3 className="text-sm font-bold text-slate-200 mb-1">Search Region</h3>
              <p className="text-xs text-slate-400 mb-2">Tailor regional relevancy for local weather, news, and campus info.</p>
              <select
                value={localSettings.region}
                onChange={(e) => updateField('region', e.target.value)}
                className="w-full max-w-xs p-2.5 rounded-xl border border-slate-800 bg-slate-950 text-slate-200 text-xs font-semibold outline-none"
              >
                <option value="US">United States (Global)</option>
                <option value="IN">India (Hyderabad / National)</option>
                <option value="UK">United Kingdom</option>
                <option value="DE">Germany (Europe)</option>
                <option value="JP">Japan</option>
                <option value="AU">Australia</option>
              </select>
            </div>

            <div className="border-t border-slate-800/60 pt-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-0.5">Open Links in New Tab</h3>
                <p className="text-xs text-slate-400">Launch outbound external websites in a secondary browser window.</p>
              </div>
              <input
                type="checkbox"
                checked={localSettings.openInNewTab !== false}
                onChange={(e) => updateField('openInNewTab', e.target.checked)}
                className="w-4 h-4 accent-cyan-500 cursor-pointer"
              />
            </div>

            <div className="border-t border-slate-800/60 pt-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-0.5">Results Per Page</h3>
                <p className="text-xs text-slate-400">Number of search snippets shown per query view.</p>
              </div>
              <select
                value={localSettings.resultsPerPage || 10}
                onChange={(e) => updateField('resultsPerPage', Number(e.target.value))}
                className="p-2 rounded-xl border border-slate-800 bg-slate-950 text-slate-200 text-xs font-bold outline-none"
              >
                <option value={10}>10 results</option>
                <option value={20}>20 results</option>
                <option value={30}>30 results</option>
              </select>
            </div>
          </div>
        )}

        {/* 3. AI PREFERENCES TAB */}
        {activeTab === 'ai' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-200 mb-1">Active Neural Model Architecture</h3>
              <p className="text-xs text-slate-400 mb-3">Select the underlying Gemini engine used to compute multi-hop syntheses.</p>
              <div className="space-y-2 max-w-md">
                {[
                  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash Lite (Fast)', desc: 'Low-latency search synthesis, translation, and chat' },
                  { id: 'gemini-helium', name: 'Gemini Helium (Balanced)', desc: 'Deeper reasoning and multi-step explanations' },
                  { id: 'omni-neural-ultra', name: 'Omni Neural Ultra (Direct)', desc: 'Optimized low-latency neural synthesis' }
                ].map(m => (
                  <div
                    key={m.id}
                    onClick={() => updateField('aiModel', m.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      localSettings.aiModel === m.id
                        ? "bg-cyan-500/15 border-cyan-500 text-white"
                        : "border-slate-800 text-slate-300 hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">{m.name}</span>
                      {localSettings.aiModel === m.id && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">{m.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-5">
              <h3 className="text-sm font-bold text-slate-200 mb-1">AI Response Length</h3>
              <p className="text-xs text-slate-400 mb-2">Control depth and verbosity of instant answer overviews.</p>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {(['concise', 'balanced', 'comprehensive'] as const).map(len => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => updateField('responseLength', len)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold capitalize border transition-all cursor-pointer ${
                      localSettings.responseLength === len
                        ? "bg-cyan-600 text-white border-cyan-500"
                        : "border-slate-800 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {len}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-5">
              <h3 className="text-sm font-bold text-slate-200 mb-1">Tone & Persona</h3>
              <p className="text-xs text-slate-400 mb-2">Adjust conversational delivery style.</p>
              <div className="grid grid-cols-4 gap-2 max-w-lg">
                {(['neutral', 'academic', 'creative', 'direct'] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updateField('aiTone', t)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-bold capitalize border transition-all cursor-pointer ${
                      localSettings.aiTone === t
                        ? "bg-purple-600 text-white border-purple-500"
                        : "border-slate-800 text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-0.5">Include Footnote Citations</h3>
                <p className="text-xs text-slate-400">Append inline academic numbers linking directly to authoritative sources.</p>
              </div>
              <input
                type="checkbox"
                checked={localSettings.citations !== false}
                onChange={(e) => updateField('citations', e.target.checked)}
                className="w-4 h-4 accent-cyan-500 cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 4. PRIVACY & SECURITY TAB */}
        {activeTab === 'privacy' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-0.5">Pause Search & Activity History</h3>
                <p className="text-xs text-slate-400">When paused, upcoming searches will not be logged to this device or account.</p>
              </div>
              <button
                onClick={() => updateField('historyPaused', !localSettings.historyPaused)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                  localSettings.historyPaused
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                    : "border-slate-800 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {localSettings.historyPaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                <span>{localSettings.historyPaused ? "Resume History" : "Pause History"}</span>
              </button>
            </div>

            <div className="border-t border-slate-800/60 pt-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-0.5">Personalized Recommendations</h3>
                <p className="text-xs text-slate-400">Tailor related search recommendations based on your recent activity.</p>
              </div>
              <input
                type="checkbox"
                checked={localSettings.personalization !== false}
                onChange={(e) => updateField('personalization', e.target.checked)}
                className="w-4 h-4 accent-cyan-500 cursor-pointer"
              />
            </div>

            <div className="border-t border-slate-800/60 pt-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-0.5">Clear Search & AI History</h3>
                <p className="text-xs text-slate-400">Permanently delete all past search queries, translations, and chat memories.</p>
              </div>
              <button
                onClick={handleClearHistory}
                className="px-3.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/25 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All History</span>
              </button>
            </div>

            <div className="border-t border-slate-800/60 pt-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-200 mb-0.5">Data Portability & Export</h3>
                <p className="text-xs text-slate-400">Download a JSON archive of your preferences, bookmarks, and search configurations.</p>
              </div>
              <button
                onClick={handleExportData}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Export Data</span>
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
