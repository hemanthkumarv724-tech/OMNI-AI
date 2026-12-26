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
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/60">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 mb-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Files & Brand Assets</span>
          </div>
          <h1 className="text-2xl font-bold font-display text-white">Downloads & Brand Assets</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Access official OMNI brand logos, exported notes, cinematic renders, and study guides.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate("folders")}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Folder className="w-4 h-4 text-cyan-400" />
            <span>Open Workspace</span>
          </button>
        </div>
      </div>

      {/* ================= OFFICIAL OMNI LOGO EXPORTS (PIXEL-PERFECT) ================= */}
      <div className="mb-8 p-6 rounded-2xl bg-slate-900/80 border border-cyan-500/20 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                OFFICIAL ASSET
              </span>
              <span className="text-xs font-semibold text-slate-400">Pure Black (#000000) & White Vector</span>
            </div>
            <h2 className="text-lg font-bold text-white mt-1">OMNI Brand Spiral Logo</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Original spiral preserved 100% pixel-for-pixel on transparent background. No text, no extra glow, clean sharp edges.
            </p>
          </div>

          {/* Background Preview Toggle */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
            <span className="text-[10px] text-slate-400 px-2 font-mono">PREVIEW ON:</span>
            <button
              onClick={() => setPreviewBg("white")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                previewBg === "white" 
                  ? "bg-white text-slate-900 shadow-sm" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Plain White
            </button>
            <button
              onClick={() => setPreviewBg("transparent")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                previewBg === "transparent" 
                  ? "bg-slate-800 text-cyan-300 shadow-sm" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Transparent
            </button>
            <button
              onClick={() => setPreviewBg("dark")}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                previewBg === "dark" 
                  ? "bg-[#050A24] text-white border border-slate-700" 
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Galaxy Dark
            </button>
          </div>
        </div>

        {/* Logo Visual Presentation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
          
          {/* 1. Pure Black Spiral (#000000) Card */}
          <div className="flex flex-col items-center justify-between p-6 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="w-full flex items-center justify-between pb-3 mb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-black ring-1 ring-slate-500" />
                <span className="text-xs font-bold text-slate-200">Pure Black Logo (#000000)</span>
              </div>
              <span className="text-[10px] font-mono text-cyan-400">Transparent PNG / SVG</span>
            </div>

            {/* Live Interactive Preview Box */}
            <div 
              className={`w-full h-48 rounded-xl flex items-center justify-center p-6 border transition-all duration-300 relative overflow-hidden ${
                previewBg === "white" 
                  ? "bg-white border-slate-300" 
                  : previewBg === "transparent"
                    ? "bg-[linear-gradient(45deg,#f0f0f0_25%,transparent_25%),linear-gradient(-45deg,#f0f0f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f0f0f0_75%),linear-gradient(-45deg,transparent_75%,#f0f0f0_75%)] bg-[size:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] border-slate-700"
                    : "bg-[#050A24] border-slate-800"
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
                className="flex-1 py-2 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-800 cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                <span>{copied ? "Copied SVG!" : "Copy SVG"}</span>
              </button>

              <a
                href="/omni-logo-black.svg"
                download="omni-logo-black.svg"
                className="py-2 px-3 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Download Vector SVG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>SVG</span>
              </a>

              <a
                href="/omni-logo-black.png"
                download="omni-logo-black.png"
                className="py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                title="Download 2048x2048 High Resolution Transparent PNG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PNG (2048px)</span>
              </a>
            </div>
          </div>

          {/* 2. White Spiral (#FFFFFF) Card for Dark Backgrounds */}
          <div className="flex flex-col items-center justify-between p-6 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="w-full flex items-center justify-between pb-3 mb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-white ring-1 ring-slate-400" />
                <span className="text-xs font-bold text-slate-200">White Logo (#FFFFFF)</span>
              </div>
              <span className="text-[10px] font-mono text-purple-400">For Dark Backdrops</span>
            </div>

            {/* Live Interactive Preview Box */}
            <div 
              className={`w-full h-48 rounded-xl flex items-center justify-center p-6 border transition-all duration-300 relative overflow-hidden ${
                previewBg === "dark" 
                  ? "bg-[#050A24] border-slate-800" 
                  : previewBg === "transparent"
                    ? "bg-[#111827] border-slate-700"
                    : "bg-slate-900 border-slate-800"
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
                className="py-2 px-3 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Download White Vector SVG"
              >
                <Download className="w-3.5 h-3.5" />
                <span>White SVG</span>
              </a>

              <a
                href="/omni-logo-white.png"
                download="omni-logo-white.png"
                className="py-2 px-3 rounded-lg bg-slate-100 hover:bg-white text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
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
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-xl">
        <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-cyan-400" />
          <span>User Export History</span>
        </h3>

        {loading ? (
          <div className="flex items-center justify-center h-48 text-slate-500 text-xs gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
            <span>Loading downloads history...</span>
          </div>
        ) : downloads.length > 0 ? (
          <div className="space-y-3">
            {downloads.map(item => {
              const Icon = getIcon(item.type);
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 flex items-center justify-between gap-4 transition-all"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-200 truncate">{item.title}</h4>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono mt-0.5">
                        <span>{item.size || "1.2 MB"}</span>
                        <span>•</span>
                        <span>{new Date(item.downloadedAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="uppercase text-cyan-400">{item.type || "FILE"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.url && (
                      <a
                        href={item.url}
                        download
                        className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                        title="Re-download file"
                      >
                        <Download className="w-4 h-4 text-cyan-400" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-48 text-center p-8 space-y-3 text-slate-500">
            <div className="w-12 h-12 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-600">
              <Download className="w-6 h-6 stroke-1" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-300">No User Files Yet</h4>
              <p className="text-xs text-slate-500 max-w-sm">
                Files, image exports, and PDF notes you download across the Omni platform will be indexed here.
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
