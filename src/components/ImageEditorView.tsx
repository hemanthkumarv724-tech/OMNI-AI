import React, { useState, useRef, useEffect } from "react";
import { 
  Sliders, RotateCw, RotateCcw, FlipHorizontal, FlipVertical, 
  Download, FolderPlus, RefreshCw, Sparkles, Upload, 
  Crop, Eye, Check, Wand2, Image as ImageIcon
} from "lucide-react";
import OmniLogo from "./OmniLogo";

interface ImageEditorProps {
  theme: 'light' | 'dark';
  initialImageUrl?: string;
  onNavigateFolders?: () => void;
}

const FILTER_PRESETS = [
  { id: "normal", name: "Normal", filter: "none" },
  { id: "cinematic", name: "Cinematic", filter: "contrast(1.2) saturate(1.15) brightness(0.95) sepia(0.15)" },
  { id: "cyberpunk", name: "Cyberpunk", filter: "contrast(1.3) saturate(1.8) hue-rotate(190deg)" },
  { id: "noir", name: "Film Noir", filter: "grayscale(1) contrast(1.4) brightness(0.9)" },
  { id: "vivid", name: "Vivid", filter: "saturate(1.6) contrast(1.15)" },
  { id: "warm", name: "Warm Glow", filter: "sepia(0.35) saturate(1.2) brightness(1.05)" },
  { id: "cool", name: "Cool Glacier", filter: "hue-rotate(180deg) saturate(0.9) brightness(1.05)" },
  { id: "sepia", name: "Vintage Sepia", filter: "sepia(0.85) contrast(1.1)" },
  { id: "invert", name: "Negative", filter: "invert(1)" },
];

