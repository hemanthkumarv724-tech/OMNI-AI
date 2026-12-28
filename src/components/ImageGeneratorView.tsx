import React, { useState, useRef } from "react";
import { 
  Image as ImageIcon, Sparkles, Download, RefreshCw, FolderPlus, 
  Check, Layers, Wand2, Compass, AlertCircle, Upload
} from "lucide-react";
import { GeneratedImageRecord } from "../types";

interface ImageGeneratorViewProps {
  theme: 'light' | 'dark';
}

export default function ImageGeneratorView({ theme }: ImageGeneratorViewProps) {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Photorealistic 8K");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [currentImage, setCurrentImage] = useState<GeneratedImageRecord | null>({
    id: "gen-initial",
    prompt: "Futuristic academic library with neon holographic screens and cozy research pods",
    imageUrl: "https://images.unsplash.com/photo-1507842229451-79b1be8808b5?auto=format&fit=crop&w=1080&q=80",
    style: "Photorealistic 8K",
    createdAt: "2026-08-08"
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<GeneratedImageRecord[]>([
    {
      id: "gen-1",
      prompt: "Robotics laboratory with robotic arm assembling circuit board",
      imageUrl: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=600&q=80",
      createdAt: "2026-08-08"
    },
    {
      id: "gen-2",
      prompt: "Deep space nebula with swirling emerald and violet cosmic dust",
      imageUrl: "https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=600&q=80",
      createdAt: "2026-08-08"
    }
  ]);

  const isDark = theme === "dark";

  const styles = [
    "Photorealistic 8K",
    "Digital Art & Concept",
    "3D Cinematic Pixar Style",
    "Minimalist Vector",
    "Cyberpunk Sci-Fi",
    "Vintage Oil Painting"
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      const uploadedRecord: GeneratedImageRecord = {
        id: "upload-" + Date.now(),
        prompt: file.name.replace(/\.[^/.]+$/, ""),
        imageUrl: url,
        style: "User Upload",
        createdAt: new Date().toISOString()
      };
      setCurrentImage(uploadedRecord);
      setHistory(prev => [uploadedRecord, ...prev].slice(0, 8));
      setErrorMessage(null);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (pText?: string) => {
    const text = pText || prompt;
    if (!text.trim()) return;

    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/image/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: text,
          style,
          aspectRatio
        })
      });

      const raw = await res.text();
      let data: any = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        data = {};
      }
      if (res.ok && data.imageUrl) {
        setCurrentImage(data);
        setHistory(prev => [data, ...prev].slice(0, 8));
      } else {
        setErrorMessage(data.message || data.error || "Image generation service is currently unavailable.");
      }
    } catch (e: any) {
      console.error(e);
      setErrorMessage("Image generation service is currently unavailable.");
    } finally {
      setLoading(false);
    }
  };

  const [editPrompt, setEditPrompt] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);

  const handleDownload = () => {
    if (!currentImage) return;
    const a = document.createElement("a");
    a.href = currentImage.imageUrl;
    a.target = "_blank";
    a.download = `Omni_Image_${Date.now()}.jpg`;
    a.click();
  };

  const handleRegenerate = () => {
    if (currentImage) {
      handleGenerate(currentImage.prompt);
    }
  };

  const handleVariation = () => {
    if (currentImage) {
      const variationPrompt = `${currentImage.prompt}, alternative cinematic angle, dramatic volumetric lighting, high dynamic range`;
      setPrompt(variationPrompt);
      handleGenerate(variationPrompt);
    }
  };

  const handleApplyEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPrompt.trim() || !currentImage) return;
    const updatedPrompt = `${currentImage.prompt}, modified with: ${editPrompt.trim()}`;
    setPrompt(updatedPrompt);
    setShowEditModal(false);
    setEditPrompt("");
    handleGenerate(updatedPrompt);
  };

  const handleSaveToFolder = async () => {
    if (!currentImage) return;
    try {
      await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Generated Image: ${currentImage.prompt}`,
          url: currentImage.imageUrl,
          type: "image",
          snippet: `Style: ${currentImage.style || style}`
        })
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="image-generator-view">
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20 mb-2">
              <Wand2 className="w-3.5 h-3.5" />
              <span>Generative Visual Studio</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-medium font-display">AI Image Generator</h1>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Turn detailed concepts, study diagrams, or creative ideas into high-resolution visuals.
            </p>
          </div>
          <div>
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleFileUpload} 
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              id="btn-upload-image-generator"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>Upload Custom Image</span>
            </button>
          </div>
        </div>

        {/* Unavailable Banner if API quota/service is unavailable */}
        {errorMessage && (
          <div className="mt-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <span className="font-bold">Image generation service is currently unavailable.</span>
                <span className="text-amber-400/80 ml-1.5">You can upload any image to preview, apply variations, and download.</span>
              </div>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-bold shrink-0 transition-colors cursor-pointer"
            >
              Upload Image
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Generator Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`p-5 rounded-2xl border space-y-4 ${
            isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
          }`}>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block">Prompt Description</label>
                <button
                  type="button"
                  onClick={() => setPrompt("Create a futuristic city with neon lights.")}
                  className="text-[11px] text-amber-400 hover:underline cursor-pointer font-medium"
                >
                  + Sample Prompt
                </button>
              </div>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your visual concept in detail... (e.g. 'Create a futuristic city with neon lights.')"
                rows={4}
                className={`w-full p-3 rounded-xl border outline-none text-sm resize-none ${
                  isDark ? "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:text-dark-on-surface-variant focus:border-amber-500" : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:text-dark-on-surface-variant focus:border-amber-500"
                }`}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {[
                  "Create a futuristic city with neon lights.",
                  "Orbital solar megastructure in deep cosmos",
                  "Cybernetic research laboratory with holographic UI"
                ].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPrompt(s)}
                    className="text-[10px] px-2 py-1 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors cursor-pointer truncate max-w-full"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Style Selector */}
            <div>
              <label className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-1.5">Aesthetic Style</label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold outline-none cursor-pointer ${
                  isDark ? "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface" : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                }`}
              >
                {styles.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Aspect Ratio */}
            <div>
              <label className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-1.5">Aspect Ratio</label>
              <div className="grid grid-cols-3 gap-2">
                {['1:1', '16:9', '4:3'].map(r => (
                  <button
                    key={r}
                    onClick={() => setAspectRatio(r)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      aspectRatio === r
                        ? "bg-amber-600 text-white border-amber-500 shadow-sm"
                        : isDark
                          ? "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                          : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <button
              onClick={() => handleGenerate()}
              disabled={loading || !prompt.trim()}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-amber-600/25 transition-all"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Generate Studio Artwork</span>
            </button>
          </div>
        </div>

        {/* Right Column: Canvas Display */}
        <div className="lg:col-span-7 space-y-4">
          <div className={`p-5 rounded-2xl border flex flex-col ${
            isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
          }`}>
            <div className="relative w-full aspect-square max-h-[440px] rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center border border-light-outline-variant dark:border-dark-outline-variant">
              {currentImage && (
                <img
                  src={currentImage.imageUrl}
                  alt={currentImage.prompt}
                  className="w-full h-full object-cover"
                />
              )}

              {loading && (
                <div className="absolute inset-0 bg-black/70 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white">
                  <RefreshCw className="w-8 h-8 animate-spin text-amber-400" />
                  <span className="text-xs font-bold tracking-wide">Creating image...</span>
                </div>
              )}
            </div>

            {/* Canvas Actions */}
            {currentImage && (
              <div className="pt-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <div className="line-clamp-1 flex-1">
                    <strong className="text-light-on-surface dark:text-dark-on-surface">Prompt:</strong> {currentImage.prompt}
                  </div>
                  <span className="text-[10px] text-amber-400/90 font-mono font-semibold">1080 × 1080 • Ready</span>
                </div>

                {/* All 5 Action Buttons: Download, Save, Regenerate, Variation, Edit */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleDownload}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                    id="btn-download-image"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>

                  <button
                    onClick={handleSaveToFolder}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      saved ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400" : isDark ? "bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant" : "bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"
                    }`}
                    id="btn-save-image"
                  >
                    {saved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <FolderPlus className="w-3.5 h-3.5 text-amber-400" />}
                    <span>{saved ? "Saved" : "Save"}</span>
                  </button>

                  <button
                    onClick={handleRegenerate}
                    disabled={loading}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      isDark ? "bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant" : "bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"
                    }`}
                    id="btn-regenerate-image"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 omni-accent-text ${loading ? "animate-spin" : ""}`} />
                    <span>Regenerate</span>
                  </button>

                  <button
                    onClick={handleVariation}
                    disabled={loading}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      isDark ? "bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant" : "bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"
                    }`}
                    id="btn-variation-image"
                  >
                    <Wand2 className="w-3.5 h-3.5 omni-accent-text" />
                    <span>Variation</span>
                  </button>

                  <button
                    onClick={() => setShowEditModal(prev => !prev)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                      showEditModal ? "omni-accent-bg border-[var(--omni-accent)]/35" : isDark ? "bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant" : "bg-light-surface-container dark:bg-dark-surface-container hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant"
                    }`}
                    id="btn-edit-image"
                  >
                    <Layers className="w-3.5 h-3.5 text-pink-400" />
                    <span>Edit</span>
                  </button>
                </div>

                {/* Inline Edit Prompt Panel */}
                {showEditModal && (
                  <form onSubmit={handleApplyEdit} className="p-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-2">
                    <input
                      type="text"
                      value={editPrompt}
                      onChange={(e) => setEditPrompt(e.target.value)}
                      placeholder="Describe what to edit or add... (e.g. 'Add flying neon cars and purple sky')"
                      className="flex-1 bg-transparent border-none outline-none text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:text-dark-on-surface-variant py-1"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={!editPrompt.trim() || loading}
                      className="px-3 py-1 rounded-lg omni-accent-bg hover:omni-accent-bg text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Apply Edit
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* History Gallery */}
          {history.length > 0 && (
            <div>
              <span className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider block mb-2">Recent Visual Creations</span>
              <div className="grid grid-cols-4 gap-2">
                {history.map((img) => (
                  <div
                    key={img.id}
                    onClick={() => setCurrentImage(img)}
                    className="aspect-square rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer hover:scale-105 transition-transform"
                  >
                    <img src={img.imageUrl} alt={img.prompt} className="w-full h-full object-cover" />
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
