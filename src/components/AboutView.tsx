import React from "react";
import { 
  Shield, CheckCircle, Award, User, Calendar, Cpu, 
  Lock, Globe, Sparkles, Mail, Building, Database, Server
} from "lucide-react";

interface AboutViewProps {
  theme: 'light' | 'dark';
}

export default function AboutView({ theme }: AboutViewProps) {
  const isDark = theme === "dark";

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10" id="about-platform-view">
      {/* Platform Title */}
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Official Platform Governance & Company Information</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-medium font-display bg-gradient-to-r from-[var(--omni-accent)] via-[var(--omni-accent)] to-[var(--omni-accent-hover)] bg-clip-text text-transparent">About Omni</h1>
        <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
          Omni: An ultra-modern futuristic AI-powered search engine, conversational assistant, and multimodal productivity workspace for a smarter tomorrow.
        </p>
      </div>

      {/* Architecture & Core Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        {/* Multimodal Neural Engine Card */}
        <div className={`p-6 rounded-2xl border ${
          isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
        }`}>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--omni-accent)] to-[var(--omni-accent-hover)] flex items-center justify-center text-white">
              <Cpu className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold omni-accent-text uppercase tracking-wider block">Intelligence Engine</span>
              <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface">Multimodal Neural AI</h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Search, Ask, Create</p>
            </div>
          </div>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            Omni unifies web-scale information retrieval with high-context Gemini reasoning, enabling real-time answers, document comprehension, academic solvers, and multimodal image analysis.
          </p>
        </div>

        {/* Cloud & Local Privacy Workspace */}
        <div className={`p-6 rounded-2xl border ${
          isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
        }`}>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--omni-accent)] to-pink-600 flex items-center justify-center text-white">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-pink-400 uppercase tracking-wider block">Privacy & Security</span>
              <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface">Private Workspaces & Folders</h3>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">Zero Client-Side Key Exposure</p>
            </div>
          </div>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            All AI operations run securely through server-side proxy layers. Your queries, study files, generated images, and translated documents remain strictly in your authenticated workspace.
          </p>
        </div>
      </div>

      {/* Platform Capabilities & Stats */}
      <div className={`p-6 rounded-2xl border mb-10 ${
        isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-white border-light-outline-variant dark:border-dark-outline-variant shadow-sm"
      }`}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-3">
            <div className="flex items-center justify-center omni-accent-text mb-1">
              <Globe className="w-5 h-5" />
            </div>
            <div className="text-base font-bold font-mono text-light-on-surface dark:text-dark-on-surface">Neural Search</div>
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mt-0.5">Real-time Web Engine</div>
          </div>

          <div className="p-3">
            <div className="flex items-center justify-center omni-accent-text mb-1">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="text-base font-bold font-mono text-light-on-surface dark:text-dark-on-surface">Gemini 3.7</div>
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mt-0.5">Deep Reasoning</div>
          </div>

          <div className="p-3">
            <div className="flex items-center justify-center text-emerald-400 mb-1">
              <Database className="w-5 h-5" />
            </div>
            <div className="text-base font-bold font-mono text-light-on-surface dark:text-dark-on-surface">Workspaces</div>
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mt-0.5">Cloud Persistence</div>
          </div>

          <div className="p-3">
            <div className="flex items-center justify-center text-pink-400 mb-1">
              <Lock className="w-5 h-5" />
            </div>
            <div className="text-base font-bold font-mono text-light-on-surface dark:text-dark-on-surface">Encrypted</div>
            <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mt-0.5">Enterprise Security</div>
          </div>
        </div>
      </div>

      {/* Security & Strict Key Isolation */}
      <div className={`p-6 rounded-2xl border space-y-4 mb-10 ${
        isDark ? "bg-white dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant" : "bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant"
      }`}>
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface">Enterprise Secret Isolation & Zero Client Exposure</h2>
        </div>

        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
          AetherSearch enforces strict architectural isolation:
        </p>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <li className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>GEMINI_API_KEY resides exclusively in server-side memory</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Zero API secrets in bundle, React DOM, or client network tabs</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Automated in-memory fallback cache preventing quota degradation</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Strict CORS and sanitized inputs on all REST API endpoints</span>
          </li>
        </ul>
      </div>

      {/* Contact & Transparency */}
      <div className="text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1">
        <p>© 2026 AetherSearch AI Platform. All rights reserved.</p>
        <p>Created on 08/08/2026 • Founder & CEO: VASANNAGARI HEMANTH KUMAR</p>
      </div>
    </div>
  );
}
