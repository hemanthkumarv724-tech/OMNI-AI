import React, { useState, useEffect } from "react";
import {
  Palette, Sliders, Sparkles, Shield,
  Check, Trash2, PauseCircle, PlayCircle,
  Download, ArrowLeft, Moon, Sun
} from "lucide-react";
import { SearchSettings } from "../types";

interface SettingsViewProps {
  theme: 'light' | 'dark';
  settings: SearchSettings;
  onUpdateSettings: (s: SearchSettings) => void;
  onClose?: () => void;
}

const ACCENT_OPTIONS = [
  { label: "Black & White", color: "#0A0A0A" },
  { label: "Grey", color: "#6B7280" },
  { label: "Terracotta", color: "#C96442" },
  { label: "Slate", color: "#5B6B7F" },
  { label: "Forest", color: "#3F6E57" },
  { label: "Plum", color: "#7B5EA7" },
  { label: "Ocean", color: "#3B6E8C" }
];

export default function SettingsView({ theme, settings, onUpdateSettings, onClose }: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<'appearance' | 'search' | 'ai' | 'privacy'>('appearance');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [historyStatus, setHistoryStatus] = useState<string | null>(null);
  const [localSettings, setLocalSettings] = useState<SearchSettings>({
    safeSearch: settings.safeSearch || 'moderate',
    region: settings.region || 'US',
    language: settings.language || 'en',
    theme: theme,
    trackingEnabled: settings.trackingEnabled !== false,
    aiAutoAnswer: settings.aiAutoAnswer !== false,
    historyPaused: settings.historyPaused || false,
    accentColor: settings.accentColor || '#0A0A0A',
    fontSize: settings.fontSize || 'base',
    resultsPerPage: settings.resultsPerPage || 10,
    openInNewTab: settings.openInNewTab !== false,
    aiModel: settings.aiModel || 'gemini-3.5-flash-lite',
    responseLength: settings.responseLength || 'balanced',
    aiTone: settings.aiTone || 'academic',
    citations: settings.citations !== false,
    personalization: settings.personalization !== false
  });

  useEffect(() => {
    setLocalSettings(prev => ({ ...prev, theme }));
  }, [theme]);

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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10" id="settings-view">
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <p className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
            Preferences &amp; Controls
          </p>
          <h1 className="text-3xl font-medium font-display text-light-on-surface dark:text-dark-on-surface">
            Settings
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Choose your reading theme, accent color, search defaults, and privacy controls.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(savedSuccess || historyStatus) && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium">
              <Check className="w-3.5 h-3.5 text-success" />
              <span>{historyStatus || "Saved"}</span>
            </span>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-xs font-medium text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1.5 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3 mb-8 overflow-x-auto">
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
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? "bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-semibold"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
              }`}
              id={`tab-settings-${tab.id}`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? "omni-accent-text" : ""}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Content Surface */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
        {/* 1. APPEARANCE TAB */}
        {activeTab === 'appearance' && (
          <div className="space-y-8">
            <div>
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                Color Theme
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4">
                Updates every page instantly across OMNI.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                {/* Light Preview Card */}
                <button
                  type="button"
                  onClick={() => updateField('theme', 'light')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    localSettings.theme === 'light'
                      ? "border-[var(--omni-accent)] ring-1 ring-[var(--omni-accent)] bg-light-surface-container-low/50 dark:bg-dark-surface-container-high/40"
                      : "border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline"
                  }`}
                  id="btn-theme-preview-light"
                >
                  <div className="rounded-lg p-3 mb-3 border border-[#E5E5E5]" style={{ backgroundColor: '#FFFFFF' }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="w-10 h-2 rounded-full" style={{ backgroundColor: '#0A0A0A' }} />
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#0A0A0A' }} />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 w-4/5 rounded-full" style={{ backgroundColor: '#D4D4D4' }} />
                      <div className="h-2 w-3/5 rounded-full" style={{ backgroundColor: '#E5E5E5' }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                      <Sun className="w-4 h-4 omni-accent-text" />
                      <span>White (Light)</span>
                    </span>
                    {localSettings.theme === 'light' && <Check className="w-4 h-4 omni-accent-text" />}
                  </div>
                </button>

                {/* Dark Preview Card */}
                <button
                  type="button"
                  onClick={() => updateField('theme', 'dark')}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    localSettings.theme === 'dark'
                      ? "border-[var(--omni-accent)] ring-1 ring-[var(--omni-accent)] bg-light-surface-container-low/50 dark:bg-dark-surface-container-high/40"
                      : "border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline"
                  }`}
                  id="btn-theme-preview-dark"
                >
                  <div className="rounded-lg p-3 mb-3 border border-[#2A2A2A]" style={{ backgroundColor: '#0A0A0A' }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="w-10 h-2 rounded-full" style={{ backgroundColor: '#FAFAFA' }} />
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: '#FAFAFA' }} />
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 w-4/5 rounded-full" style={{ backgroundColor: '#404040' }} />
                      <div className="h-2 w-3/5 rounded-full" style={{ backgroundColor: '#2A2A2A' }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-light-on-surface dark:text-dark-on-surface">
                      <Moon className="w-4 h-4 omni-accent-text" />
                      <span>Black (Dark)</span>
                    </span>
                    {localSettings.theme === 'dark' && <Check className="w-4 h-4 omni-accent-text" />}
                  </div>
                </button>
              </div>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-6">
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                Accent Color
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4">
                Default is Black &amp; White. Pick an optional accent tint anytime.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {ACCENT_OPTIONS.map(opt => {
                  const selected = (localSettings.accentColor || '#0A0A0A') === opt.color;
                  return (
                    <button
                      key={opt.color}
                      type="button"
                      onClick={() => updateField('accentColor', opt.color)}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        selected
                          ? "border-[var(--omni-accent)] bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface"
                          : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      }`}
                      title={opt.label}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 flex items-center justify-center"
                        style={{ backgroundColor: opt.color }}
                      >
                        {selected && <Check className="w-2.5 h-2.5 text-white" />}
                      </span>
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-6">
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                Reading Size
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-4">
                Scale typography comfortably across all pages.
              </p>
              <div className="flex items-center gap-2 max-w-sm">
                {(['sm', 'base', 'lg'] as const).map(size => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => updateField('fontSize', size)}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      localSettings.fontSize === size
                        ? "omni-accent-bg border-transparent"
                        : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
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
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                SafeSearch Content Filter
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                Filter explicit content from search results.
              </p>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {(['strict', 'moderate', 'off'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateField('safeSearch', mode)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                      localSettings.safeSearch === mode
                        ? "omni-accent-bg border-transparent"
                        : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5">
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                Search Region
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                Tailor regional relevancy for local weather, news, and information.
              </p>
              <select
                value={localSettings.region}
                onChange={(e) => updateField('region', e.target.value)}
                className="w-full max-w-xs p-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-xs font-medium"
              >
                <option value="US">United States (Global)</option>
                <option value="IN">India (Hyderabad / National)</option>
                <option value="UK">United Kingdom</option>
                <option value="DE">Germany (Europe)</option>
                <option value="JP">Japan</option>
                <option value="AU">Australia</option>
              </select>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-0.5">
                  Open Links in New Tab
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Launch external websites in a separate browser tab.
                </p>
              </div>
              <input
                type="checkbox"
                checked={localSettings.openInNewTab !== false}
                onChange={(e) => updateField('openInNewTab', e.target.checked)}
                className="w-4 h-4 accent-[var(--omni-accent)] cursor-pointer"
              />
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-0.5">
                  Results Per Page
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Number of search snippets shown per query view.
                </p>
              </div>
              <select
                value={localSettings.resultsPerPage || 10}
                onChange={(e) => updateField('resultsPerPage', Number(e.target.value))}
                className="p-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface text-xs font-medium"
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
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                Active Model
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                Select the underlying model used for search answers and chat.
              </p>
              <div className="space-y-2 max-w-md">
                {[
                  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash Lite', desc: 'Low-latency search answers, translation, and chat' },
                  { id: 'gemini-helium', name: 'Gemini Helium', desc: 'Deeper reasoning and multi-step explanations' },
                  { id: 'omni-neural-ultra', name: 'Omni Direct', desc: 'Balanced speed and clarity for everyday queries' }
                ].map(m => {
                  const selected = localSettings.aiModel === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateField('aiModel', m.id)}
                      className={`w-full text-left p-3.5 rounded-xl border cursor-pointer transition-colors ${
                        selected
                          ? "border-[var(--omni-accent)] bg-[var(--omni-accent-soft)] text-light-on-surface dark:text-dark-on-surface"
                          : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">{m.name}</span>
                        {selected && <Check className="w-4 h-4 omni-accent-text" />}
                      </div>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">{m.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5">
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                Response Length
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                Control depth and detail of direct answers.
              </p>
              <div className="grid grid-cols-3 gap-2.5 max-w-md">
                {(['concise', 'balanced', 'comprehensive'] as const).map(len => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => updateField('responseLength', len)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                      localSettings.responseLength === len
                        ? "omni-accent-bg border-transparent"
                        : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                    }`}
                  >
                    {len}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5">
              <h3 className="text-base font-medium font-display text-light-on-surface dark:text-dark-on-surface mb-1">
                Tone &amp; Style
              </h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
                Adjust how answers are phrased.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-lg">
                {(['neutral', 'academic', 'creative', 'direct'] as const).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updateField('aiTone', t)}
                    className={`py-2 px-3 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                      localSettings.aiTone === t
                        ? "omni-accent-bg border-transparent"
                        : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-0.5">
                  Include Citations
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Show source links beneath supported answers.
                </p>
              </div>
              <input
                type="checkbox"
                checked={localSettings.citations !== false}
                onChange={(e) => updateField('citations', e.target.checked)}
                className="w-4 h-4 accent-[var(--omni-accent)] cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* 4. PRIVACY & SECURITY TAB */}
        {activeTab === 'privacy' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-0.5">
                  Pause Search History
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  When paused, new searches will not be recorded to this account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateField('historyPaused', !localSettings.historyPaused)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                  localSettings.historyPaused
                    ? "border-[var(--omni-accent)] bg-[var(--omni-accent-soft)] omni-accent-text"
                    : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                }`}
              >
                {localSettings.historyPaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                <span>{localSettings.historyPaused ? "Resume History" : "Pause History"}</span>
              </button>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-0.5">
                  Personalized Recommendations
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tailor suggestions based on your recent searches.
                </p>
              </div>
              <input
                type="checkbox"
                checked={localSettings.personalization !== false}
                onChange={(e) => updateField('personalization', e.target.checked)}
                className="w-4 h-4 accent-[var(--omni-accent)] cursor-pointer"
              />
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-0.5">
                  Clear Search &amp; AI History
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Permanently remove past searches and saved conversation history.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearHistory}
                className="px-3.5 py-2 rounded-lg border border-light-error/30 dark:border-dark-error/30 text-light-error dark:text-dark-error hover:bg-light-error/10 dark:hover:bg-dark-error/10 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All History</span>
              </button>
            </div>

            <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mb-0.5">
                  Export Settings
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Download a JSON file containing your current preferences.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportData}
                className="px-3.5 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <Download className="w-3.5 h-3.5 omni-accent-text" />
                <span>Export Data</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
