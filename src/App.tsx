import React, { useState, useEffect, useRef, Suspense, lazy } from "react";
import { X } from "lucide-react";

import { 
  WebResult, ImageResult, VideoResult, 
  BookmarkItem, UserProfile, SearchSettings, AppView, SearchTurn
} from "./types";

// Core eager shell components for instant initial render
import Navbar from "./components/Navbar";
import SearchHome from "./components/SearchHome";
import SearchResults from "./components/SearchResults";
import AuthModal from "./components/AuthModal";
import LoginView from "./components/LoginView";
import SignupView from "./components/SignupView";
import ForgotPasswordView from "./components/ForgotPasswordView";
import OmniSpiralLogo from "./components/OmniSpiralLogo";
import OmniSpiralLoader from "./components/OmniSpiralLoader";

// Lazy-loaded heavy views (loaded on demand to keep startup fast)
const AIChatWorkspace = lazy(() => import("./components/AIChatWorkspace"));
const LensCamera = lazy(() => import("./components/LensCamera"));
const UserDashboard = lazy(() => import("./components/UserDashboard"));
const LandingView = lazy(() => import("./components/LandingView"));
const TranslatorView = lazy(() => import("./components/TranslatorView"));
const StudentPDFReader = lazy(() => import("./components/StudentPDFReader"));
const StudentAssistantView = lazy(() => import("./components/StudentAssistantView"));
const ImageUnderstandingView = lazy(() => import("./components/ImageUnderstandingView"));
const ImageGeneratorView = lazy(() => import("./components/ImageGeneratorView"));
const AIToolsView = lazy(() => import("./components/AIToolsView"));
const FoldersView = lazy(() => import("./components/FoldersView"));
const AboutView = lazy(() => import("./components/AboutView"));
const AdminDashboardView = lazy(() => import("./components/AdminDashboardView"));
const VoiceAssistantModal = lazy(() => import("./components/VoiceAssistantModal"));
const SettingsView = lazy(() => import("./components/SettingsView"));
const CinematicStudio = lazy(() => import("./components/CinematicStudio"));
const DownloadsView = lazy(() => import("./components/DownloadsView"));
const ImageEditorView = lazy(() => import("./components/ImageEditorView"));
const SavedView = lazy(() => import("./components/SavedView"));
const WorkspaceView = lazy(() => import("./components/WorkspaceView"));
const WorldUpdatesView = lazy(() => import("./components/WorldUpdatesView"));

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('login');
  const [authChecking, setAuthChecking] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<'web' | 'ai'>('web');
  const [results, setResults] = useState<{
    web: WebResult[];
    images: ImageResult[];
    videos: VideoResult[];
    intent?: "direct_answer" | "web_request" | "current_info";
    sources?: WebResult[];
  }>({
    web: [],
    images: [],
    videos: [],
    sources: []
  });
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [searchStatus, setSearchStatus] = useState<'idle' | 'loading' | 'success' | 'error' | 'cancelled'>('idle');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchThread, setSearchThread] = useState<SearchTurn[]>([]);
  const searchAbortRef = useRef<AbortController | null>(null);
  const activeQueryRef = useRef<string>("");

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

  // Update body theme, canvas color, live accent color, and font scale (Black & White default)
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.style.backgroundColor = '#0A0A0A';
    } else {
      root.classList.remove('dark');
      root.style.backgroundColor = '#FFFFFF';
    }

    const accentPalette: Record<string, { light: string; lightHover: string; lightFg: string; dark: string; darkHover: string; darkFg: string; rgb: string; darkRgb: string }> = {
      '#0A0A0A': { light: '#0A0A0A', lightHover: '#262626', lightFg: '#FFFFFF', dark: '#FAFAFA', darkHover: '#E5E5E5', darkFg: '#0A0A0A', rgb: '10, 10, 10', darkRgb: '250, 250, 250' },
      '#6B7280': { light: '#6B7280', lightHover: '#525866', lightFg: '#FFFFFF', dark: '#9CA3AF', darkHover: '#B2B8C2', darkFg: '#0A0A0A', rgb: '107, 114, 128', darkRgb: '156, 163, 175' },
      '#C96442': { light: '#C96442', lightHover: '#B35536', lightFg: '#FFFFFF', dark: '#D97757', darkHover: '#E0876A', darkFg: '#FFFFFF', rgb: '201, 100, 66', darkRgb: '217, 119, 87' },
      '#5B6B7F': { light: '#4F5F73', lightHover: '#414F60', lightFg: '#FFFFFF', dark: '#8A9DB5', darkHover: '#9FB0C4', darkFg: '#0A0A0A', rgb: '79, 95, 115', darkRgb: '138, 157, 181' },
      '#3F6E57': { light: '#35614B', lightHover: '#2B503E', lightFg: '#FFFFFF', dark: '#6DA88B', darkHover: '#82B69C', darkFg: '#0A0A0A', rgb: '53, 97, 75', darkRgb: '109, 168, 139' },
      '#7B5EA7': { light: '#6A4E94', lightHover: '#58407D', lightFg: '#FFFFFF', dark: '#A68CD0', darkHover: '#B6A0DA', darkFg: '#0A0A0A', rgb: '106, 78, 148', darkRgb: '166, 140, 208' },
      '#3B6E8C': { light: '#2E5E7A', lightHover: '#244C64', lightFg: '#FFFFFF', dark: '#6DA2C2', darkHover: '#82B2CE', darkFg: '#0A0A0A', rgb: '46, 94, 122', darkRgb: '109, 162, 194' },
    };
    const chosen = accentPalette[settings.accentColor || '#0A0A0A'] || accentPalette['#0A0A0A'];
    if (theme === 'dark') {
      root.style.setProperty('--omni-accent', chosen.dark);
      root.style.setProperty('--omni-accent-hover', chosen.darkHover);
      root.style.setProperty('--omni-accent-fg', chosen.darkFg);
      root.style.setProperty('--omni-accent-soft', `rgba(${chosen.darkRgb}, 0.14)`);
    } else {
      root.style.setProperty('--omni-accent', chosen.light);
      root.style.setProperty('--omni-accent-hover', chosen.lightHover);
      root.style.setProperty('--omni-accent-fg', chosen.lightFg);
      root.style.setProperty('--omni-accent-soft', `rgba(${chosen.rgb}, 0.08)`);
    }

    root.setAttribute('data-font-size', settings.fontSize || 'base');
  }, [theme, settings.accentColor, settings.fontSize]);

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

  const updateSearchTurn = (turnId: string, updater: (turn: SearchTurn) => SearchTurn) => {
    setSearchThread(prev => prev.map(t => (t.id === turnId ? updater(t) : t)));
  };

  // Perform search queries with full request lifecycle (idle/loading/success/error/cancelled), cancellation, thread append & streaming
  const handleSearch = async (
    query: string,
    mode: 'web' | 'ai',
    imageBase64?: string,
    isRetry = false,
    options?: { append?: boolean; turnId?: string }
  ) => {
    const clean = query.trim();
    if (!clean) return;

    // Prevent accidental duplicate submissions while the same request is in-flight (unless explicitly retrying)
    if (!isRetry && !options?.append && searchStatus === 'loading' && activeQueryRef.current === clean && searchMode === mode) return;

    // 1. Cancel any previous in-flight search
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const abortController = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, 30000);
    searchAbortRef.current = abortController;
    activeQueryRef.current = clean;

    const turnId = (isRetry && options?.turnId) ? options.turnId : `turn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const emptyResults = { web: [] as WebResult[], images: [] as ImageResult[], videos: [] as VideoResult[], sources: [] as WebResult[] };

    // Build recent conversation context for follow-ups (and retries of follow-up turns)
    const conversationHistory = (() => {
      if (isRetry && options?.turnId) {
        const targetIndex = searchThread.findIndex(t => t.id === options.turnId);
        const priorTurns = targetIndex > 0 ? searchThread.slice(0, targetIndex) : [];
        return priorTurns
          .filter(t => t.query && t.aiAnswer && !t.searchError)
          .slice(-4)
          .map(t => ({
            query: t.query.slice(0, 400),
            answer: t.aiAnswer.slice(0, 900)
          }));
      }
      if (options?.append) {
        return searchThread
          .filter(t => t.query && t.aiAnswer && !t.searchError)
          .slice(-4)
          .map(t => ({
            query: t.query.slice(0, 400),
            answer: t.aiAnswer.slice(0, 900)
          }));
      }
      return [] as Array<{ query: string; answer: string }>;
    })();
    const hasConversationHistory = conversationHistory.length > 0;

    if (isRetry && options?.turnId) {
      updateSearchTurn(turnId, t => ({
        ...t,
        aiAnswer: "",
        aiLoading: true,
        searchError: null,
        results: emptyResults
      }));
    } else if (options?.append) {
      const newTurn: SearchTurn = {
        id: turnId,
        query: clean,
        mode,
        imagePreview: imageBase64,
        aiAnswer: "",
        aiLoading: true,
        searchError: null,
        results: emptyResults,
        timestamp: Date.now()
      };
      setSearchThread(prev => [
        ...prev.map(t => (t.aiLoading ? { ...t, aiLoading: false } : t)),
        newTurn
      ]);
    } else {
      setSearchThread([
        {
          id: turnId,
          query: clean,
          mode,
          imagePreview: imageBase64,
          aiAnswer: "",
          aiLoading: true,
          searchError: null,
          results: emptyResults,
          timestamp: Date.now()
        }
      ]);
    }

    // Clear top-level active pointers immediately so stale results/errors never bleed into the new query
    setSearchQuery(clean);
    setSearchMode(mode);
    setResults(emptyResults);
    setAiAnswer("");
    setSearchError(null);
    setSearchStatus('loading');
    setAiLoading(true);
    setActiveView('results');

    // Quick offline detection
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      window.clearTimeout(timeoutId);
      const offlineMsg = "Network unavailable. Check your internet connection and retry.";
      setAiLoading(false);
      setSearchStatus('error');
      setSearchError(offlineMsg);
      updateSearchTurn(turnId, t => ({ ...t, aiLoading: false, searchError: offlineMsg }));
      return;
    }

    const userTz = (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
      } catch {
        return "Asia/Kolkata";
      }
    })();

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

    const encodedQ = encodeURIComponent(clean);
    const encodedTz = encodeURIComponent(userTz);
    let hasReceivedFirstToken = false;
    let streamErrorMsg: string | null = null;
    let streamSucceeded = false;

    try {
      // 2. Streaming Search (/api/search/stream — POST with history for follow-ups, GET for fresh searches)
      const streamRes = hasConversationHistory
        ? await fetch("/api/search/stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: clean, tz: userTz, history: conversationHistory }),
            signal: abortController.signal
          })
        : await fetch(`/api/search/stream?q=${encodedQ}&tz=${encodedTz}`, {
            signal: abortController.signal
          });

      const contentType = streamRes.headers.get("content-type") || "";
      if (!streamRes.ok || !streamRes.body || !contentType.includes("text/event-stream")) {
        let serverErr = "Stream endpoint unavailable";
        try {
          const text = await streamRes.text();
          const parsed = text ? JSON.parse(text) : null;
          if (parsed?.error || parsed?.message) serverErr = parsed.error || parsed.message;
        } catch {
          // fall through to non-stream fallback
        }
        throw new Error(serverErr);
      }

      const reader = streamRes.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      const processEventBlock = (eventStr: string) => {
        const trimmed = eventStr.trim();
        if (!trimmed.startsWith("data: ")) return;
        const jsonStr = trimmed.slice(6);
        try {
          const event = JSON.parse(jsonStr);
          if (searchAbortRef.current !== abortController) return;

          if (event.type === "chunk" && event.text) {
            if (!hasReceivedFirstToken) {
              hasReceivedFirstToken = true;
              setAiLoading(false);
              setSearchStatus('success');
            }
            setAiAnswer(prev => prev + event.text);
            updateSearchTurn(turnId, t => ({
              ...t,
              aiAnswer: t.aiAnswer + event.text,
              aiLoading: false,
              searchError: null
            }));
          } else if (event.type === "done" && event.metadata) {
            streamSucceeded = true;
            setResults(event.metadata);
            if (!hasReceivedFirstToken && event.metadata.aiSummary) {
              hasReceivedFirstToken = true;
              setAiAnswer(event.metadata.aiSummary);
            }
            updateSearchTurn(turnId, t => ({
              ...t,
              results: event.metadata,
              aiAnswer: t.aiAnswer || event.metadata.aiSummary || "",
              aiLoading: false
            }));
            setSearchStatus('success');
            setAiLoading(false);
          } else if (event.type === "error") {
            if (!hasReceivedFirstToken) {
              streamErrorMsg = event.message || "Search service is temporarily unavailable. Please retry.";
              if (event.metadata) {
                setResults(event.metadata);
              }
              setSearchError(streamErrorMsg);
              setSearchStatus('error');
              updateSearchTurn(turnId, t => ({
                ...t,
                results: event.metadata || t.results,
                searchError: streamErrorMsg,
                aiLoading: false
              }));
            } else {
              updateSearchTurn(turnId, t => ({ ...t, aiLoading: false }));
            }
            setAiLoading(false);
          }
        } catch (err) {
          console.error("Error parsing stream chunk:", err);
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const eventStr of events) {
          processEventBlock(eventStr);
        }
      }
      if (buffer.trim()) {
        processEventBlock(buffer);
      }

      // If stream ended silently with zero tokens and no explicit error, trigger non-stream fallback
      if (!hasReceivedFirstToken && !streamErrorMsg && !streamSucceeded) {
        throw new Error("Empty stream response");
      }
    } catch (e: any) {
      if (e?.name === "AbortError") {
        if (timedOut && searchAbortRef.current === abortController) {
          const timeoutMsg = "Search request timed out. Please retry.";
          setSearchStatus('error');
          setSearchError(timeoutMsg);
          setAiLoading(false);
          updateSearchTurn(turnId, t => ({ ...t, aiLoading: false, searchError: timeoutMsg }));
        } else if (searchAbortRef.current === abortController) {
          setSearchStatus('cancelled');
          setAiLoading(false);
          updateSearchTurn(turnId, t => ({ ...t, aiLoading: false }));
        }
        return;
      }

      // If this request was replaced by a newer search, ignore
      if (searchAbortRef.current !== abortController) return;

      console.warn("Streaming search fallback:", e?.message);

      // 3. Non-streaming fallback (/api/search)
      try {
        const fallbackRes = hasConversationHistory
          ? await fetch("/api/search", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ query: clean, tz: userTz, history: conversationHistory }),
              signal: abortController.signal
            })
          : await fetch(`/api/search?q=${encodedQ}&tz=${encodedTz}`, {
              signal: abortController.signal
            });
        const rawText = await fallbackRes.text();
        let fallbackData: any = null;
        try {
          fallbackData = rawText ? JSON.parse(rawText) : null;
        } catch {
          fallbackData = null;
        }

        if (searchAbortRef.current !== abortController) return;

        if (!fallbackRes.ok || !fallbackData) {
          setSearchStatus('error');
          const fallbackMessage =
            fallbackData?.error ||
            fallbackData?.message ||
            (fallbackRes.status === 404
              ? "Search API endpoint was not found on this deployment. Ensure backend API routes and GEMINI_API_KEY are deployed."
              : "Search service is temporarily unavailable. Please retry.");
          setSearchError(fallbackMessage);
          updateSearchTurn(turnId, t => ({ ...t, aiLoading: false, searchError: fallbackMessage }));
          return;
        }

        setResults(fallbackData);
        if (fallbackData.aiSummary) {
          setAiAnswer(fallbackData.aiSummary);
          setSearchError(null);
          setSearchStatus('success');
          updateSearchTurn(turnId, t => ({
            ...t,
            results: fallbackData,
            aiAnswer: fallbackData.aiSummary,
            searchError: null,
            aiLoading: false
          }));
        } else if (fallbackData.error) {
          setSearchStatus('error');
          setSearchError(fallbackData.error);
          updateSearchTurn(turnId, t => ({
            ...t,
            results: fallbackData,
            searchError: fallbackData.error,
            aiLoading: false
          }));
        } else {
          const emptyMsg = "No response received for this query. Please retry.";
          setSearchStatus('error');
          setSearchError(emptyMsg);
          updateSearchTurn(turnId, t => ({ ...t, aiLoading: false, searchError: emptyMsg }));
        }
      } catch (fallbackErr: any) {
        if (fallbackErr?.name === "AbortError") {
          if (timedOut && searchAbortRef.current === abortController) {
            const timeoutMsg = "Search request timed out. Please retry.";
            setSearchStatus('error');
            setSearchError(timeoutMsg);
            updateSearchTurn(turnId, t => ({ ...t, aiLoading: false, searchError: timeoutMsg }));
          }
          return;
        }
        if (searchAbortRef.current === abortController) {
          console.error("Search execution fallback error:", fallbackErr);
          const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
          const msg = isOffline
            ? "Network unavailable. Check your internet connection and retry."
            : "Search service is temporarily unavailable. Please retry.";
          setSearchStatus('error');
          setSearchError(msg);
          updateSearchTurn(turnId, t => ({ ...t, aiLoading: false, searchError: msg }));
        }
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (searchAbortRef.current === abortController) {
        setAiLoading(false);
        updateSearchTurn(turnId, t => ({ ...t, aiLoading: false }));
      }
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
    if (newSettings.theme === 'light' || newSettings.theme === 'dark') {
      setTheme(newSettings.theme);
    }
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
        onNewChat={() => {
          setSearchQuery("");
          setSearchThread([]);
          setResults([]);
          setAiAnswer(null);
          setSearchError(null);
          setSearchMode("ai");
          handleNavigate("home");
        }}
        onSignOut={handleSignOut}
        onOpenAuth={() => setAuthModalOpen(true)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        theme={theme}
        setTheme={setTheme}
        onOpenVoice={() => setVoiceModalOpen(true)}
      />

      {/* Main View Router */}
      <main className="flex-1 w-full relative z-10">
        <Suspense fallback={<div className="min-h-[50vh] flex items-center justify-center"><OmniSpiralLoader theme={theme} /></div>}>
        <div key={activeView} className="omni-page-enter">
        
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

        {/* VIEW 3: DIRECT SEARCH RESULTS */}
        {activeView === 'results' && (
          <div className="min-h-[calc(100vh-3.5rem)] w-full">
            <SearchResults
              query={searchQuery}
              results={results}
              aiAnswer={aiAnswer}
              aiLoading={aiLoading}
              searchError={searchError}
              turns={searchThread}
              onRetry={() => handleSearch(searchQuery, searchMode, undefined, true)}
              onRetryTurn={(turnId, q, m) => handleSearch(q, m, undefined, true, { turnId })}
              onBookmark={handleBookmark}
              savedBookmarks={savedBookmarks}
              settings={settings}
              theme={theme}
              onFollowUpSearch={(q) => handleSearch(q, searchMode, undefined, false, { append: true })}
              onAttachImageSearch={(q, base64) => handleSearch(q, 'ai', base64, false, { append: true })}
              onTriggerLens={() => setLensModalOpen(true)}
            />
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

        </div>
        </Suspense>
      </main>

      {/* FLOATING DIALOGS & OVERLAYS */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        theme={theme}
      />

      {lensModalOpen && (
        <Suspense fallback={null}>
          <LensCamera
            isOpen={lensModalOpen}
            onClose={() => setLensModalOpen(false)}
            onSearchQuery={handleSearch}
            theme={theme}
          />
        </Suspense>
      )}

      {voiceModalOpen && (
        <Suspense fallback={null}>
          <VoiceAssistantModal
            isOpen={voiceModalOpen}
            onClose={() => setVoiceModalOpen(false)}
            onSearch={handleSearch}
            theme={theme}
          />
        </Suspense>
      )}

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
