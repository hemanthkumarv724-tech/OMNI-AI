import React, { useState, useEffect, useRef } from "react";
import { 
  Film, Sparkles, Upload, Download, Bookmark, RefreshCw, 
  ArrowRight, Check, AlertCircle, Eye, Sliders, Image as ImageIcon,
  ChevronRight, FolderPlus
} from "lucide-react";
import { GeneratedImageRecord } from "../types";

interface CinematicStudioProps {
  theme: 'light' | 'dark';
  onNavigateFolders?: () => void;
}

export const CINEMATIC_PRESETS = [
  { id: "Cinematic Portrait", label: "Cinematic Portrait", desc: "35mm film, shallow depth, soft key light & Kodak Portra tone" },
  { id: "Cinematic Movie Scene", label: "Cinematic Movie Scene", desc: "Anamorphic widescreen, volumetric fog & Panavision lens flare" },
  { id: "Dramatic Lighting", label: "Dramatic Lighting", desc: "Chiaroscuro high contrast, deep rich shadows & specular rim light" },
  { id: "Golden Hour", label: "Golden Hour", desc: "Sunset orange & magenta glow, long shadows, romantic 35mm grain" },
  { id: "Night Cinematic", label: "Night Cinematic", desc: "Neon wet street reflections, cyan & amber mood, moody atmosphere" },
  { id: "Futuristic", label: "Futuristic", desc: "Holographic ambient glow, sleek chrome & matte carbon sci-fi finish" },
  { id: "Action Movie", label: "Action Movie", desc: "Dynamic motion, explosive atmospheric particles & gritty IMAX grade" },
  { id: "Travel Film", label: "Travel Film", desc: "Sweeping documentary vistas, National Geographic 8k color timing" },
  { id: "Professional Photography", label: "Professional Photography", desc: "Medium format Hasselblad, master studio focus & soft bokeh" },
  { id: "Fantasy Cinematic", label: "Fantasy Cinematic", desc: "Ethereal mystical light, magical atmosphere & epic hyper-detail" },
  { id: "Soft Cinematic", label: "Soft Cinematic", desc: "Pastel bloom, poetic Japanese indie aesthetic & delicate contrast" },
  { id: "Neon Cyberpunk", label: "Neon Cyberpunk", desc: "Vivid magenta/cyan neon, rain mist & dense futuristic skyline" }
];

