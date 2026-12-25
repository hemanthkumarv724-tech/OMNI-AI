import React, { useState, useRef, useEffect } from "react";
import { 
  X, Camera, Upload, Image as ImageIcon, Sparkles, RefreshCw, 
  Search, ShoppingCart, Tag, AlertCircle, ArrowLeftRight
} from "lucide-react";
import { VisionResult } from "../types";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface LensCameraProps {
  isOpen: boolean;
  onClose: () => void;
  onSearchQuery: (query: string, mode: 'web' | 'ai') => void;
  theme: 'light' | 'dark';
}

export default function LensCamera({ isOpen, onClose, onSearchQuery, theme }: LensCameraProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [visionResult, setVisionResult] = useState<VisionResult | null>(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Camera helpers
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const startCamera = async () => {
    setError("");
    setVisionResult(null);
    setSelectedImage(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false
      });
      setCameraStream(stream);
      setIsCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Camera access failed", err);
      setError("Failed to open camera. Please grant camera permission or upload an image file instead.");
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        setSelectedImage(dataUrl);
        stopCamera();
        analyzeImage(dataUrl);
      }
    }
  };

  // Image Upload helpers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readFile(file);
    }
  };

  const readFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setSelectedImage(result);
      stopCamera();
      analyzeImage(result);
    };
    reader.onerror = () => {
      setError("Failed to read image file.");
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async (base64Image: string) => {
    setLoading(true);
    setError("");
    setVisionResult(null);

    try {
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64Image })
      });

      if (!res.ok) throw new Error("Vision scanning failed");
      const data = await res.json();
      setVisionResult(data);
    } catch (e) {
      console.error(e);
      setError("Failed to analyze image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Drag and drop
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readFile(file);
    }
  };

  const handleReset = () => {
    setSelectedImage(null);
    setVisionResult(null);
    setError("");
    stopCamera();
  };

  const isDark = theme === "dark";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in" id="lens-modal-overlay">
      <div 
        className={`relative w-full max-w-4xl h-[85vh] overflow-hidden rounded-3xl shadow-2xl transition-all duration-300 border flex flex-col md:flex-row ${
          isDark 
            ? "bg-slate-950/95 border-slate-800 text-slate-100" 
            : "bg-white/95 border-slate-200 text-slate-800"
        }`}
        id="lens-modal"
      >
        <button 
          onClick={() => { stopCamera(); onClose(); }}
          className={`absolute top-4 right-4 z-20 p-2 rounded-full transition-colors ${
            isDark ? "hover:bg-slate-800 text-slate-400 hover:text-white" : "hover:bg-slate-100 text-slate-500 hover:text-slate-900"
          }`}
          id="btn-close-lens"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Viewfinder or Drag Area */}
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative flex-1 flex flex-col items-center justify-center p-6 border-r ${
            isDark ? "border-slate-800 bg-slate-950" : "border-slate-100 bg-slate-50"
          } ${isDragging ? (isDark ? "bg-blue-500/10" : "bg-blue-500/5") : ""}`}
          id="lens-viewfinder-zone"
        >
          {isDragging && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-blue-500/10 border-2 border-dashed border-blue-500 m-4 rounded-2xl pointer-events-none">
              <span className="text-sm font-semibold text-blue-500">Drop your file to scan</span>
            </div>
          )}

          {/* Active Camera viewport */}
          {isCameraActive && (
            <div className="relative w-full h-full max-h-[50vh] md:max-h-[70vh] rounded-2xl overflow-hidden bg-black shadow-lg">
              <video 
                ref={videoRef} 
                playsInline 
                muted 
                className="w-full h-full object-cover"
              />
              {/* Target bracket outline */}
              <div className="absolute inset-12 border-2 border-dashed border-white/50 rounded-2xl pointer-events-none flex items-center justify-center">
                <div className="w-12 h-12 border-t-4 border-l-4 border-white absolute top-0 left-0 rounded-tl-lg" />
                <div className="w-12 h-12 border-t-4 border-r-4 border-white absolute top-0 right-0 rounded-tr-lg" />
                <div className="w-12 h-12 border-b-4 border-l-4 border-white absolute bottom-0 left-0 rounded-bl-lg" />
                <div className="w-12 h-12 border-b-4 border-r-4 border-white absolute bottom-0 right-0 rounded-br-lg" />
              </div>
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4">
                <button
                  onClick={handleCapture}
                  className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-full font-semibold shadow-lg text-xs tracking-wide active:scale-95 transition-all cursor-pointer"
                  id="btn-camera-capture"
                >
                  Capture Photo
                </button>
                <button
                  onClick={stopCamera}
                  className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-full font-semibold text-xs active:scale-95 transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Image Upload Prompt / Selected Image View */}
          {!isCameraActive && !selectedImage && (
            <div className="text-center py-12 max-w-sm">
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center mx-auto mb-4 border border-blue-500/20">
                <Camera className="w-8 h-8" />
              </div>
              <h3 className="font-display font-bold text-lg mb-2">Google Lens Vision Search</h3>
              <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                Identify landmarks, items, books, translate text, or reverse search similar images instantly using AI.
              </p>

              <div className="space-y-3">
                <button
                  onClick={startCamera}
                  className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl tracking-wide transition-all shadow-md shadow-blue-500/10 flex items-center justify-center gap-2 cursor-pointer"
                  id="btn-lens-camera-start"
                >
                  <Camera className="w-4 h-4" />
                  Use Device Camera
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full py-3 px-4 text-xs font-semibold rounded-xl border flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    isDark 
                      ? "bg-slate-900 border-slate-800 hover:bg-slate-800 text-slate-200" 
                      : "bg-white border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                  id="btn-lens-upload"
                >
                  <Upload className="w-4 h-4" />
                  Upload Image File
                </button>
                <input 
                  ref={fileInputRef}
                  type="file" 
                  accept="image/*" 
                  onChange={handleFileChange} 
                  className="hidden" 
                />
              </div>

              <div className="mt-6 text-[10px] text-slate-500">
                Supports drag-and-drop from your files
              </div>
            </div>
          )}

          {/* Display selected image */}
          {selectedImage && !isCameraActive && (
            <div className="relative w-full h-full max-h-[50vh] md:max-h-[65vh] flex items-center justify-center rounded-2xl overflow-hidden bg-slate-900 shadow-md">
              <img 
                src={selectedImage} 
                alt="Uploaded Scan" 
                className="max-w-full max-h-full object-contain"
              />
              {/* Dynamic cropping crop bounding box overlay */}
              {loading && (
                <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/40 backdrop-blur-xs">
                  <OmniSpiralLoader theme="dark" />
                </div>
              )}
              {/* Animated scan line overlay */}
              {loading && (
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-lg shadow-blue-500 animate-[bounce_1.5s_infinite]" />
              )}
              
              {!loading && (
                <button
                  onClick={handleReset}
                  className="absolute bottom-4 right-4 py-2 px-3.5 bg-slate-900/80 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold backdrop-blur-sm transition-all border border-slate-700 flex items-center gap-1.5"
                  id="btn-lens-scan-another"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Scan Another
                </button>
              )}
            </div>
          )}

          {error && (
            <div className="p-3.5 mt-4 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Right Side: Lens Recognition Search Results */}
        <div className={`flex-1 flex flex-col h-[40vh] md:h-auto ${isDark ? "bg-slate-900" : "bg-slate-50"}`}>
          <div className="p-6 border-b border-slate-800/40">
            <h4 className="font-bold text-sm tracking-wide font-display flex items-center gap-2">
              <Sparkles className="w-4.5 h-4.5 text-blue-500" />
              AI Lens Results
            </h4>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            
            {!selectedImage && !loading && (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-45 py-8">
                <ImageIcon className="w-12 h-12 text-slate-500 mb-2" />
                <p className="text-xs text-slate-400">Capture or upload an image to view scan results.</p>
              </div>
            )}

            {loading && (
              <div className="space-y-4">
                <div className="h-4 bg-slate-800 animate-pulse rounded-md w-3/4" />
                <div className="h-16 bg-slate-800 animate-pulse rounded-md w-full" />
                <div className="h-10 bg-slate-800 animate-pulse rounded-md w-1/2" />
              </div>
            )}

            {visionResult && (
              <div className="space-y-6 text-left animate-fade-in" id="lens-results-list">
                
                {/* Description */}
                <div>
                  <h5 className="text-[10px] uppercase tracking-wider text-slate-400 font-mono mb-2">
                    Primary Recognition
                  </h5>
                  <p className="text-xs font-medium leading-relaxed">
                    {visionResult.description}
                  </p>
                </div>

                {/* Key Labels */}
                <div>
                  <h5 className="text-[10px] uppercase tracking-wider text-slate-400 font-mono mb-2 flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    Detected Tags ({visionResult.labels.length})
                  </h5>
                  <div className="flex flex-wrap gap-1.5">
                    {visionResult.labels.map((l, i) => (
                      <span 
                        key={i}
                        className={`text-[10px] font-semibold px-2 py-1 rounded-md ${
                          isDark ? "bg-slate-800 text-slate-300" : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Similar Searches */}
                <div>
                  <h5 className="text-[10px] uppercase tracking-wider text-slate-400 font-mono mb-2">
                    Visual Matches & Searches
                  </h5>
                  <div className="space-y-1.5">
                    {visionResult.similarQueries.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          onSearchQuery(q, 'web');
                          onClose();
                        }}
                        className={`w-full text-left flex items-center justify-between text-xs font-semibold px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                          isDark 
                            ? "bg-slate-950/40 hover:bg-slate-950 border-slate-800 text-blue-400 hover:text-blue-300" 
                            : "bg-white hover:bg-slate-100 border-slate-200 text-blue-600"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <Search className="w-3.5 h-3.5 text-slate-400" />
                          {q}
                        </span>
                        <ArrowLeftRight className="w-3 h-3 text-slate-500" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Shoppable Products */}
                <div>
                  <h5 className="text-[10px] uppercase tracking-wider text-slate-400 font-mono mb-2.5 flex items-center gap-1">
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Shoppable Products Found
                  </h5>
                  <div className="grid grid-cols-1 gap-3">
                    {visionResult.suggestedProducts.map((p, i) => (
                      <a
                        key={i}
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors ${
                          isDark ? "bg-slate-950/40 hover:bg-slate-950 border-slate-800" : "bg-white hover:bg-slate-100 border-slate-200"
                        }`}
                      >
                        <img 
                          src={p.imageUrl} 
                          alt={p.name} 
                          className="w-12 h-12 rounded-lg object-cover bg-slate-800 border"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 overflow-hidden">
                          <h6 className="text-xs font-semibold truncate text-slate-200">{p.name}</h6>
                          <span className="text-xs font-bold text-emerald-500 font-mono mt-0.5 block">{p.price}</span>
                        </div>
                        <span className="text-[10px] font-mono font-semibold text-blue-500 mr-2">Shop</span>
                      </a>
                    ))}
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
