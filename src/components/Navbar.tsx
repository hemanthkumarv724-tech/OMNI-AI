import React, { useState, useRef, useEffect } from "react";
import {
  Cpu, Sun, Moon, Menu, X, Home, Sparkles, Compass, Layers, Folder,
  History, Bookmark, Settings, Globe, FileText, GraduationCap,
  Image as ImageIcon, Sliders, Film, Download, Shield,
  LogIn, LogOut, User
} from "lucide-react";
import { UserProfile, SearchSettings, AppView } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface NavbarProps {
  user: UserProfile | null;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
  onOpenAuth: () => void;
  settings: SearchSettings;
  onUpdateSettings: (s: SearchSettings) => void;
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  onOpenVoice?: () => void;
}

export default function Navbar({
  user,
  activeView,
  onNavigate,
  onSignOut,
  onOpenAuth,
  settings,
  onUpdateSettings,
  theme,
  setTheme,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    onUpdateSettings({ ...settings, theme: newTheme });
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "G";

  const goTo = (view: AppView) => {
    onNavigate(view);
    setMenuOpen(false);
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 w-full bg-light-surface/95 dark:bg-dark-surface/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant select-none transition-colors duration-200"
      id="omni-navbar"
    >
      <nav
        aria-label="Primary navigation"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4"
      >
        {/* Left: OMNI Brand */}
        <button
          type="button"
          onClick={() => goTo("home")}
          className="flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface rounded-lg pr-1 cursor-pointer whitespace-nowrap shrink-0"
          id="btn-brand-omni"
        >
          <span className="w-7 h-7 flex items-center justify-center shrink-0">
            <OmniSpiralLogo size={24} animated={false} theme={theme} />
          </span>
          <span className="font-display text-xl font-medium tracking-tight">
            OMNI
          </span>
        </button>

        {/* Right: Exactly 3 buttons (AI Tools, Theme Toggle, Menu) */}
        <div className="flex items-center gap-2 shrink-0 relative">
          {/* Button 1: AI Tools */}
          <button
            type="button"
            onClick={() => goTo("ai-tools")}
            id="nav-item-ai-tools"
            className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              activeView === "ai-tools"
                ? "omni-accent-bg border-transparent"
                : "bg-transparent border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            }`}
          >
            <Cpu className="w-4 h-4 shrink-0" />
            <span>AI Tools</span>
          </button>

          {/* Button 2: Black / White Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            id="btn-theme-toggle"
            title={`Switch to ${theme === "dark" ? "Light (White)" : "Dark (Black)"} Theme`}
            aria-label={`Switch to ${theme === "dark" ? "Light" : "Dark"} Theme`}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors cursor-pointer shrink-0"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* Button 3: Menu & Account Drawer */}
          <button
            type="button"
            onClick={() => setMenuOpen(prev => !prev)}
            id="btn-nav-menu"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer shrink-0 ${
              menuOpen
                ? "omni-accent-bg border-transparent"
                : "border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            }`}
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          {/* Dropdown Menu containing all workspace & account options */}
          {menuOpen && (
            <div className="absolute right-0 top-full mt-2.5 w-64 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-2 shadow-lg z-50 omni-page-enter">
              {/* Account Header */}
              <div className="flex items-center gap-3 px-2.5 py-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant mb-1.5">
                <div className="w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-xs font-semibold text-light-on-surface dark:text-dark-on-surface shrink-0">
                  {user ? userInitial : <User className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">
                    {user ? user.name : "Guest Explorer"}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {user ? (user.isGuest ? "Guest Access" : user.email) : "Sign in to sync data"}
                  </div>
                </div>
              </div>

              {/* Navigation Links */}
              <div className="max-h-[60vh] overflow-y-auto space-y-0.5">
                {[
                  { id: "home" as AppView, label: "Home", icon: Home },
                  { id: "ai-mode" as AppView, label: "AI Mode", icon: Sparkles },
                  { id: "landing" as AppView, label: "Explore", icon: Compass },
                  { id: "workspace" as AppView, label: "Workspace", icon: Layers },
                  { id: "world-updates" as AppView, label: "World Updates", icon: Globe },
                  { id: "folders" as AppView, label: "Folders", icon: Folder },
                  { id: "saved" as AppView, label: "Saved Vault", icon: Bookmark },
                  { id: "dashboard" as AppView, label: "History & Profile", icon: History },
                  { id: "translator" as AppView, label: "Translator", icon: Globe },
                  { id: "pdf-reader" as AppView, label: "Document Reader", icon: FileText },
                  { id: "student-assistant" as AppView, label: "Student Helper", icon: GraduationCap },
                  { id: "image-generator" as AppView, label: "Image Generator", icon: ImageIcon },
                  { id: "image-editor" as AppView, label: "Image Editor", icon: Sliders },
                  { id: "cinematic-studio" as AppView, label: "Cinematic Studio", icon: Film },
                  { id: "downloads" as AppView, label: "Downloads", icon: Download },
                  { id: "settings" as AppView, label: "Settings & Themes", icon: Settings },
                  { id: "about" as AppView, label: "About OMNI", icon: Shield },
                ].map(item => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => goTo(item.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                        isActive
                          ? "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-semibold"
                          : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high font-medium"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Auth Action */}
              <div className="mt-1.5 pt-1.5 border-t border-light-outline-variant dark:border-dark-outline-variant">
                {(!user || user.isGuest) ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAuth();
                      setMenuOpen(false);
                    }}
                    className="w-full py-2 px-3 rounded-lg omni-accent-bg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onSignOut();
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-light-error dark:text-dark-error hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-left transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