export default function CinematicStudio({ theme, onNavigateFolders }: CinematicStudioProps) {
  const [selectedPreset, setSelectedPreset] = useState<string>("Cinematic Movie Scene");
  const [customPrompt, setCustomPrompt] = useState<string>("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [apiConfigured, setApiConfigured] = useState<boolean>(true);
  const [resultRecord, setResultRecord] = useState<GeneratedImageRecord | null>(null);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [history, setHistory] = useState<GeneratedImageRecord[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDark = theme === "dark";

  // Load cinematic history on mount
  useEffect(() => {
    fetch("/api/image/cinematic")
      .then(async res => (res.ok ? res.json() : []))
      .then(data => {
        if (Array.isArray(data)) {
          setHistory(data);
        }
      })
      .catch(e => console.error("Failed loading cinematic history", e));
  }, []);

  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Please upload an image file (PNG, JPG, WebP)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
      setErrorMessage(null);
      setResultRecord(null);
      setSavedSuccess(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setErrorMessage(null);
    setSavedSuccess(false);

    try {
      const res = await fetch("/api/image/cinematic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imagePreview,
          prompt: customPrompt.trim(),
          preset: selectedPreset,
          folderId: "f-cinematic"
        })
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        if (data.configured === false) {
          setApiConfigured(false);
        }
        setErrorMessage(data.message || data.error || "Cinematic generation failed");
        return;
      }

      setResultRecord(data);
      setHistory(prev => [data, ...prev]);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Failed to connect to cinematic studio server");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!resultRecord?.imageUrl && !resultRecord?.generatedImageUrl) return;
    const url = resultRecord.generatedImageUrl || resultRecord.imageUrl;
    
    // Track in downloads API
    fetch("/api/downloads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `Omni Cinematic - ${selectedPreset}`,
        type: "image",
        url,
        size: "2.4 MB"
      })
    }).catch(e => console.error(e));

    // Trigger browser download
    const a = document.createElement("a");
    a.href = url;
    a.download = `omni-cinematic-${selectedPreset.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSaveToFolder = async () => {
    if (!resultRecord) return;
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Cinematic: ${selectedPreset}`,
          url: resultRecord.generatedImageUrl || resultRecord.imageUrl,
          type: "image",
          snippet: customPrompt || `Cinematic render using preset "${selectedPreset}"`,
          folderId: "f-cinematic"
        })
      });
      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="cinematic-studio-view">
      
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--omni-accent)]/35">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 mb-2">
            <Film className="w-3.5 h-3.5" />
            <span>Omni Creative Engine</span>
          </div>
          <h1 className="text-3xl font-medium font-display tracking-tight text-light-on-surface dark:text-dark-on-surface flex items-center gap-3">
            Cinematic Studio
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[var(--omni-accent)] to-[var(--omni-accent-hover)] text-white font-mono font-medium">
              Imagen 3
            </span>
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-2xl">
            Transform any photo into a cinematic movie scene or studio photograph with volumetric lighting and custom lenses.
          </p>
        </div>

        {onNavigateFolders && (
          <button
            onClick={onNavigateFolders}
            className="px-4 py-2 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant hover:omni-accent-text hover:border-[var(--omni-accent)]/35 flex items-center gap-2 transition-all cursor-pointer self-start md:self-auto"
          >
            <FolderPlus className="w-4 h-4 omni-accent-text" />
            <span>View Cinematic Folder</span>
          </button>
        )}
      </div>

      {/* Error / Configuration banner */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-rose-950/40 border border-rose-500/30 flex items-start gap-3 text-xs text-rose-200">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <strong className="font-semibold block mb-0.5">Configuration or Engine Status</strong>
            <span>{errorMessage}</span>
            {!apiConfigured && (
              <p className="mt-1 text-light-on-surface-variant dark:text-dark-on-surface-variant text-[11px]">
                To activate real Imagen 3 generation, set <code className="omni-accent-text bg-white dark:bg-dark-surface-container px-1 py-0.5 rounded">GEMINI_API_KEY</code> in the server environment.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left: Input & Preset Configuration (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Step 1: Upload Source Image */}
          <div className="p-5 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant backdrop-blur-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider flex items-center gap-2">
                <Upload className="w-4 h-4 omni-accent-text" />
                1. Source Photo
              </span>
              {imagePreview && (
                <button
                  onClick={() => { setImagePreview(null); setResultRecord(null); }}
                  className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-400 transition-colors"
                >
                  Clear Photo
                </button>
              )}
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                imagePreview
                  ? "border-[var(--omni-accent)]/35 bg-light-surface-container-low dark:bg-dark-surface-container-low"
                  : "border-light-outline-variant dark:border-dark-outline-variant hover:border-[var(--omni-accent)]/35 bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
              />

              {imagePreview ? (
                <div className="w-full space-y-3">
                  <img
                    src={imagePreview}
                    alt="Source"
                    className="w-full h-44 object-cover rounded-lg border border-light-outline-variant dark:border-dark-outline-variant shadow-md"
                  />
                  <span className="text-[11px] omni-accent-text block">Click or drop to replace image</span>
                </div>
              ) : (
                <div className="space-y-2 py-4">
                  <div className="w-12 h-12 rounded-full bg-[var(--omni-accent-soft)] border border-[var(--omni-accent)]/35 omni-accent-text flex items-center justify-center mx-auto">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <p className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">
                    Drag & drop your photo or <span className="omni-accent-text underline">browse</span>
                  </p>
                  <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">Supports JPG, PNG, WebP up to 10MB</p>
                </div>
              )}
            </div>
          </div>

          {/* Step 2: Select Cinematic Preset */}
          <div className="p-5 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant backdrop-blur-xl">
            <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider flex items-center gap-2 mb-3">
              <Sliders className="w-4 h-4 omni-accent-text" />
              2. Choose Cinematic Preset
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
              {CINEMATIC_PRESETS.map(preset => {
                const isSelected = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setSelectedPreset(preset.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[var(--omni-accent-soft)] border-[var(--omni-accent)]/35 omni-accent-text "
                        : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-outline-variant dark:hover:border-dark-outline-variant"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">{preset.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 omni-accent-text shrink-0" />}
                    </div>
                    <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 leading-tight">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Optional Prompt Refinement */}
          <div className="p-5 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant backdrop-blur-xl">
            <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface uppercase tracking-wider flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 omni-accent-text" />
              3. Optional Scene Directives
            </span>
            <textarea
              rows={2}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g. Add subtle rain drops, soft neon reflections on face, 50mm lens..."
              className="w-full p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:text-dark-on-surface-variant outline-none focus:border-[var(--omni-accent)]/35 transition-all resize-none"
            />

            <button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-[var(--omni-accent)] via-[var(--omni-accent)] to-[var(--omni-accent-hover)] hover:from-[var(--omni-accent)] hover:to-[var(--omni-accent-hover)] text-white font-bold text-xs flex items-center justify-center gap-2  disabled:opacity-50 cursor-pointer transition-all active:scale-[0.98]"
              id="btn-generate-cinematic"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Cinematic Scene...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Cinematic Version</span>
                </>
              )}
            </button>
          </div>

        </div>

        {/* Right: Studio Canvas & Comparison (7 cols) */}
        <div className="lg:col-span-7">
          <div className="p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant backdrop-blur-xl min-h-[580px] flex flex-col justify-between">
            
            {/* Viewport Header */}
            <div className="flex items-center justify-between pb-4 border-b border-light-outline-variant dark:border-dark-outline-variant mb-4">
              <div>
                <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
                  <Eye className="w-4 h-4 omni-accent-text" />
                  Cinematic Master Output
                </span>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">Preset: {selectedPreset}</span>
              </div>

              {resultRecord && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSaveToFolder}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                      savedSuccess
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                        : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-[var(--omni-accent)]/35 hover:omni-accent-text"
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{savedSuccess ? "Saved to Folder" : "Save to Folder"}</span>
                  </button>

                  <button
                    onClick={handleDownload}
                    className="px-3 py-1.5 rounded-lg omni-accent-bg hover:omni-accent-bg text-xs font-semibold flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              )}
            </div>

            {/* Canvas Display */}
            <div className="flex-1 flex flex-col items-center justify-center my-4">
              {loading ? (
                <div className="flex flex-col items-center justify-center text-center p-8 space-y-4">
                  <div className="relative w-16 h-16">
                    <div className="absolute inset-0 rounded-full border-2 border-[var(--omni-accent)]/35 animate-ping" />
                    <div className="w-16 h-16 rounded-full border-2 border-[var(--omni-accent)]/35 border-t-transparent animate-spin flex items-center justify-center">
                      <Film className="w-6 h-6 omni-accent-text animate-pulse" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface">Rendering Cinematic Film Grade</h4>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
                      Executing Imagen 3 volumetric lighting, anamorphic ratio, and color timing...
                    </p>
                  </div>
                </div>
              ) : resultRecord ? (
                <div className="w-full space-y-4">
                  {/* Before & After view if source image was provided */}
                  {imagePreview ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[11px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5 block">Original</span>
                        <img
                          src={imagePreview}
                          alt="Original"
                          className="w-full h-64 object-cover rounded-xl border border-light-outline-variant dark:border-dark-outline-variant shadow-md"
                        />
                      </div>
                      <div>
                        <span className="text-[11px] font-semibold omni-accent-text mb-1.5 block">Cinematic {selectedPreset}</span>
                        <img
                          src={resultRecord.generatedImageUrl || resultRecord.imageUrl}
                          alt="Cinematic Master"
                          className="w-full h-64 object-cover rounded-xl border border-[var(--omni-accent)]/35 ring-1 ring-[var(--omni-accent)]/40"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="relative group">
                      <img
                        src={resultRecord.generatedImageUrl || resultRecord.imageUrl}
                        alt="Cinematic Master"
                        className="w-full max-h-[420px] object-cover rounded-xl border border-[var(--omni-accent)]/35"
                      />
                    </div>
                  )}

                  {/* Generation prompt citation */}
                  <div className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                    <strong className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-semibold block mb-0.5">Prompt Directives Applied:</strong>
                    {resultRecord.prompt}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-12 text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <Film className="w-8 h-8 stroke-1" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant">Ready to Direct</h4>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
                      Upload any photo, choose one of the 12 cinematic presets, and click Generate to produce a filmic still.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* History Strip */}
            {history.length > 0 && (
              <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="text-[11px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-2">
                  Recent Cinematic Creations
                </span>
                <div className="flex gap-2.5 overflow-x-auto pb-2">
                  {history.slice(0, 6).map(item => (
                    <button
                      key={item.id}
                      onClick={() => setResultRecord(item)}
                      className="shrink-0 group relative cursor-pointer focus:outline-none"
                    >
                      <img
                        src={item.generatedImageUrl || item.imageUrl}
                        alt={item.prompt}
                        className="w-20 h-14 object-cover rounded-lg border border-light-outline-variant dark:border-dark-outline-variant group-hover:border-[var(--omni-accent)]/35 transition-all"
                      />
                      <span className="text-[9px] text-light-on-surface-variant dark:text-dark-on-surface-variant group-hover:omni-accent-text truncate max-w-[80px] block mt-0.5">
                        {item.preset || "Cinematic"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

      </div>

    </div>
  );
}
