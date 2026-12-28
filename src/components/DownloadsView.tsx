import React, { useState, useEffect } from "react";
import { 
  Download, FileText, Image as ImageIcon, ExternalLink, 
  Trash2, RefreshCw, Folder, ArrowRight, Check, HardDrive,
  Sparkles, ShieldCheck, Copy
} from "lucide-react";
import { DownloadItem, AppView } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface DownloadsViewProps {
  theme: 'light' | 'dark';
  onNavigate: (view: AppView) => void;
}

export default function DownloadsView({ theme, onNavigate }: DownloadsViewProps) {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewBg, setPreviewBg] = useState<"transparent" | "white" | "dark">("white");
  const [copied, setCopied] = useState(false);

  const isDark = theme === "dark";

  const loadDownloads = () => {
    setLoading(true);
    fetch("/api/downloads")
      .then(async res => (res.ok ? res.json() : []))
      .then(data => {
        if (Array.isArray(data)) {
          setDownloads(data);
        }
      })
      .catch(e => console.error(e))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDownloads();
  }, []);

  const getIcon = (type?: string) => {
    if (type === "image") return ImageIcon;
    if (type === "pdf" || type === "doc") return FileText;
    return Download;
  };

  const handleCopySvg = async () => {
    try {
      const res = await fetch("/omni-logo-black.svg");
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy SVG:", err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="downloads-view">
      
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 mb-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Files & Brand Assets</span>
          </div>
          <h1 className="text-2xl font-medium font-display text-light-on-surface dark:text-dark-on-surface">Downloads & Brand Assets</h1>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            Access official OMNI brand logos, exported notes, cinematic renders, and study guides.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate("folders")}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Folder className="w-4 h-4 omni-accent-text" />
            <span>Open Workspace</span>
          </button>
        </div>
      </div>

      {/* ================= OFFICIAL OMNI LOGO EXPORTS (PIXEL-PERFECT) ================= */}
      <div className="mb-8 p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 backdrop-blur-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-5 border-b border-light-outline-variant dark:border-dark-outline-variant">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
                OFFICIAL ASSET
              </span>
              <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Pure Black (#000000) & White Vector</span>
            </div>
            <h2 className="text-lg font-bold text-light-on-surface dark:text-dark-on-surface mt-1">OMNI Brand Spiral Logo</h2>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              Original spiral preserved 100% pixel-for-pixel on transparent background. No text, no extra glow, clean sharp edges.
            </p>
          </div>

          {/* Background Preview Toggle */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant px-2 font-mono">PREVIEW ON:</span>
            <button
              onClick={() => setPreviewBg("white")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                previewBg === "white" 
                  ? "bg-white dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface shadow-sm" 
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              Plain White
            </button>
            <button
              onClick={() => setPreviewBg("transparent")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                previewBg === "transparent" 
                  ? "bg-light-surface-container dark:bg-dark-surface-container-high omni-accent-text shadow-sm" 
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              Transparent
            </button>
            <button
              onClick={() => setPreviewBg("dark")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                previewBg === "dark" 
                  ? "bg-white dark:bg-dark-surface-container text-white border border-light-outline-variant dark:border-dark-outline-variant" 
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              Galaxy Dark
            </button>
          </div>
        </div>

        {/* Logo Visual Presentation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
          
          {/* 1. Pure Black Spiral (#000000) Card */}
          <div className="flex flex-col items-center justify-between p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="w-full flex items-center justify-between pb-3 mb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-black ring-1 ring-[var(--omni-accent)]/40" />
                <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">Pure Black Logo (#000000)</span>
              </div>
              <span className="text-[10px] font-mono omni-accent-text">Transparent PNG / SVG</span>
            </div>

            {/* Live Interactive Preview Box */}
            <div 
              className={`w-full h-48 rounded-xl flex items-center justify-center p-6 border transition-all duration-300 relative overflow-hidden ${
                previewBg === "white" 
                  ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" 
                  : previewBg === "transparent"
                    ? "bg-[linear-gradient(45deg,#f0f0f0_25%,transparent_25%),linear-gradient(-45deg,#f0f0f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f0f0f0_75%),linear-gradient(-45deg,transparent_75%,#f0f0f0_75%)] bg-[size:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] border-light-outline-variant dark:border-dark-outline-variant"
                    : "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant"
              }`}
            >
              {/* If preview is dark, show black logo with light boundary or pure black as rendered */}
              <OmniSpiralLogo 
                size={110} 
                variant="black" 
                animated={true} 
              />
            </div>

            <div className="w-full mt-4 flex items-center justify-between gap-2 pt-2">
              <button
                onClick={handleCopySvg}
                className="flex-1 py-2 px-3 rounded-lg bg-white dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface text-xs font-semibold flex items-center justify-center gap-1.5 border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />}
                <span>{copied ? "Copied SVG!" : "Copy SVG"}</span>
              </button>

              <a
                href="/omni-logo-black.svg"
                download="omni-logo-black.svg"
                className="py-2 px-3 rounded-lg bg-[var(--omni-accent-soft)] hover:bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Download Vector SVG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>SVG</span>
              </a>

              <a
                href="/omni-logo-black.png"
                download="omni-logo-black.png"
                className="py-2 px-3 rounded-lg omni-accent-bg hover:opacity-90 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                title="Download 2048x2048 High Resolution Transparent PNG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG (2048px)</span>
              </a>
            </div>
          </div>

          {/* 2. White Spiral (#FFFFFF) Card for Dark Backgrounds */}
          <div className="flex flex-col items-center justify-between p-6 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
            <div className="w-full flex items-center justify-between pb-3 mb-4 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-white dark:bg-dark-surface-container ring-1 ring-[var(--omni-accent)]/40" />
                <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">White Logo (#FFFFFF)</span>
              </div>
              <span className="text-[10px] font-mono omni-accent-text">For Dark Backdrops</span>
            </div>

            {/* Live Interactive Preview Box */}
            <div 
              className={`w-full h-48 rounded-xl flex items-center justify-center p-6 border transition-all duration-300 relative overflow-hidden ${
                previewBg === "dark" 
                  ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" 
                  : previewBg === "transparent"
                    ? "bg-light-surface-container-low dark:bg-dark-surface-container-high border-light-outline-variant dark:border-dark-outline-variant"
                    : "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant"
              }`}
            >
              <OmniSpiralLogo 
                size={110} 
                variant="white" 
                animated={true} 
              />
            </div>

            <div className="w-full mt-4 flex items-center justify-end gap-2 pt-2">
              <a
                href="/omni-logo-white.svg"
                download="omni-logo-white.svg"
                className="py-2 px-3 rounded-lg bg-[var(--omni-accent-soft)] hover:bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Download White Vector SVG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>White SVG</span>
              </a>

              <a
                href="/omni-logo-white.png"
                download="omni-logo-white.png"
                className="py-2 px-3 rounded-lg bg-light-surface-container dark:bg-dark-surface-container hover:bg-white text-light-on-surface dark:text-dark-on-surface font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                title="Download White 2048x2048 Transparent PNG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>White PNG (2048px)</span>
              </a>
            </div>
          </div>

        </div>
      </div>

      {/* Downloads List */}
      <div className="bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-2xl p-6 backdrop-blur-xl">
        <h3 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-4 flex items-center gap-2">
          <HardDrive className="w-4 h-4 omni-accent-text" />
          <span>User Export History</span>
        </h3>

        {loading ? (
          <div className="flex items-center justify-center h-48 text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs gap-2">
            <RefreshCw className="w-4 h-4 animate-spin omni-accent-text" />
            <span>Loading downloads history...</span>
          </div>
        ) : downloads.length > 0 ? (
          <div className="space-y-3">
            {downloads.map(item => {
              const Icon = getIcon(item.type);
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline-variant dark:hover:border-dark-outline-variant flex items-center justify-between gap-4 transition-all"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 omni-accent-text flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate">{item.title}</h4>
                      <div className="flex items-center gap-2 text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono mt-0.5">
                        <span>{item.size || "1.2 MB"}</span>
                        <span>•</span>
                        <span>{new Date(item.downloadedAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="uppercase omni-accent-text">{item.type || "FILE"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.url && (
                      <a
                        href={item.url}
                        download
                        className="p-2 rounded-lg bg-white dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
                        title="Re-download file"
                      >
                        <Download className="w-4 h-4 omni-accent-text" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-48 text-center p-8 space-y-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <div className="w-12 h-12 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <Download className="w-6 h-6 stroke-1" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">No User Files Yet</h4>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
                Files, image exports, and PDF notes you download across the Omni platform will be indexed here.
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
