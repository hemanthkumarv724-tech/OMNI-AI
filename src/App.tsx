import React, { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";

import { 
  WebResult, ImageResult, VideoResult, ChatMessage, 
  BookmarkItem, UserProfile, SearchSettings, AppView 
} from "./types";

// Import subcomponents
import Navbar from "./components/Navbar";
import SearchHome from "./components/SearchHome";
import SearchResults from "./components/SearchResults";
import AIChatConsole from "./components/AIChatConsole";
import AIChatWorkspace from "./components/AIChatWorkspace";
import LensCamera from "./components/LensCamera";
import UserDashboard from "./components/UserDashboard";
import AuthModal from "./components/AuthModal";
import LandingView from "./components/LandingView";
import TranslatorView from "./components/TranslatorView";
import StudentPDFReader from "./components/StudentPDFReader";
import StudentAssistantView from "./components/StudentAssistantView";
import ImageUnderstandingView from "./components/ImageUnderstandingView";
import ImageGeneratorView from "./components/ImageGeneratorView";
import AIToolsView from "./components/AIToolsView";
import FoldersView from "./components/FoldersView";
import AboutView from "./components/AboutView";
import AdminDashboardView from "./components/AdminDashboardView";
import VoiceAssistantModal from "./components/VoiceAssistantModal";
import SettingsView from "./components/SettingsView";
import CinematicStudio from "./components/CinematicStudio";
import DownloadsView from "./components/DownloadsView";
import ImageEditorView from "./components/ImageEditorView";
import SavedView from "./components/SavedView";
import { Sidebar } from "./components/Sidebar";
import { WorkspaceView } from "./components/WorkspaceView";
import LoginView from "./components/LoginView";
import SignupView from "./components/SignupView";
import ForgotPasswordView from "./components/ForgotPasswordView";
import OmniSpiralLogo from "./components/OmniSpiralLogo";
import OmniSpiralLoader from "./components/OmniSpiralLoader";
import WorldUpdatesView from "./components/WorldUpdatesView";

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('login');
  const [authChecking, setAuthChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<'web' | 'ai'>('web');
  const [results, setResults] = useState<{ web: WebResult[]; images: ImageResult[]; videos: VideoResult[] }>({
    web: [],
    images: [],
    videos: []
  });
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Chat thread states (for follow-ups)
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Auth, Popovers, & Settings states
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [lensModalOpen, setLensModalOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [savedBookmarks, setSavedBookmarks] = useState<BookmarkItem[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [settings, setSettings] = useState<SearchSettings>({
    safeSearch: 'moderate',
    region: 'US',
    language: 'en',
    theme: 'dark',
    trackingEnabled: true,
    aiAutoAnswer: true
  });

  const resolveRouteToView = (route: string): AppView => {
    if (route === 'ai' || route === 'ai-mode' || route === 'ai-assistant') return 'ai-mode';
    if (route === 'ai-tools') return 'ai-tools';
    if (route === 'student-helper' || route === 'student-assistant') return 'student-assistant';
    if (route === 'pdf-reader') return 'pdf-reader';
    if (route === 'translator' || route === 'translation' || route === 'translations') return 'translator';
    if (route === 'image-understanding') return 'image-understanding';
    if (route === 'image-generator') return 'image-generator';
    if (route === 'image-editor') return 'image-editor';
    if (route === 'cinematic-studio') return 'cinematic-studio';
    if (route === 'workspace') return 'workspace';
    if (route === 'folders') return 'folders';
    if (route === 'history') return 'history';
    if (route === 'saved') return 'saved';
    if (route === 'downloads') return 'downloads';
    if (route === 'settings') return 'settings';
    if (route === 'about') return 'about';
    if (route === 'admin') return 'admin';
    if (route === 'dashboard') return 'dashboard';
    if (route === 'world-updates') return 'world-updates';
    if (route === 'search') return 'results';
    if (route === 'login') return 'login';
    if (route === 'signup') return 'signup';
    if (route === 'forgot-password') return 'forgot-password';
    return 'home';
  };

  // Verify Auth on mount — LOGIN FIRST ARCHITECTURE
  useEffect(() => {
    const token = localStorage.getItem("search_token");
    const currentPath = window.location.pathname.replace(/^\/+/, '').toLowerCase();
    const currentHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    const rawRoute = currentPath || currentHash;

    if (token) {
      fetch("/api/auth/me", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => {
          if (!res.ok) throw new Error("Stale session");
          return res.json();
        })
        .then(data => {
          setUser(data.user);
          loadUserBookmarks(token);
          setAuthChecking(false);

          // Authenticated: if user was on login, signup, or forgot-password, redirect to home
          if (rawRoute === 'login' || rawRoute === 'signup' || rawRoute === 'forgot-password' || !rawRoute) {
            setActiveView('home');
            window.history.replaceState(null, '', '/');
          } else {
            setActiveView(resolveRouteToView(rawRoute));
          }
        })
        .catch(err => {
          console.warn(err);
          localStorage.removeItem("search_token");
          setUser(null);
          setAuthChecking(false);

          // Unauthenticated: redirect to login or requested public auth page
          if (rawRoute === 'signup') {
            setActiveView('signup');
            window.history.replaceState(null, '', '/signup');
          } else if (rawRoute === 'forgot-password') {
            setActiveView('forgot-password');
            window.history.replaceState(null, '', '/forgot-password');
          } else {
            setActiveView('login');
            window.history.replaceState(null, '', '/login');
          }
        });
    } else {
      // Check if active guest session
      const isGuest = localStorage.getItem("omni_is_guest") === "true";
      if (isGuest) {
        setUser({
          email: "guest@omni.ai",
          name: "Guest Explorer",
          searchCount: 0,
          joinedDate: new Date().toLocaleDateString(),
          role: "user",
          isGuest: true
        });
        setAuthChecking(false);
        if (rawRoute === 'login' || rawRoute === 'signup' || rawRoute === 'forgot-password' || !rawRoute) {
          setActiveView('home');
          window.history.replaceState(null, '', '/');
        } else {
          setActiveView(resolveRouteToView(rawRoute));
        }
      } else {
        setUser(null);
        setAuthChecking(false);

        // Unauthenticated: redirect to login or requested public auth page
        if (rawRoute === 'signup') {
          setActiveView('signup');
          window.history.replaceState(null, '', '/signup');
        } else if (rawRoute === 'forgot-password') {
          setActiveView('forgot-password');
          window.history.replaceState(null, '', '/forgot-password');
        } else {
          setActiveView('login');
          window.history.replaceState(null, '', '/login');
        }
      }
    }

    // Load user settings safely
    fetch("/api/settings", {
      headers: token ? { "Authorization": `Bearer ${token}` } : {}
    })
      .then(async res => {
        if (!res.ok) throw new Error("Failed loading settings");
        return res.json();
      })
      .then(data => {
        if (data && typeof data === "object" && !Array.isArray(data)) {
          setSettings(prev => ({ ...prev, ...data }));
          if (data.theme === 'light' || data.theme === 'dark') {
            setTheme(data.theme);
          }
        }
      })
      .catch(e => console.error("Failed loading settings", e));
  }, []);

  // URL routing synchronization (supports path and hash navigation with route protection)
  useEffect(() => {
    const handleUrlRoute = () => {
      if (authChecking) return;
      const path = window.location.pathname.replace(/^\/+/, '').toLowerCase();
      const hash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      const route = path || hash;

      // Check authentication
      if (!user) {
        if (route === 'signup') {
          setActiveView('signup');
        } else if (route === 'forgot-password') {
          setActiveView('forgot-password');
        } else {
          setActiveView('login');
          if (window.location.pathname !== '/login') {
            window.history.replaceState(null, '', '/login');
          }
        }
        return;
      }

      // If user is authenticated and visits login/signup/forgot-password, redirect to /
      if (route === 'login' || route === 'signup' || route === 'forgot-password') {
        setActiveView('home');
        window.history.replaceState(null, '', '/');
        return;
      }

      if (route === 'voice') setVoiceModalOpen(true);
      else if (route === 'lens') setLensModalOpen(true);
      else setActiveView(resolveRouteToView(route));
    };

    window.addEventListener('popstate', handleUrlRoute);
    window.addEventListener('hashchange', handleUrlRoute);
    return () => {
      window.removeEventListener('popstate', handleUrlRoute);
      window.removeEventListener('hashchange', handleUrlRoute);
    };
  }, [user, authChecking]);

  // Update browser URL on activeView change
  useEffect(() => {
    if (authChecking) return;

    const routeMap: Partial<Record<AppView, string>> = {
      'home': '',
      'login': 'login',
      'signup': 'signup',
      'forgot-password': 'forgot-password',
      'results': 'search',
      'ai-mode': 'ai-assistant',
      'ai-tools': 'ai-tools',
      'translator': 'translator',
      'pdf-reader': 'pdf-reader',
      'student-assistant': 'student-helper',
      'image-understanding': 'image-understanding',
      'image-generator': 'image-generator',
      'image-editor': 'image-editor',
      'cinematic-studio': 'cinematic-studio',
      'workspace': 'workspace',
      'folders': 'folders',
      'history': 'history',
      'saved': 'saved',
      'downloads': 'downloads',
      'settings': 'settings',
      'about': 'about',
      'admin': 'admin',
      'dashboard': 'dashboard',
      'world-updates': 'world-updates',
      'landing': 'explore'
    };

    const targetRoute = routeMap[activeView];
    if (targetRoute !== undefined) {
      const currentPath = window.location.pathname.replace(/^\/+/, '');
      if (currentPath !== targetRoute && !(targetRoute === '' && currentPath === '')) {
        window.history.replaceState(null, '', targetRoute ? `/${targetRoute}` : '/');
      }
    }
  }, [activeView, authChecking]);

  // Update body theme tags
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#0A0A0C';
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#FAFAFA';
    }
  }, [theme]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice(prev => (prev === msg ? null : prev));
    }, 3500);
  };

  const loadUserBookmarks = (token: string) => {
    fetch("/api/bookmarks", {
      headers: { "Authorization": `Bearer ${token}` }
    })
      .then(async res => {
        if (!res.ok) throw new Error("Failed to load bookmarks");
        return res.json();
      })
      .then(data => {
        if (Array.isArray(data)) setSavedBookmarks(data);
      })
      .catch(err => console.error(err));
  };

  const handleAuthSuccess = (token: string, userProfile: UserProfile) => {
    localStorage.setItem("search_token", token);
    setUser(userProfile);
    loadUserBookmarks(token);
    setActiveView('home');
    window.history.replaceState(null, '', '/');

    fetch("/api/settings", {
      headers: { "Authorization": `Bearer ${token}` }
    })
      .then(async res => {
        if (!res.ok) throw new Error("Failed loading settings");
        return res.json();
      })
      .then(data => {
        if (data && typeof data === "object" && !Array.isArray(data)) {
          setSettings(prev => ({ ...prev, ...data }));
          if (data.theme === 'light' || data.theme === 'dark') setTheme(data.theme);
        }
      })
      .catch(err => console.error(err));
  };

  const handleGuestAccess = () => {
    const guestUser: UserProfile = {
      email: "guest@omni.ai",
      name: "Guest Explorer",
      searchCount: 0,
      joinedDate: new Date().toLocaleDateString(),
      role: "user",
      isGuest: true
    };
    setUser(guestUser);
    localStorage.setItem("omni_is_guest", "true");
    localStorage.removeItem("search_token");
    localStorage.removeItem("search_user");
    setActiveView("home");
    window.history.replaceState(null, "", "/");
  };

  const handleSignOut = async () => {
    const token = localStorage.getItem("search_token");
    if (token) {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      }).catch(e => console.error(e));
    }
    localStorage.removeItem("search_token");
    localStorage.removeItem("search_user");
    localStorage.removeItem("omni_is_guest");
    setUser(null);
    setSavedBookmarks([]);
    setActiveView('login');
    window.history.replaceState(null, '', '/login');
  };

  // Perform ultra-fast search queries with request cancellation & progressive streaming
  const handleSearch = async (query: string, mode: 'web' | 'ai', imageBase64?: string) => {
    const clean = query.trim();
    if (!clean) return;

    // Prevent accidental duplicate submissions while the same request is in-flight
    if (aiLoading && searchQuery === clean) return;

    // 1. Immediately cancel any obsolete in-flight searches
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const abortController = new AbortController();
    searchAbortRef.current = abortController;

    setSearchQuery(clean);
    setSearchMode(mode);
    setAiLoading(true);
    setAiAnswer("");
    setSearchError(null);
    setChatHistory([]); // Reset thread for new query
    setActiveView('results');

    // Asynchronously record search in permanent history for authenticated users
    const token = localStorage.getItem("search_token");
    if (settings.trackingEnabled && user && !user.isGuest && token) {
      fetch("/api/history", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          query: clean,
          type: imageBase64 ? 'image' : 'text',
          mode
        })
      }).catch(e => console.error(e));
    }

    try {
      // 2. Ultra-Fast Search with Streaming Support (/api/search/stream)
      const streamRes = await fetch(`/api/search/stream?q=${encodeURIComponent(clean)}`, {
        signal: abortController.signal
      });

      if (!streamRes.ok || !streamRes.body) {
        throw new Error("Stream endpoint unavailable");
      }

      const reader = streamRes.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let hasReceivedFirstToken = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const eventStr of events) {
          const trimmed = eventStr.trim();
          if (!trimmed.startsWith("data: ")) continue;
          const jsonStr = trimmed.slice(6);
          try {
            const event = JSON.parse(jsonStr);

            if (event.type === "chunk" && event.text) {
              if (!hasReceivedFirstToken) {
                hasReceivedFirstToken = true;
                setAiLoading(false); // First token arrived! Immediately hide loading indicator and stream response!
              }
              setAiAnswer(prev => prev + event.text);
            } else if (event.type === "done" && event.metadata) {
              setResults(event.metadata);
              if (!hasReceivedFirstToken && event.metadata.aiSummary) {
                setAiAnswer(event.metadata.aiSummary);
              }
            } else if (event.type === "error") {
              setSearchError(event.message || "Search service is temporarily busy.");
            }
          } catch (err) {
            console.error("Error parsing stream chunk:", err);
          }
        }
      }
    } catch (e: any) {
      if (e.name === "AbortError") {
        // Request was cancelled intentionally by a new query submission
        return;
      }
      console.warn("Streaming connection fallback:", e?.message);

      // Fast non-streaming fallback
      try {
        const fallbackRes = await fetch(`/api/search?q=${encodeURIComponent(clean)}`, {
          signal: abortController.signal
        });
        const fallbackData = await fallbackRes.json();
        setResults(fallbackData);
        if (fallbackData.aiSummary) {
          setAiAnswer(fallbackData.aiSummary);
        } else {
          setSearchError("No response received for this query. Please retry.");
        }
      } catch (fallbackErr: any) {
        if (fallbackErr.name !== "AbortError") {
          console.error("Search execution fallback error:", fallbackErr);
          setSearchError("Search service is temporarily unavailable. Please retry.");
        }
      }
    } finally {
      if (searchAbortRef.current === abortController) {
        setAiLoading(false);
      }
    }
  };

  // Handle conversational chat followups in Search Results sidebar
  const handleSendChatMessage = async (text: string) => {
    if (!text.trim()) return;
    
    const userMsg: ChatMessage = {
      id: "chat-msg-user-" + Math.random().toString(36).substring(2),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedHistory = [...chatHistory, userMsg];
    setChatHistory(updatedHistory);
    setChatLoading(true);

    try {
      const aiRes = await fetch("/api/ai-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query: text,
          history: updatedHistory
        })
      });
      const aiData = await aiRes.json();

      const modelMsg: ChatMessage = {
        id: "chat-msg-model-" + Math.random().toString(36).substring(2),
        role: "model",
        content: aiData.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setChatHistory(prev => [...prev, modelMsg]);
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  };

  // Bookmark saved results
  const handleBookmark = async (item: { title: string; url: string; type: string; snippet?: string }) => {
    const token = localStorage.getItem("search_token");
    if (!token) {
      setAuthModalOpen(true);
      return;
    }

    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ ...item, query: searchQuery })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showNotice(err.error || "Failed to bookmark.");
        return;
      }

      loadUserBookmarks(token);
      showNotice("Saved to bookmarks.");
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateSettings = async (newSettings: SearchSettings) => {
    setSettings(newSettings);
    const token = localStorage.getItem("search_token");
    fetch("/api/settings", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {})
      },
      body: JSON.stringify(newSettings)
    }).catch(e => console.error(e));
  };

  const [selectedTranslation, setSelectedTranslation] = useState<any>(null);

  const handleNavigate = (view: AppView, payload?: any) => {
    // Unauthenticated protection: redirect any protected views to login
    if (!user && view !== 'login' && view !== 'signup' && view !== 'forgot-password') {
      setActiveView('login');
      window.history.pushState(null, '', '/login');
      return;
    }
    // Authenticated user trying to navigate to auth screens: redirect to home
    if (user && (view === 'login' || view === 'signup' || view === 'forgot-password')) {
      setActiveView('home');
      window.history.pushState(null, '', '/');
      return;
    }

    if (view === 'voice') {
      setVoiceModalOpen(true);
      return;
    }
    if (view === 'lens') {
      setLensModalOpen(true);
      return;
    }
    if (view === 'translator') {
      if (payload) {
        setSelectedTranslation(payload);
      }
    }
    setActiveView(view);
  };

  // Dedicated transparent loading screen sitting directly on page background
  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface">
        <OmniSpiralLoader theme={theme} />
      </div>
    );
  }

  // Auth views (login, signup, forgot-password) rendered without navbar/sidebar
  const isAuthView = activeView === 'login' || activeView === 'signup' || activeView === 'forgot-password';
  if (isAuthView) {
    return (
      <div className="min-h-screen flex flex-col font-body transition-colors duration-200 relative bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface selection:bg-light-primary selection:text-light-on-primary dark:selection:bg-dark-primary dark:selection:text-dark-on-primary" id="app-root-container">
        {activeView === 'login' && (
          <LoginView 
            onAuthSuccess={handleAuthSuccess} 
            onGuestAccess={handleGuestAccess}
            onNavigate={(route) => {
              setActiveView(route);
              window.history.pushState(null, '', `/${route}`);
            }}
            theme={theme}
          />
        )}
        {activeView === 'signup' && (
          <SignupView 
            onAuthSuccess={handleAuthSuccess} 
            onNavigate={(route) => {
              setActiveView(route);
              window.history.pushState(null, '', `/${route}`);
            }}
            theme={theme}
          />
        )}
        {activeView === 'forgot-password' && (
          <ForgotPasswordView 
            onNavigate={(route) => {
              setActiveView(route);
              window.history.pushState(null, '', `/${route}`);
            }}
            theme={theme}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col font-body transition-colors duration-200 relative bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface selection:bg-light-primary selection:text-light-on-primary dark:selection:bg-dark-primary dark:selection:text-dark-on-primary" id="app-root-container">

      {/* Universal navigation layout */}
      <Navbar
        user={user}
        activeView={activeView}
        onNavigate={handleNavigate}
        onSignOut={handleSignOut}
        onOpenAuth={() => setAuthModalOpen(true)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        theme={theme}
        setTheme={setTheme}
        onOpenVoice={() => setVoiceModalOpen(true)}
        onToggleSidebar={() => setSidebarOpen(prev => !prev)}
      />

      {/* Clean Unified Sidebar */}
      <Sidebar
        activeView={activeView}
        onNavigate={handleNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
      />

      {/* Main View Router */}
      <main className={`flex-1 relative z-10 transition-all duration-300 ${activeView === 'home' ? 'pl-0' : (sidebarCollapsed ? 'md:pl-16' : 'md:pl-56')}`}>
        
        {/* VIEW 1: HOME SEARCH LANDING SCREEN */}
        {activeView === 'home' && (
          <SearchHome
            onSearch={handleSearch}
            settings={settings}
            theme={theme}
            onTriggerLens={() => setLensModalOpen(true)}
            onNavigate={handleNavigate}
          />
        )}

        {/* VIEW 2: LANDING SHOWCASE SCREEN */}
        {activeView === 'landing' && (
          <LandingView
            onNavigate={handleNavigate}
            onSearch={handleSearch}
            theme={theme}
          />
        )}

        {/* VIEW 3: SEARCH RESULTS & SIDEWAYS CO-PILOT CHAT PANEL */}
        {activeView === 'results' && (
          <div className="flex flex-col xl:flex-row h-[calc(100vh-4rem)] overflow-hidden">
            {/* Left Search results list viewport */}
            <div className="flex-1 overflow-y-auto" id="left-results-viewport">
              <SearchResults
                query={searchQuery}
                results={results}
                aiAnswer={aiAnswer}
                aiLoading={aiLoading}
                searchError={searchError}
                onRetry={() => handleSearch(searchQuery, searchMode)}
                onBookmark={handleBookmark}
                savedBookmarks={savedBookmarks}
                settings={settings}
                theme={theme}
                onFollowUpSearch={(q) => handleSearch(q, searchMode)}
                onTriggerLens={() => setLensModalOpen(true)}
              />
            </div>

            {/* Right Chat assistant co-pilot panel (if AI Mode is enabled) */}
            {searchMode === 'ai' && (
              <div className="w-full xl:w-96 border-t xl:border-t-0 xl:border-l shrink-0 h-96 xl:h-full p-4 flex flex-col bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant" id="right-chat-viewport">
                <AIChatConsole
                  query={searchQuery}
                  chatHistory={chatHistory}
                  onSendMessage={handleSendChatMessage}
                  loading={chatLoading}
                  onClearHistory={() => setChatHistory([])}
                  theme={theme}
                />
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: DEDICATED FULL AI CHAT WORKSPACE */}
        {activeView === 'ai-mode' && (
          <AIChatWorkspace
            theme={theme}
            initialQuery={searchQuery}
          />
        )}

        {/* VIEW 5: SPECIALIZED AI TOOLS */}
        {activeView === 'ai-tools' && (
          <AIToolsView
            onNavigate={handleNavigate}
            onSelectSearch={(q, m) => handleSearch(q, m)}
            theme={theme}
          />
        )}

        {/* VIEW 6: GLOBAL DYNAMIC TRANSLATOR */}
        {activeView === 'translator' && (
          <TranslatorView 
            theme={theme}
            initialTranslation={selectedTranslation}
            onNavigate={handleNavigate}
          />
        )}

        {/* VIEW 7: STUDENT PDF & SYLLABUS READER */}
        {activeView === 'pdf-reader' && (
          <StudentPDFReader theme={theme} />
        )}

        {/* VIEW 8: UNIVERSITY STUDENT EXAM ASSISTANT */}
        {activeView === 'student-assistant' && (
          <StudentAssistantView theme={theme} />
        )}

        {/* VIEW 9: MULTIMODAL IMAGE UNDERSTANDING */}
        {activeView === 'image-understanding' && (
          <ImageUnderstandingView
            theme={theme}
            onSearchQuery={(q, m) => handleSearch(q, m)}
          />
        )}

        {/* VIEW 10: AI IMAGE GENERATOR */}
        {activeView === 'image-generator' && (
          <ImageGeneratorView theme={theme} />
        )}

        {/* VIEW 11: WORKSPACE HUB */}
        {activeView === 'workspace' && (
          <WorkspaceView
            theme={theme}
            onNavigate={handleNavigate}
            onSelectSearch={(q, m) => handleSearch(q, m)}
          />
        )}

        {/* VIEW 12: WORKSPACES & FOLDERS */}
        {activeView === 'folders' && (
          <FoldersView
            theme={theme}
            onSelectSearch={(q, m) => handleSearch(q, m)}
            onNavigate={handleNavigate}
          />
        )}

        {/* VIEW 12: DEDICATED SAVED VAULT VIEW */}
        {activeView === 'saved' && (
          <SavedView
            theme={theme}
            onNavigate={handleNavigate}
            onSelectSearch={(q, m) => handleSearch(q, m)}
          />
        )}

        {/* VIEW 13: USER HISTORY LOGS & STATS DASHBOARD */}
        {(activeView === 'dashboard' || activeView === 'history') && (
          <UserDashboard
            user={user}
            theme={theme}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onBackHome={() => setActiveView('home')}
            onSelectQuery={(q, m) => handleSearch(q, m)}
          />
        )}

        {/* VIEW 14: OFFICIAL ABOUT & GOVERNANCE VIEW */}
        {activeView === 'about' && (
          <AboutView theme={theme} />
        )}

        {/* VIEW 15: TELEMETRY ADMIN DASHBOARD */}
        {activeView === 'admin' && (
          <AdminDashboardView theme={theme} />
        )}

        {/* VIEW 16: SETTINGS & PREFERENCES VIEW */}
        {activeView === 'settings' && (
          <SettingsView
            theme={theme}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onClose={() => setActiveView('home')}
          />
        )}

        {/* VIEW 17: CINEMATIC STUDIO */}
        {activeView === 'cinematic-studio' && (
          <CinematicStudio
            theme={theme}
            onNavigateFolders={() => setActiveView('folders')}
          />
        )}

        {/* VIEW 18: DOWNLOADS REPOSITORY */}
        {activeView === 'downloads' && (
          <DownloadsView
            theme={theme}
            onNavigate={(view) => setActiveView(view)}
          />
        )}

        {/* VIEW 19: AI IMAGE EDITOR */}
        {activeView === 'image-editor' && (
          <ImageEditorView
            theme={theme}
            onNavigateFolders={() => setActiveView('folders')}
          />
        )}

        {/* VIEW 20: LIVE WORLD UPDATES & EVENTS */}
        {activeView === 'world-updates' && (
          <WorldUpdatesView
            theme={theme}
            onBookmark={handleBookmark}
            savedBookmarks={savedBookmarks}
          />
        )}

      </main>

      {/* FLOATING DIALOGS & OVERLAYS */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        theme={theme}
      />

      <LensCamera
        isOpen={lensModalOpen}
        onClose={() => setLensModalOpen(false)}
        onSearchQuery={handleSearch}
        theme={theme}
      />

      <VoiceAssistantModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        onSearch={handleSearch}
        theme={theme}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-medium shadow-lg"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
}
