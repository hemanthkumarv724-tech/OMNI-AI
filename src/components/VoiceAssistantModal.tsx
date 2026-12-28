import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, Sparkles, X, RefreshCw } from "lucide-react";

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSearch: (q: string, mode: 'web' | 'ai') => void;
  theme: 'light' | 'dark';
}

export default function VoiceAssistantModal({ isOpen, onClose, onSearch, theme }: VoiceAssistantModalProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiSpokenResponse, setAiSpokenResponse] = useState("");
  const [processing, setProcessing] = useState(false);
  const recognitionRef = useRef<any>(null);

  const isDark = theme === "dark";

  useEffect(() => {
    if (!isOpen) {
      if (recognitionRef.current && isListening) {
        recognitionRef.current.stop();
      }
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = "en-US";

      rec.onstart = () => setIsListening(true);
      rec.onresult = (event: any) => {
        const text = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("");
        setTranscript(text);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      rec.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
    } else {
      setTranscript("Speech recognition is not supported in this browser.");
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, [isOpen]);

  const handleAskAI = async () => {
    if (!transcript.trim()) return;
    setProcessing(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: transcript })
      });
      const data = await res.json();
      setAiSpokenResponse(data.answer);

      // Speak back
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(data.answer.slice(0, 200));
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setProcessing(false);
    }
  };

  const handleWebSearch = () => {
    if (!transcript.trim()) return;
    onSearch(transcript, 'web');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className={`w-full max-w-lg rounded-2xl border p-8 space-y-6 relative text-center ${
        isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface" : "bg-white border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
      }`}>
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Pulse Mic Orb */}
        <div className="flex flex-col items-center">
          <div className="relative">
            <button
              onClick={() => {
                if (isListening) {
                  recognitionRef.current?.stop();
                } else {
                  recognitionRef.current?.start();
                }
              }}
              className={`w-24 h-24 rounded-full flex items-center justify-center text-white cursor-pointer transition-all ${
                isListening 
                  ? "bg-gradient-to-r from-red-500 to-rose-600 ring-8 ring-rose-500/20 scale-110 animate-pulse" 
                  : "omni-accent-bg hover:omni-accent-bg ring-4 ring-[var(--omni-accent)]/40"
              }`}
            >
              {isListening ? <Mic className="w-10 h-10" /> : <MicOff className="w-10 h-10" />}
            </button>
          </div>

          <h3 className="text-lg font-medium font-display mt-4">
            {isListening ? "Listening to your voice..." : "Click microphone to speak"}
          </h3>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Speak naturally: "What is quantum entanglement?" or "Summarize chapter 4"
          </p>
        </div>

        {/* Speech Transcript */}
        <div className={`p-4 rounded-2xl border min-h-[90px] flex items-center justify-center text-sm ${
          isDark ? "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface" : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
        }`}>
          {transcript ? (
            <span className="font-medium italic font-serif omni-accent-text">"{transcript}"</span>
          ) : (
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs">Waiting for speech audio...</span>
          )}
        </div>

        {/* Spoken Answer Preview */}
        {aiSpokenResponse && (
          <div className="text-left p-4 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high/40 border border-[var(--omni-accent)]/35 max-h-40 overflow-y-auto text-xs omni-accent-text leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold mb-1 omni-accent-text">
              <Volume2 className="w-3.5 h-3.5" /> Spoken Voice Reply:
            </div>
            {aiSpokenResponse}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={handleWebSearch}
            disabled={!transcript.trim()}
            className="px-5 py-2.5 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-50 text-light-on-surface dark:text-dark-on-surface text-xs font-semibold cursor-pointer border border-light-outline-variant dark:border-dark-outline-variant"
          >
            Search Web for This
          </button>

          <button
            onClick={handleAskAI}
            disabled={processing || !transcript.trim()}
            className="px-6 py-2.5 rounded-xl omni-accent-bg hover:omni-accent-bg disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            {processing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>Ask AI Assistant</span>
          </button>
        </div>
      </div>
    </div>
  );
}