export default function ImageEditorView({ theme, initialImageUrl, onNavigateFolders }: ImageEditorProps) {
  const isDark = theme === "dark";
  const [imageSrc, setImageSrc] = useState<string>(initialImageUrl || "");
  const [selectedFilter, setSelectedFilter] = useState("normal");
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [exposure, setExposure] = useState(100);
  const [blur, setBlur] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<string>("original");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load sample image if none provided
  useEffect(() => {
    if (!imageSrc) {
      setImageSrc("https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&auto=format&fit=crop&q=80");
    }
  }, []);

  // Render to canvas
  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;
    img.onload = () => {
      imageRef.current = img;
      redrawCanvas();
    };
  }, [imageSrc, selectedFilter, brightness, contrast, saturation, exposure, blur, rotation, flipH, flipV, aspectRatio]);

  const redrawCanvas = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Dimensions based on rotation
    const isRotated90or270 = (rotation % 180) !== 0;
    let targetWidth = isRotated90or270 ? img.naturalHeight : img.naturalWidth;
    let targetHeight = isRotated90or270 ? img.naturalWidth : img.naturalHeight;

    // Aspect ratio adjustments if not original
    if (aspectRatio === "1:1") {
      const minDim = Math.min(targetWidth, targetHeight);
      targetWidth = minDim;
      targetHeight = minDim;
    } else if (aspectRatio === "16:9") {
      targetHeight = Math.round(targetWidth * 9 / 16);
    } else if (aspectRatio === "4:3") {
      targetHeight = Math.round(targetWidth * 3 / 4);
    } else if (aspectRatio === "9:16") {
      targetWidth = Math.round(targetHeight * 9 / 16);
    }

    canvas.width = targetWidth;
    canvas.height = targetHeight;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Filter computation
    const preset = FILTER_PRESETS.find(p => p.id === selectedFilter);
    const presetFilter = preset && preset.filter !== "none" ? preset.filter + " " : "";
    const customFilter = `brightness(${brightness * (exposure / 100)}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blur}px)`;
    ctx.filter = (presetFilter + customFilter).trim();

    // Center origin
    ctx.translate(canvas.width / 2, canvas.height / 2);

    // Rotation
    ctx.rotate((rotation * Math.PI) / 180);

    // Flip
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

    // Draw
    const drawW = isRotated90or270 ? canvas.height : canvas.width;
    const drawH = isRotated90or270 ? canvas.width : canvas.height;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

    ctx.restore();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImageSrc(event.target.result as string);
          handleReset();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReset = () => {
    setSelectedFilter("normal");
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setExposure(100);
    setBlur(0);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setAspectRatio("original");
  };

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `omni-edited-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();

    // Record in global downloads
    const token = localStorage.getItem("search_token");
    try {
      await fetch("/api/downloads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          title: `Omni Image Studio Export (${selectedFilter})`,
          type: "image",
          format: "PNG",
          size: "1.4 MB",
          url: dataUrl
        })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveToFolder = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const token = localStorage.getItem("search_token");

    try {
      const res = await fetch("/api/downloads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          title: `Omni Studio Edited Visual (${selectedFilter})`,
          type: "image",
          format: "PNG",
          size: "1.4 MB",
          url: dataUrl
        })
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAiEnhance = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    const token = localStorage.getItem("search_token");

    try {
      const res = await fetch("/api/image/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          prompt: `High quality enhancement: ${aiPrompt}`,
          style: selectedFilter,
          folderId: "f-images"
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.imageUrl) {
          setImageSrc(data.imageUrl);
          setAiPrompt("");
        }
      }
    } catch (e) {
      console.error("AI enhancement error:", e);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="image-editor-view">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[var(--omni-accent)]/35">
        <div className="flex items-center gap-3">
          <OmniLogo size={36} theme={theme} />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35 mb-1">
              <Sparkles className="w-3 h-3 omni-accent-text" />
              <span>Studio Grade Image Suite</span>
            </div>
            <h1 className="text-2xl font-medium font-display text-light-on-surface dark:text-dark-on-surface">AI Image Editor & Studio</h1>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Apply cinematic color grading, precise canvas geometry adjustments, and generative AI enhancement.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            accept="image/*" 
            className="hidden" 
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-xs font-semibold flex items-center gap-2 cursor-pointer border border-light-outline-variant dark:border-dark-outline-variant transition-colors"
          >
            <Upload className="w-3.5 h-3.5 omni-accent-text" />
            <span>Upload Image</span>
          </button>

          <button
            onClick={handleReset}
            className="px-3 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs font-semibold flex items-center gap-1.5 cursor-pointer border border-light-outline-variant dark:border-dark-outline-variant"
            title="Reset All Adjustments"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            onClick={handleSaveToFolder}
            className="px-3.5 py-2 rounded-xl omni-accent-bg hover:omni-accent-bg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {saveSuccess ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <FolderPlus className="w-3.5 h-3.5" />}
            <span>{saveSuccess ? "Saved to Folders!" : "Save to Folder"}</span>
          </button>

          <button
            onClick={handleDownload}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[var(--omni-accent)] to-[var(--omni-accent-hover)] hover:from-[var(--omni-accent)] hover:to-[var(--omni-accent-hover)] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>
        </div>
      </div>

      {/* Main Workspace: Canvas Viewport (8 cols) + Adjustments Sidebar (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Interactive Canvas Viewport */}
        <div className="lg:col-span-8 flex flex-col items-center justify-center p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 relative overflow-hidden min-h-[500px]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-light-surface-container-low dark:from-dark-surface-container via-light-surface-container-low dark:via-dark-surface-container to-[#02040a] pointer-events-none" />
          
          <div className="relative max-w-full max-h-[600px] flex items-center justify-center overflow-auto rounded-xl border border-light-outline-variant dark:border-dark-outline-variant">
            <canvas 
              ref={canvasRef} 
              className="max-w-full max-h-[560px] object-contain rounded-lg transition-all"
            />
          </div>

          {/* Canvas Quick Controls Overlay */}
          <div className="mt-4 flex items-center gap-2 bg-white dark:bg-dark-surface-container backdrop-blur-md px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant z-10 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <button 
              onClick={() => setRotation(r => (r - 90 + 360) % 360)} 
              className="p-1.5 hover:omni-accent-text cursor-pointer flex items-center gap-1"
              title="Rotate Counter-Clockwise"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>-90°</span>
            </button>
            <div className="w-px h-3 bg-light-surface-container-high dark:bg-dark-surface-container-high" />
            <button 
              onClick={() => setRotation(r => (r + 90) % 360)} 
              className="p-1.5 hover:omni-accent-text cursor-pointer flex items-center gap-1"
              title="Rotate Clockwise"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>+90°</span>
            </button>
            <div className="w-px h-3 bg-light-surface-container-high dark:bg-dark-surface-container-high" />
            <button 
              onClick={() => setFlipH(!flipH)} 
              className={`p-1.5 cursor-pointer flex items-center gap-1 ${flipH ? "omni-accent-text font-bold" : "hover:omni-accent-text"}`}
              title="Flip Horizontally"
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>Flip H</span>
            </button>
            <div className="w-px h-3 bg-light-surface-container-high dark:bg-dark-surface-container-high" />
            <button 
              onClick={() => setFlipV(!flipV)} 
              className={`p-1.5 cursor-pointer flex items-center gap-1 ${flipV ? "omni-accent-text font-bold" : "hover:omni-accent-text"}`}
              title="Flip Vertically"
            >
              <FlipVertical className="w-3.5 h-3.5" />
              <span>Flip V</span>
            </button>
          </div>
        </div>

        {/* Right: Controls & Adjustments Panel */}
        <div className="lg:col-span-4 space-y-5">
          
          {/* 1. Color Grading Presets */}
          <div className="p-4 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <h3 className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 omni-accent-text" />
              <span>Cinematic Color Grades</span>
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {FILTER_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  onClick={() => setSelectedFilter(preset.id)}
                  className={`p-2 rounded-xl text-center text-xs font-medium transition-all cursor-pointer border ${
                    selectedFilter === preset.id
                      ? "bg-[var(--omni-accent-soft)] border-[var(--omni-accent)]/35 omni-accent-text font-bold "
                      : "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Precision Adjustments */}
          <div className="p-4 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant space-y-3.5">
            <h3 className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 omni-accent-text" />
              <span>Fine Adjustments</span>
            </h3>

            {/* Brightness */}
            <div>
              <div className="flex justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                <span>Brightness</span>
                <span className="font-mono omni-accent-text">{brightness}%</span>
              </div>
              <input 
                type="range" 
                min="30" 
                max="200" 
                value={brightness} 
                onChange={e => setBrightness(Number(e.target.value))}
                className="w-full h-1.5 bg-light-surface-container dark:bg-dark-surface-container-high rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Contrast */}
            <div>
              <div className="flex justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                <span>Contrast</span>
                <span className="font-mono omni-accent-text">{contrast}%</span>
              </div>
              <input 
                type="range" 
                min="30" 
                max="200" 
                value={contrast} 
                onChange={e => setContrast(Number(e.target.value))}
                className="w-full h-1.5 bg-light-surface-container dark:bg-dark-surface-container-high rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Saturation */}
            <div>
              <div className="flex justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                <span>Saturation</span>
                <span className="font-mono omni-accent-text">{saturation}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="250" 
                value={saturation} 
                onChange={e => setSaturation(Number(e.target.value))}
                className="w-full h-1.5 bg-light-surface-container dark:bg-dark-surface-container-high rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Exposure */}
            <div>
              <div className="flex justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                <span>Exposure / Highlights</span>
                <span className="font-mono omni-accent-text">{exposure}%</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="180" 
                value={exposure} 
                onChange={e => setExposure(Number(e.target.value))}
                className="w-full h-1.5 bg-light-surface-container dark:bg-dark-surface-container-high rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Blur */}
            <div>
              <div className="flex justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                <span>Soft Focus / Blur</span>
                <span className="font-mono omni-accent-text">{blur}px</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="20" 
                value={blur} 
                onChange={e => setBlur(Number(e.target.value))}
                className="w-full h-1.5 bg-light-surface-container dark:bg-dark-surface-container-high rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>

          {/* 3. Crop & Aspect Ratio */}
          <div className="p-4 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <h3 className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Crop className="w-3.5 h-3.5 omni-accent-text" />
              <span>Aspect Ratio</span>
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "original", label: "Original" },
                { id: "1:1", label: "1:1 Square" },
                { id: "16:9", label: "16:9 Cinema" },
                { id: "4:3", label: "4:3 Classic" },
                { id: "9:16", label: "9:16 Story" }
              ].map(ratio => (
                <button
                  key={ratio.id}
                  onClick={() => setAspectRatio(ratio.id)}
                  className={`py-1.5 px-2 rounded-xl text-xs font-medium cursor-pointer transition-colors border ${
                    aspectRatio === ratio.id
                      ? "bg-[var(--omni-accent-soft)] border-[var(--omni-accent)]/35 omni-accent-text font-bold"
                      : "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4. AI Generative Inpaint / Prompt Synthesis */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-light-surface-container-low dark:from-dark-surface-container to-light-surface-container dark:to-dark-surface-container-high border border-[var(--omni-accent)]/35 space-y-2.5">
            <h3 className="text-xs font-bold omni-accent-text uppercase tracking-wider flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 omni-accent-text" />
              <span>Generative Restyle Prompt</span>
            </h3>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Describe additions, lighting modifications, or background shifts to re-render with Gemini AI.
            </p>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={aiPrompt} 
                onChange={e => setAiPrompt(e.target.value)}
                placeholder="e.g., add dramatic volumetric sunbeams and neon rain..."
                className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-[var(--omni-accent)]/35"
              />
              <button
                onClick={handleAiEnhance}
                disabled={aiLoading || !aiPrompt.trim()}
                className="px-3.5 py-2 rounded-xl omni-accent-bg hover:omni-accent-bg disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 shadow-md"
              >
                {aiLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                <span>Restyle</span>
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
