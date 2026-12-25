import React, { useState, useRef, useEffect } from "react";
import {
  Home, Cpu, Compass, Folder, Sun, Moon,
  Globe, LogOut, History, Shield, Sparkles, ChevronDown,
  Bookmark, Menu, FileText, GraduationCap, Image as ImageIcon,
  Settings, Film, Download, Sliders, Layers, Bell,
  User, LogIn
} from "lucide-react";
import { UserProfile, SearchSettings, AppView } from "../types";
import OmniSpiralLogo from "./OmniSpiralLogo";
import LiveClock from "./LiveClock";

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
  onToggleSidebar?: () => void;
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
  onToggleSidebar,
}: NavbarProps) {
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [avatarError, setAvatarError] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);

  const notifications = [
    {
      id: "n-1",
      title: "OMNI Search Updated",
      desc: "Minimal interface and faster live translation are now active.",
      time: "Just now",
      icon: Sparkles,
    },
    {
      id: "n-2",
      title: "Workspace Synced",
      desc: "Folders, saved items, and study tools are ready.",
      time: "10m ago",
      icon: Layers,
    }
  ];

  const languages = [
    { code: "en", label: "English", short: "EN" },
    { code: "te", label: "తెలుగు (Telugu)", short: "TE" },
    { code: "hi", label: "हिन्दी (Hindi)", short: "HI" },
    { code: "es", label: "Español (Spanish)", short: "ES" },
    { code: "fr", label: "Français (French)", short: "FR" },
    { code: "de", label: "Deutsch (German)", short: "DE" },
    { code: "ja", label: "日本語 (Japanese)", short: "JA" },
    { code: "zh", label: "中文 (Chinese)", short: "ZH" }
  ];

  const currentLangShort = languages.find(l => l.code === settings.language)?.short || "EN";

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    onUpdateSettings({ ...settings, theme: newTheme });
  };

  const handleSelectLanguage = (langCode: string) => {
    onUpdateSettings({ ...settings, language: langCode });
    setShowLanguageDropdown(false);
  };

  const navItems = [
    { id: 'home' as AppView, label: 'Home', icon: Home },
    { id: 'ai-tools' as AppView, label: 'AI Tools', icon: Cpu },
    { id: 'landing' as AppView, label: 'Explore', icon: Compass },
    { id: 'workspace' as AppView, label: 'Workspace', icon: Layers },
  ];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setShowLanguageDropdown(false);
        setShowMoreDropdown(false);
        setShowUserDropdown(false);
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const closeAllDropdowns = () => {
    setShowLanguageDropdown(false);
    setShowMoreDropdown(false);
    setShowUserDropdown(false);
    setShowNotifications(false);
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : "G";

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 w-full px-4 sm:px-6 lg:px-8 pt-4 pb-2 pointer-events-none select-none"
      id="omni-navbar"
    >
      <nav
        aria-label="Primary navigation"
        className="max-w-6xl mx-auto px-3.5 sm:px-4 h-14 rounded-full bg-light-surface-container-low/95 dark:bg-dark-surface-container-low/95 border border-light-outline-variant dark:border-dark-outline-variant backdrop-blur-md flex items-center justify-between gap-3 sm:gap-4 pointer-events-auto transition-colors duration-150"
      >
        {/* Left: Brand Wordmark + Live Clock */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 shrink-0">
          <button
            onClick={() => onNavigate("home")}
            className="flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary rounded-full pr-1 cursor-pointer whitespace-nowrap shrink-0"
            id="btn-brand-omni"
          >
            <div className="w-7 h-7 flex items-center justify-center shrink-0">
              <OmniSpiralLogo size={26} animated={false} theme={theme} />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">
              OMNI
            </span>
          </button>

          <LiveClock compact={true} theme={theme} className="hidden sm:inline-flex" />
        </div>

        {/* Center: Clean Single-Line Nav Links */}
        <div className="hidden lg:flex items-center gap-5 shrink-0">
          {navItems.map(item => {
            const isActive = activeView === item.id || (item.id === 'home' && activeView === 'results');
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? "text-light-on-surface dark:text-dark-on-surface font-semibold"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                }`}
                id={`nav-item-${item.id}`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span className="absolute -bottom-1 left-0 right-0 h-[1.5px] bg-light-primary dark:bg-dark-primary rounded-full" />
                )}
              </button>
            );
          })}

          <div className="relative">
            <button
              onClick={() => {
                const next = !showMoreDropdown;
                closeAllDropdowns();
                setShowMoreDropdown(next);
              }}
              className={`relative py-1 text-sm font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showMoreDropdown || ['translator', 'pdf-reader', 'student-assistant', 'image-generator', 'image-editor', 'cinematic-studio', 'settings', 'about', 'world-updates'].includes(activeView)
                  ? "text-light-on-surface dark:text-dark-on-surface font-semibold"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
              id="btn-nav-more"
            >
              <span>More</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showMoreDropdown && (
              <div className="absolute top-full left-0 mt-3 w-56 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-1.5 shadow-lg z-50">
                <div className="px-3 py-1.5 text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant mb-1">
                  Applications
                </div>

                {[
                  { id: 'world-updates' as AppView, label: 'World Updates & Clock', icon: Globe },
                  { id: 'translator' as AppView, label: 'OMNI Translator', icon: Globe },
                  { id: 'pdf-reader' as AppView, label: 'Document Reader', icon: FileText },
                  { id: 'student-assistant' as AppView, label: 'Student Helper', icon: GraduationCap },
                  { id: 'image-generator' as AppView, label: 'Image Generator', icon: ImageIcon },
                  { id: 'image-editor' as AppView, label: 'Image Editor', icon: Sliders },
                  { id: 'cinematic-studio' as AppView, label: 'Cinematic Studio', icon: Film },
                  { id: 'saved' as AppView, label: 'Saved Vault', icon: Bookmark },
                  { id: 'downloads' as AppView, label: 'Downloads', icon: Download },
                ].map(entry => {
                  const Icon = entry.icon;
                  return (
                    <button
                      key={entry.id}
                      onClick={() => { onNavigate(entry.id); setShowMoreDropdown(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left transition-colors cursor-pointer"
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{entry.label}</span>
                    </button>
                  );
                })}

                <div className="my-1 border-t border-light-outline-variant dark:border-dark-outline-variant" />

                <button
                  onClick={() => { onNavigate('settings'); setShowMoreDropdown(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left transition-colors cursor-pointer"
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>Settings & Controls</span>
                </button>

                <button
                  onClick={() => { onNavigate('about'); setShowMoreDropdown(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left transition-colors cursor-pointer"
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>About OMNI</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Language, Theme, Notifications, Account, Sign In */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Language Pill */}
          <div className="relative hidden md:block">
            <button
              onClick={() => {
                const next = !showLanguageDropdown;
                closeAllDropdowns();
                setShowLanguageDropdown(next);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
              id="btn-language-selector"
              aria-label="Select language"
            >
              <Globe className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
              <span className="text-xs font-medium">{currentLangShort}</span>
            </button>

            {showLanguageDropdown && (
              <div className="absolute right-0 top-full mt-3 w-48 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-1.5 shadow-lg z-50">
                <div className="px-3 py-1.5 text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant mb-1">
                  Language
                </div>
                <div className="max-h-56 overflow-y-auto space-y-0.5">
                  {languages.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => handleSelectLanguage(lang.code)}
                      className={`w-full text-left px-3 py-1.5 rounded-md text-xs transition-colors flex items-center justify-between cursor-pointer ${
                        settings.language === lang.code
                          ? "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-semibold"
                          : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      }`}
                    >
                      <span>{lang.label}</span>
                      {settings.language === lang.code && <span className="text-xs">✓</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            id="btn-theme-toggle"
          >
            {theme === "dark" ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => {
                const next = !showNotifications;
                closeAllDropdowns();
                setShowNotifications(next);
                if (unreadCount > 0) setUnreadCount(0);
              }}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer relative"
              aria-label="Notifications"
              id="btn-notifications-toggle"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-light-primary dark:bg-dark-primary" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-full mt-3 w-80 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-3 shadow-lg z-50">
                <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant mb-2">
                  <span className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface">Updates</span>
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">OMNI</span>
                </div>

                <div className="space-y-2">
                  {notifications.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-start gap-2.5"
                      >
                        <div className="p-1.5 rounded-md bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface shrink-0">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h5 className="text-xs font-semibold text-light-on-surface dark:text-dark-on-surface truncate">{item.title}</h5>
                            <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">{item.time}</span>
                          </div>
                          <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Account Avatar Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                const next = !showUserDropdown;
                closeAllDropdowns();
                setShowUserDropdown(next);
              }}
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors cursor-pointer"
              id="btn-user-pill"
              aria-label="User account"
              title={user ? (user.isGuest ? "Guest User" : user.name) : "Account"}
            >
              {!avatarError && user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name || "Avatar"}
                  onError={() => setAvatarError(true)}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <span className="text-xs font-semibold">{user ? userInitial : <User className="w-4 h-4" />}</span>
              )}
            </button>

            {showUserDropdown && (
              <div className="absolute right-0 top-full mt-3 w-64 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-3 shadow-lg z-50">
                <div className="flex items-center gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3 mb-2">
                  <div className="w-9 h-9 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-sm font-semibold text-light-on-surface dark:text-dark-on-surface shrink-0">
                    {user ? userInitial : <User className="w-4 h-4" />}
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="font-semibold text-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {user ? user.name : "Guest Explorer"}
                    </h4>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {user ? (user.isGuest ? "Guest Access" : user.email) : "Sign in to save data"}
                    </p>
                  </div>
                </div>

                {(!user || user.isGuest) && (
                  <div className="mb-2 pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                    <button
                      onClick={() => { onOpenAuth(); setShowUserDropdown(false); }}
                      className="w-full py-2 px-3 rounded-full text-xs font-semibold bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </button>
                  </div>
                )}

                <div className="space-y-0.5">
                  {[
                    { id: "dashboard" as AppView, label: "History & Profile", icon: History },
                    { id: "saved" as AppView, label: "Saved Vault", icon: Bookmark },
                    { id: "workspace" as AppView, label: "Workspace", icon: Layers },
                    { id: "folders" as AppView, label: "Folders", icon: Folder },
                    { id: "settings" as AppView, label: "Settings", icon: Settings },
                  ].map(entry => {
                    const Icon = entry.icon;
                    return (
                      <button
                        key={entry.id}
                        onClick={() => { onNavigate(entry.id); setShowUserDropdown(false); }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left transition-colors cursor-pointer"
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{entry.label}</span>
                      </button>
                    );
                  })}

                  {user && !user.isGuest && (
                    <button
                      onClick={() => { onSignOut(); setShowUserDropdown(false); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium text-light-error dark:text-dark-error hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-left transition-colors cursor-pointer mt-1 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Primary Sign In Button (shown for guest/signed-out users on desktop) */}
          {(!user || user.isGuest) && (
            <button
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center justify-center px-4 min-h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-secondary dark:hover:bg-dark-secondary text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              id="btn-navbar-signin"
            >
              Sign In
            </button>
          )}

          {/* Mobile Menu / Sidebar Toggle */}
          <button
            onClick={() => {
              if (onToggleSidebar) {
                onToggleSidebar();
              } else {
                setMobileMenuOpen(!mobileMenuOpen);
              }
            }}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors cursor-pointer"
            id="btn-mobile-nav"
            aria-label="Toggle navigation"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </nav>

      {/* Mobile Drawer Menu Fallback */}
      {mobileMenuOpen && (
        <div className="lg:hidden pointer-events-auto max-w-6xl mx-auto mt-2 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-3 shadow-lg">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeView === item.id || (item.id === 'home' && activeView === 'results');
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`p-2.5 rounded-md text-xs font-medium flex items-center gap-2 border text-left cursor-pointer transition-colors ${
                    isActive
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary border-transparent"
                      : "bg-light-surface-container-low dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
