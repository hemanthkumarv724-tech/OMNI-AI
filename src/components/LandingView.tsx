import React from "react";
import { 
  Sparkles, Search, BookOpen, Globe, Image as ImageIcon, FileText, 
  GraduationCap, Mic, ArrowRight, Shield, Zap, Folder, CheckCircle, Brain, Cpu
} from "lucide-react";
import { AppView } from "../types";

interface LandingViewProps {
  onNavigate: (view: AppView) => void;
  onSearch: (query: string, mode: 'web' | 'ai') => void;
  theme: 'light' | 'dark';
}

export default function LandingView({ onNavigate, onSearch, theme }: LandingViewProps) {
  const isDark = theme === 'dark';

  const quickTools = [
    { id: 'search', title: 'AI Search Engine', desc: 'Synthesized web, scholarly journals & live answers', icon: Search, color: 'from-blue-500 to-cyan-500', view: 'home' as AppView },
    { id: 'pdf', title: 'Student PDF Reader', desc: 'Extract 2, 5 & 10 mark exam answers from syllabus', icon: FileText, color: 'from-rose-500 to-red-500', view: 'pdf-reader' as AppView },
    { id: 'translate', title: 'Global Translator', desc: 'Real multi-language translation (Telugu, Hindi, etc.)', icon: Globe, color: 'from-emerald-500 to-teal-500', view: 'translator' as AppView },
    { id: 'vision', title: 'Image Understanding', desc: 'Solve textbook diagrams, math equations & OCR', icon: Brain, color: 'from-purple-500 to-indigo-500', view: 'image-understanding' as AppView },
    { id: 'image-gen', title: 'AI Image Generator', desc: 'Create studio visuals from creative text prompts', icon: ImageIcon, color: 'from-amber-500 to-orange-500', view: 'image-generator' as AppView },
    { id: 'assistant', title: 'Student Assistant', desc: 'Step-by-step syllabus study guides & exam revision', icon: GraduationCap, color: 'from-blue-600 to-indigo-600', view: 'student-assistant' as AppView }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" id="landing-view">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto space-y-6 pt-4 pb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AetherSearch AI Platform • Created August 8, 2026</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight font-display">
          Search. Understand. <span className="bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">Create.</span>
        </h1>

        <p className={`text-base sm:text-lg leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
          The unified full-stack AI search engine and academic productivity ecosystem. Ask questions, analyze textbooks, translate into regional languages, generate imagery, and organize your work in cloud-backed folders.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate('home')}
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 transition-all flex items-center gap-2 cursor-pointer"
            id="btn-landing-start-searching"
          >
            <Search className="w-4 h-4" />
            <span>Launch Search Engine</span>
          </button>

          <button
            onClick={() => onNavigate('ai-tools')}
            className={`px-6 py-3 rounded-xl text-sm font-semibold border transition-all flex items-center gap-2 cursor-pointer ${
              isDark 
                ? "bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800" 
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
            }`}
            id="btn-landing-explore-tools"
          >
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>Explore 17 AI Tools</span>
          </button>
        </div>

        {/* Quick Search Input */}
        <div className="pt-6 max-w-2xl mx-auto">
          <div className={`p-2 rounded-2xl border flex items-center gap-2 shadow-xl ${
            isDark ? "bg-slate-900/90 border-slate-700" : "bg-white border-slate-300"
          }`}>
            <Search className="w-5 h-5 ml-3 text-blue-400 shrink-0" />
            <input
              type="text"
              placeholder="Search anything or ask an AI question..."
              className={`w-full bg-transparent border-none text-sm outline-none px-2 ${
                isDark ? "text-slate-100" : "text-slate-900"
              }`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                  onSearch(e.currentTarget.value.trim(), 'web');
                }
              }}
              id="input-landing-quick-search"
            />
            <button
              onClick={(e) => {
                const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                if (input && input.value.trim()) {
                  onSearch(input.value.trim(), 'web');
                }
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
            >
              Search
            </button>
          </div>
        </div>
      </div>

      {/* 6 Core Product Modules Bento Grid */}
      <div className="py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold font-display">Core Platform Capabilities</h2>
            <p className="text-xs text-slate-500 mt-0.5">Everything you need for study, work, and creative research</p>
          </div>
          <button 
            onClick={() => onNavigate('ai-tools')}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
          >
            <span>View All 17 Tools</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                onClick={() => onNavigate(tool.view)}
                className={`p-5 rounded-2xl border transition-all cursor-pointer group hover:scale-[1.01] ${
                  isDark 
                    ? "bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900" 
                    : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-md"
                }`}
                id={`card-landing-tool-${tool.id}`}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center text-white mb-3 shadow-md`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold group-hover:text-blue-400 transition-colors">{tool.title}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{tool.desc}</p>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-blue-500">
                  <span>Open Tool</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Leadership & Founding Attribution Banner */}
      <div className={`mt-8 p-6 rounded-2xl border ${
        isDark ? "bg-slate-900/40 border-slate-800" : "bg-slate-100/70 border-slate-200"
      }`}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center md:text-left">
            <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Executive & Platform Identity</span>
            <h4 className="text-sm font-semibold">Founded & Engineered with strict server-side AI security</h4>
            <p className="text-xs text-slate-400">
              Founder: <strong className="text-slate-200">VASANNAGARI HEMANTH KUMAR</strong> • CEO: <strong className="text-slate-200">V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR)</strong>
            </p>
          </div>
          <button
            onClick={() => onNavigate('about')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              isDark ? "bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200" : "bg-white border-slate-300 hover:bg-slate-50 text-slate-700"
            }`}
          >
            Read About Platform
          </button>
        </div>
      </div>
    </div>
  );
}
