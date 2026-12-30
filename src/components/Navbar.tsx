import React, { useState, useRef, useEffect } from "react";
import {
  Cpu, Sun, Moon, X, Home, Sparkles, Compass, Layers, Folder,
  History, Bookmark, Settings, Globe, FileText, GraduationCap,
  Image as ImageIcon, Sliders, Film, Download, Shield,
  LogIn, LogOut, User, SquarePen, MoreVertical
} from "lucide-react";
import { UserProfile, SearchSettings, AppView } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";

interface NavbarProps {
  user: UserProfile | null;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewChat?: () => void;
  onSignOut: () => void;
  onOpenAuth: () => void;
  settings: SearchSettings;
  onUpdateSettings: (s: SearchSettings) => void;
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  onOpenVoice?: () => void;
}

const navItems: Array<{ id: AppView; label: string; emoji: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "home", label: "Home", emoji: "🏠", icon: Home },
  { id: "ai-tools", label: "AI Tools", emoji: "🛠️", icon: Cpu },
  { id: "ai-mode", label: "AI Mode", emoji: "✨", icon: Sparkles },
  { id: "landing", label: "Explore", emoji: "🧭", icon: Compass },
  { id: "workspace", label: "Workspace", emoji: "🗂️", icon: Layers },
  { id: "world-updates", label: "World Updates", emoji: "🌍", icon: Globe },
  { id: "folders", label: "Folders", emoji: "📁", icon: Folder },
  { id: "saved", label: "Saved Vault", emoji: "🔖", icon: Bookmark },
  { id: "dashboard", label: "History & Profile", emoji: "🕘", icon: History },
  { id: "translator", label: "Translator", emoji: "🌐", icon: Globe },
  { id: "pdf-reader", label: "Document Reader", emoji: "📄", icon: FileText },
  { id: "student-assistant", label: "Student Helper", emoji: "🎓", icon: GraduationCap },
  { id: "image-generator", label: "Image Generator", emoji: "🎨", icon: ImageIcon },
  { id: "image-editor", label: "Image Editor", emoji: "🖌️", icon: Sliders },
  { id: "cinematic-studio", label: "Cinematic Studio", emoji: "🎬", icon: Film },
  { id: "downloads", label: "Downloads", emoji: "⬇️", icon: Download },
  { id: "settings", label: "Settings & Themes", emoji: "⚙️", icon: Settings },
  { id: "about", label: "About OMNI", emoji: "ℹ️", icon: Shield },
];

export default function Navbar({
  user,
  activeView,
  onNavigate,
  onNewChat,
  onSignOut,
  onOpenAuth,
  settings,
  onUpdateSettings,
  theme,
  setTheme,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    onUpdateSettings({ ...settings, theme: newTheme });
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "G";

  const goTo = (view: AppView) => {
    onNavigate(view);
    setDrawerOpen(false);
    setMoreOpen(false);
  };

  const handleNewChat = () => {
    setDrawerOpen(false);
    setMoreOpen(false);
    if (onNewChat) {
      onNewChat();
    } else {
      onNavigate("home");
    }
  };

  const floatingSurface =
    theme === "dark"
      ? "bg-neutral-800/85 border border-white/15 text-white shadow-[0_6px_24px_rgba(0,0,0,0.45)]"
      : "bg-white/90 border border-black/10 text-neutral-900 shadow-[0_6px_20px_rgba(0,0,0,0.08)]";

  const floatingIconHover =
    theme === "dark" ? "hover:bg-white/10" : "hover:bg-black/5";

  return (
    <>
      <header
        className="sticky top-0 z-50 w-full h-16 px-4 sm:px-6 flex items-center justify-between pointer-events-none select-none"
        id="omni-navbar"
      >
        {/* Left: Circular two-line menu button */}
        <button
          type="button"
          onClick={() => {
            setMoreOpen(false);
            setDrawerOpen(prev => !prev);
          }}
          id="btn-nav-menu"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          className={`pointer-events-auto inline-flex items-center justify-center w-11 h-11 rounded-full backdrop-blur-xl transition-all cursor-pointer active:scale-95 ${floatingSurface} ${
            theme === "dark" ? "hover:bg-neutral-700/90" : "hover:bg-neutral-100"
          }`}
        >
          {drawerOpen ? (
            <X className="w-5 h-5" strokeWidth={2} />
          ) : (
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="5" y1="9" x2="19" y2="9" />
              <line x1="5" y1="15" x2="13.5" y2="15" />
            </svg>
          )}
        </button>

        {/* Right: Rounded capsule pill with Compose / New Chat and Overflow Menu */}
        <div ref={moreRef} className="pointer-events-auto relative" id="omni-header-actions">
          <div
            className={`h-11 px-1.5 rounded-full backdrop-blur-xl flex items-center gap-0.5 transition-all ${floatingSurface}`}
          >
            <button
              type="button"
              onClick={handleNewChat}
              id="btn-new-chat"
              title="New search"
              aria-label="New search"
              className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer active:scale-95 ${floatingIconHover}`}
            >
              <SquarePen className="w-[18px] h-[18px]" strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setMoreOpen(prev => !prev);
              }}
              id="btn-nav-more"
              title="More options"
              aria-label="More options"
              aria-expanded={moreOpen}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-full transition-colors cursor-pointer active:scale-95 ${floatingIconHover}`}
            >
              <MoreVertical className="w-[18px] h-[18px]" strokeWidth={2.2} />
            </button>
          </div>

          {/* Overflow popover menu */}
          {moreOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-neutral-900 border border-light-outline-variant dark:border-white/12 p-1.5 shadow-xl z-50 omni-page-enter">
              <button
                type="button"
                onClick={() => goTo("ai-tools")}
                id="nav-item-ai-tools"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-light-on-surface dark:text-neutral-100 hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <span aria-hidden="true" className="text-sm leading-none">🛠️</span>
                <span>AI Tools</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  toggleTheme();
                  setMoreOpen(false);
                }}
                id="btn-theme-toggle"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-light-on-surface dark:text-neutral-100 hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                {theme === "dark" ? (
                  <>
                    <span aria-hidden="true" className="text-sm leading-none">☀️</span>
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className="text-sm leading-none">🌙</span>
                    <span>Dark Mode</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => goTo("settings")}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-light-on-surface dark:text-neutral-100 hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <span aria-hidden="true" className="text-sm leading-none">⚙️</span>
                <span>Settings &amp; Themes</span>
              </button>

              <button
                type="button"
                onClick={() => goTo("about")}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-light-on-surface dark:text-neutral-100 hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                <span aria-hidden="true" className="text-sm leading-none">ℹ️</span>
                <span>About OMNI</span>
              </button>

              <div className="my-1 border-t border-light-outline-variant dark:border-white/10" />

              {(!user || user.isGuest) ? (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth();
                    setMoreOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-light-on-surface dark:text-white hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
                >
                  <span aria-hidden="true" className="text-sm leading-none">🔐</span>
                  <span>Sign In</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setMoreOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-light-error dark:text-dark-error hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
                >
                  <span aria-hidden="true" className="text-sm leading-none">🚪</span>
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Slide-out Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[60] flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Panel */}
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-white dark:bg-neutral-950 border-r border-light-outline-variant dark:border-white/10 flex flex-col shadow-2xl omni-page-enter">
            {/* Drawer Header */}
            <div className="h-16 px-4 flex items-center justify-between border-b border-light-outline-variant dark:border-white/10 shrink-0">
              <button
                type="button"
                onClick={handleNewChat}
                className="flex items-center gap-2 text-light-on-surface dark:text-white cursor-pointer"
                id="btn-brand-omni"
              >
                <OmniSpiralLogo size={24} animated={false} theme={theme} />
                <span className="font-display text-lg font-medium tracking-tight">OMNI</span>
              </button>

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-neutral-300 hover:bg-light-surface-container dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Account Summary */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-light-outline-variant dark:border-white/10 shrink-0">
              <div className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-neutral-800 border border-light-outline-variant dark:border-white/10 flex items-center justify-center text-xs font-semibold text-light-on-surface dark:text-white shrink-0">
                {user ? userInitial : <User className="w-4 h-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-light-on-surface dark:text-white truncate">
                  {user ? user.name : "Guest Explorer"}
                </div>
                <div className="text-[11px] text-light-on-surface-variant dark:text-neutral-400 truncate">
                  {user ? (user.isGuest ? "Guest Access" : user.email) : "Sign in to sync data"}
                </div>
              </div>
            </div>

            {/* Links */}
            <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-0.5">
              {navItems.map(item => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                      isActive
                        ? "bg-light-surface-container dark:bg-white/12 text-light-on-surface dark:text-white font-semibold"
                        : "text-light-on-surface-variant dark:text-neutral-300 hover:text-light-on-surface dark:hover:text-white hover:bg-light-surface-container-low dark:hover:bg-white/8 font-medium"
                    }`}
                  >
                    <span aria-hidden="true" className="text-sm leading-none w-4 text-center shrink-0">
                      {item.emoji}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Footer Controls */}
            <div className="p-3 border-t border-light-outline-variant dark:border-white/10 space-y-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-light-on-surface-variant dark:text-neutral-200 hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
              >
                {theme === "dark" ? (
                  <>
                    <span aria-hidden="true" className="text-sm leading-none">☀️</span>
                    <span>Switch to Light Mode</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className="text-sm leading-none">🌙</span>
                    <span>Switch to Dark Mode</span>
                  </>
                )}
              </button>

              {(!user || user.isGuest) ? (
                <button
                  type="button"
                  onClick={() => {
                    onOpenAuth();
                    setDrawerOpen(false);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl omni-accent-bg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span aria-hidden="true">🔐</span>
                  <span>Sign In</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    setDrawerOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-light-error dark:text-dark-error hover:bg-light-surface-container dark:hover:bg-white/10 text-left transition-colors cursor-pointer"
                >
                  <span aria-hidden="true" className="text-sm leading-none">🚪</span>
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
