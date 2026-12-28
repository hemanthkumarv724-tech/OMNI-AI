/**
 * OMNI Central API Inventory & Live Health-Check Registry
 * Informed by https://github.com/public-apis/public-apis
 *
 * Security guarantee:
 * - Secret values are NEVER stored, logged, returned, or serialized by this module.
 * - Only boolean configuration status (`hasKey`) and env variable names are exposed.
 */

export type APIStatus =
  | "Connected"
  | "Working"
  | "Missing API key"
  | "Invalid credentials"
  | "Rate limit reached"
  | "Provider unavailable"
  | "Not configured"
  | "Disabled";

export type APICategory =
  | "AI and Search"
  | "Date, Time and Weather"
  | "Worldwide Information"
  | "Education"
  | "Language"
  | "Images and Documents"
  | "Sports and Finance"
  | "Infrastructure";

export type APIErrorCategory =
  | "none"
  | "missing_key"
  | "auth_error"
  | "rate_limited"
  | "timeout"
  | "network_error"
  | "http_error"
  | "not_supported";

export interface APIRegistryEntry {
  id: string;
  name: string;
  provider: string;
  category: APICategory;
  docsUrl: string;
  purpose: string;
  requiredEnvVar: string | null;
  authMethod: "None (Keyless)" | "API Key" | "OAuth 2.0" | "Local System" | "Browser Native";
  pricing: "Free" | "Free Tier" | "Paid";
  rateLimits: string;
  backendEndpoint: string;
  fallbackNote?: string;
  setupInstructions?: string;
  testable: boolean;
  optional?: boolean;
  // Runtime status fields (never expose secret values!)
  status: APIStatus;
  hasKey: boolean;
  available: boolean;
  errorCategory: APIErrorCategory;
  lastCheckedAt: string | null;
  latencyMs: number | null;
  lastMessage: string;
}

interface InternalDefinition {
  id: string;
  name: string;
  provider: string;
  category: APICategory;
  docsUrl: string;
  purpose: string;
  requiredEnvVar: string | null;
  authMethod: APIRegistryEntry["authMethod"];
  pricing: APIRegistryEntry["pricing"];
  rateLimits: string;
  backendEndpoint: string;
  fallbackNote?: string;
  setupInstructions?: string;
  testable: boolean;
  optional?: boolean;
  probe?: () => Promise<{ ok: boolean; status: APIStatus; errorCategory: APIErrorCategory; message: string; rateLimitNote?: string }>;
}

const runtimeState = new Map<string, {
  status: APIStatus;
  available: boolean;
  errorCategory: APIErrorCategory;
  lastCheckedAt: string;
  latencyMs: number | null;
  lastMessage: string;
}>();

async function fetchWithTimeout(url: string, timeoutMs = 5000, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: { "User-Agent": "OMNI-Platform/1.0", ...headers },
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function classifyHttpFailure(code: number): { status: APIStatus; errorCategory: APIErrorCategory; message: string } {
  if (code === 401 || code === 403) {
    return { status: "Invalid credentials", errorCategory: "auth_error", message: `HTTP ${code}: Authentication or access denied.` };
  }
  if (code === 429) {
    return { status: "Rate limit reached", errorCategory: "rate_limited", message: "HTTP 429: Provider rate limit reached." };
  }
  return { status: "Provider unavailable", errorCategory: "http_error", message: `HTTP ${code}: Upstream provider returned an error.` };
}

function makeSimpleProbe(url: string, label: string) {
  return async () => {
    try {
      const res = await fetchWithTimeout(url, 5500);
      const remaining = res.headers.get("x-ratelimit-remaining");
      const rateNote = remaining ? `Remaining quota: ${remaining}` : undefined;
      if (!res.ok) {
        return { ok: false, ...classifyHttpFailure(res.status), rateLimitNote: rateNote };
      }
      return { ok: true, status: "Working" as APIStatus, errorCategory: "none" as APIErrorCategory, message: `${label} responded normally (HTTP ${res.status}).`, rateLimitNote: rateNote };
    } catch (err: any) {
      if (err?.name === "AbortError") {
        return { ok: false, status: "Provider unavailable" as APIStatus, errorCategory: "timeout" as APIErrorCategory, message: "Request timed out." };
      }
      return { ok: false, status: "Provider unavailable" as APIStatus, errorCategory: "network_error" as APIErrorCategory, message: err?.message || "Network error reaching provider." };
    }
  };
}

export function createAPIDefinitions(opts: {
  testGemini?: () => Promise<{ ok: boolean; message: string; errorCategory?: APIErrorCategory; status?: APIStatus }>;
  checkStorage?: () => { ok: boolean; message: string };
}): InternalDefinition[] {
  return [
    // AI and Search
    {
      id: "gemini-ai",
      name: "Google Gemini AI",
      provider: "Google AI",
      category: "AI and Search",
      docsUrl: "https://ai.google.dev/gemini-api/docs",
      purpose: "Direct answers, streaming responses, vision/OCR, document synthesis, study help, writing/coding assistants, and neural translation.",
      requiredEnvVar: "GEMINI_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "Depends on Google AI Studio tier quota.",
      backendEndpoint: "/api/search/stream, /api/ai/chat, /api/translate, /api/vision, /api/files/analyze",
      setupInstructions: "Create a key in Google AI Studio and set GEMINI_API_KEY in your hosting environment secrets.",
      testable: true,
      probe: async () => {
        if (!process.env.GEMINI_API_KEY) {
          return { ok: false, status: "Missing API key", errorCategory: "missing_key", message: "GEMINI_API_KEY is not set." };
        }
        if (!opts.testGemini) {
          return { ok: true, status: "Connected", errorCategory: "none", message: "GEMINI_API_KEY is configured." };
        }
        const result = await opts.testGemini();
        return {
          ok: result.ok,
          status: result.status || (result.ok ? "Working" : "Provider unavailable"),
          errorCategory: result.errorCategory || (result.ok ? "none" : "http_error"),
          message: result.message,
        };
      },
    },
    {
      id: "wikipedia-search",
      name: "Wikipedia Search API",
      provider: "Wikimedia Foundation",
      category: "AI and Search",
      docsUrl: "https://www.mediawiki.org/wiki/API:Main_page",
      purpose: "Keyless encyclopedic web results, knowledge summaries, and educational references.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Respectful usage with descriptive User-Agent header.",
      backendEndpoint: "/api/web-search",
      testable: true,
      probe: makeSimpleProbe("https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=technology&srlimit=1&format=json", "Wikipedia API"),
    },
    {
      id: "ddg-instant",
      name: "DuckDuckGo Instant Answer",
      provider: "DuckDuckGo",
      category: "AI and Search",
      docsUrl: "https://duckduckgo.com/api",
      purpose: "Fast keyless topic definitions, abstracts, and quick factual answers.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Public non-commercial usage; instant answers only.",
      backendEndpoint: "/api/web-search",
      testable: true,
      probe: makeSimpleProbe("https://api.duckduckgo.com/?q=python&format=json&no_html=1&skip_disambig=1", "DuckDuckGo Instant Answer"),
    },
    {
      id: "search-api-upgrade",
      name: "Dedicated Web Search API (Optional)",
      provider: "Serper / Brave / Google CSE",
      category: "AI and Search",
      docsUrl: "https://brave.com/search/api/",
      purpose: "Optional full-index commercial web search upgrade.",
      requiredEnvVar: "SEARCH_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "Provider-dependent (e.g. 2,000 req/month free on Brave).",
      backendEndpoint: "/api/web-search",
      fallbackNote: "Active keyless multi-source search (Google News RSS + Wikipedia + HN Algolia + DDG Instant).",
      setupInstructions: "Register with Brave Search API or Serper.dev and set SEARCH_API_KEY in server environment secrets.",
      testable: false,
      optional: true,
    },

    // Date, Time and Weather
    {
      id: "system-clock",
      name: "System Clock & IANA Timezones",
      provider: "Node.js Intl Engine",
      category: "Date, Time and Weather",
      docsUrl: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat",
      purpose: "Exact second-by-second date, day, clock, and timezone answers (Asia/Kolkata default) with zero external API latency.",
      requiredEnvVar: null,
      authMethod: "Local System",
      pricing: "Free",
      rateLimits: "Unlimited local computation.",
      backendEndpoint: "/api/time, /api/search/stream",
      testable: true,
      probe: async () => {
        const sample = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "medium" }).format(new Date());
        return { ok: true, status: "Working", errorCategory: "none", message: `Local clock active (IST: ${sample}).` };
      },
    },
    {
      id: "open-meteo",
      name: "Open-Meteo Weather & Geocoding",
      provider: "Open-Meteo",
      category: "Date, Time and Weather",
      docsUrl: "https://open-meteo.com/en/docs",
      purpose: "Primary live global weather, current conditions, hourly forecast, and 7-day forecast.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "10,000 req/day non-commercial free usage.",
      backendEndpoint: "/api/live/weather, /api/search/stream",
      fallbackNote: "Falls back automatically to wttr.in if unavailable.",
      testable: true,
      probe: makeSimpleProbe("https://api.open-meteo.com/v1/forecast?latitude=17.385&longitude=78.4867&current=temperature_2m", "Open-Meteo"),
    },
    {
      id: "wttr-in",
      name: "wttr.in Weather (Fallback)",
      provider: "wttr.in",
      category: "Date, Time and Weather",
      docsUrl: "https://github.com/chubin/wttr.in",
      purpose: "Automatic secondary live weather provider when Open-Meteo is unreachable.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Fair-use public endpoint.",
      backendEndpoint: "/api/live/weather (fallback)",
      testable: true,
      probe: makeSimpleProbe("https://wttr.in/Hyderabad?format=j1", "wttr.in"),
    },
    {
      id: "weather-api-upgrade",
      name: "OpenWeatherMap API (Optional)",
      provider: "OpenWeather",
      category: "Date, Time and Weather",
      docsUrl: "https://openweathermap.org/api",
      purpose: "Optional commercial weather alerts and SLA backup.",
      requiredEnvVar: "WEATHER_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "60 calls/min on free tier.",
      backendEndpoint: "/api/live/weather",
      fallbackNote: "Open-Meteo (primary) and wttr.in (fallback) are active and require no key.",
      setupInstructions: "Create a free account at openweathermap.org and set WEATHER_API_KEY in server secrets.",
      testable: false,
      optional: true,
    },

    // Worldwide Information
    {
      id: "google-news-rss",
      name: "Google News RSS Feed",
      provider: "Google News",
      category: "Worldwide Information",
      docsUrl: "https://news.google.com",
      purpose: "Real-time topic and global news headlines with publisher metadata.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Public RSS; cached server-side.",
      backendEndpoint: "/api/web-search, /api/world-updates",
      testable: true,
      probe: makeSimpleProbe("https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en", "Google News RSS"),
    },
    {
      id: "bbc-world-rss",
      name: "BBC World News RSS",
      provider: "BBC News",
      category: "Worldwide Information",
      docsUrl: "https://www.bbc.com/news",
      purpose: "Verified global breaking news headlines and world events feed.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Public RSS; cached server-side.",
      backendEndpoint: "/api/world-updates",
      testable: true,
      probe: makeSimpleProbe("https://feeds.bbci.co.uk/news/world/rss.xml", "BBC World RSS"),
    },
    {
      id: "hn-algolia",
      name: "Hacker News Algolia API",
      provider: "Y Combinator / Algolia",
      category: "Worldwide Information",
      docsUrl: "https://hn.algolia.com/api",
      purpose: "Real-time technology, software engineering, and AI discussions & news.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "10,000 req/hr per IP.",
      backendEndpoint: "/api/web-search",
      testable: true,
      probe: makeSimpleProbe("https://hn.algolia.com/api/v1/search?query=ai&hitsPerPage=1&tags=story", "Hacker News Algolia"),
    },
    {
      id: "countriesnow",
      name: "CountriesNow Geography API",
      provider: "CountriesNow",
      category: "Worldwide Information",
      docsUrl: "https://documenter.getpostman.com/view/1134062/T1LJjU52",
      purpose: "Global country capitals, ISO codes, and currencies (replaced deprecated REST Countries v3.1).",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Fair-use public API; cached server-side.",
      backendEndpoint: "/api/live/country",
      testable: true,
      probe: async () => {
        try {
          const res = await fetchWithTimeout("https://countriesnow.space/api/v0.1/countries/capital/q?country=India", 5500);
          if (!res.ok) return { ok: false, ...classifyHttpFailure(res.status) };
          const data = await res.json();
          if (data?.error || !data?.data?.capital) {
            return { ok: false, status: "Provider unavailable", errorCategory: "http_error", message: "Unexpected country payload." };
          }
          return { ok: true, status: "Working", errorCategory: "none", message: `Verified live response (India -> ${data.data.capital}).` };
        } catch (err: any) {
          return { ok: false, status: "Provider unavailable", errorCategory: err?.name === "AbortError" ? "timeout" : "network_error", message: err?.message || "Network error." };
        }
      },
    },
    {
      id: "usgs-earthquakes",
      name: "USGS Earthquake Hazards Feed",
      provider: "U.S. Geological Survey",
      category: "Worldwide Information",
      docsUrl: "https://earthquake.usgs.gov/fdsnws/event/1/",
      purpose: "Live global seismic activity, magnitudes, coordinates, and official science alerts.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Public government GeoJSON feed.",
      backendEndpoint: "/api/live/science/earthquakes",
      testable: true,
      probe: makeSimpleProbe("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson", "USGS Earthquakes"),
    },
    {
      id: "news-api-upgrade",
      name: "Dedicated News API (Optional)",
      provider: "NewsAPI.org / GNews",
      category: "Worldwide Information",
      docsUrl: "https://newsapi.org/docs",
      purpose: "Optional structured commercial news aggregation upgrade.",
      requiredEnvVar: "NEWS_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "100 req/day on NewsAPI developer tier.",
      backendEndpoint: "/api/world-updates",
      fallbackNote: "Google News RSS and BBC World RSS are active with no API key required.",
      setupInstructions: "Register at newsapi.org or gnews.io and set NEWS_API_KEY in server secrets.",
      testable: false,
      optional: true,
    },

    // Education
    {
      id: "open-library",
      name: "Open Library Books API",
      provider: "Internet Archive",
      category: "Education",
      docsUrl: "https://openlibrary.org/developers/api",
      purpose: "Search textbooks, academic books, authors, publication years, and learning resources.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Public API; keep bursts low.",
      backendEndpoint: "/api/live/books",
      testable: true,
      probe: makeSimpleProbe("https://openlibrary.org/search.json?q=physics&limit=1", "Open Library"),
    },

    // Language
    {
      id: "free-dictionary",
      name: "Free Dictionary API",
      provider: "dictionaryapi.dev",
      category: "Language",
      docsUrl: "https://dictionaryapi.dev",
      purpose: "English word definitions, phonetics, parts of speech, and usage examples.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Public community API.",
      backendEndpoint: "/api/live/dictionary",
      testable: true,
      probe: makeSimpleProbe("https://api.dictionaryapi.dev/api/v2/entries/en/science", "Free Dictionary API"),
    },
    {
      id: "browser-speech",
      name: "Web Speech Recognition & Synthesis",
      provider: "Browser Native API",
      category: "Language",
      docsUrl: "https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API",
      purpose: "Client-side microphone dictation and voice playback with zero server cost.",
      requiredEnvVar: null,
      authMethod: "Browser Native",
      pricing: "Free",
      rateLimits: "Unlimited local browser API.",
      backendEndpoint: "Client-side (Voice Assistant & Search mic)",
      testable: false,
    },
    {
      id: "translation-api-upgrade",
      name: "Dedicated Translation API (Optional)",
      provider: "Google Cloud Translate / DeepL",
      category: "Language",
      docsUrl: "https://www.deepl.com/docs-api",
      purpose: "Optional standalone neural machine translation upgrade.",
      requiredEnvVar: "TRANSLATION_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "500,000 chars/month on DeepL Free.",
      backendEndpoint: "/api/translate",
      fallbackNote: "Google Gemini AI translation is active and handling /api/translate.",
      setupInstructions: "Register with DeepL or Google Cloud Translate and set TRANSLATION_API_KEY in server secrets.",
      testable: false,
      optional: true,
    },
    {
      id: "speech-api-upgrade",
      name: "Cloud Speech API (Optional)",
      provider: "Deepgram / ElevenLabs",
      category: "Language",
      docsUrl: "https://developers.deepgram.com/docs",
      purpose: "Optional server-side neural speech-to-text and voice synthesis upgrade.",
      requiredEnvVar: "SPEECH_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "Provider-dependent.",
      backendEndpoint: "Voice Assistant (upgrade path)",
      fallbackNote: "Browser Web Speech API handles voice dictation and playback today.",
      setupInstructions: "Create a key with Deepgram or ElevenLabs and set SPEECH_API_KEY in server secrets.",
      testable: false,
      optional: true,
    },

    // Images and Documents
    {
      id: "image-generation",
      name: "Server Image Generation API",
      provider: "Vertex Imagen / Paid Image Model",
      category: "Images and Documents",
      docsUrl: "https://ai.google.dev/gemini-api/docs/imagen",
      purpose: "Server-side AI image generation and cinematic artwork rendering.",
      requiredEnvVar: "IMAGE_API_KEY",
      authMethod: "API Key",
      pricing: "Paid",
      rateLimits: "Requires billing-enabled image model.",
      backendEndpoint: "/api/image/generate, /api/image/cinematic",
      fallbackNote: "Image Editor works locally in the browser with no key required.",
      setupInstructions: "Configure a billing-enabled image generation provider key as IMAGE_API_KEY in server secrets.",
      testable: false,
    },

    // Sports and Finance
    {
      id: "open-er-api",
      name: "ExchangeRate-API (Open)",
      provider: "ExchangeRate-API",
      category: "Sports and Finance",
      docsUrl: "https://www.exchangerate-api.com/docs/free",
      purpose: "Primary live global currency exchange rates and conversions (USD, INR, EUR, GBP, JPY, etc.).",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Updated daily; cached safely.",
      backendEndpoint: "/api/live/finance",
      fallbackNote: "Falls back automatically to Frankfurter (ECB) if unavailable.",
      testable: true,
      probe: makeSimpleProbe("https://open.er-api.com/v6/latest/USD", "ExchangeRate-API"),
    },
    {
      id: "frankfurter-ecb",
      name: "Frankfurter ECB Rates (Fallback)",
      provider: "European Central Bank / Frankfurter",
      category: "Sports and Finance",
      docsUrl: "https://www.frankfurter.app/docs/",
      purpose: "Automatic secondary reference currency exchange rates backed by ECB data.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Unlimited fair use.",
      backendEndpoint: "/api/live/finance (fallback)",
      testable: true,
      probe: makeSimpleProbe("https://api.frankfurter.app/latest?from=USD", "Frankfurter ECB"),
    },
    {
      id: "espn-sports",
      name: "ESPN Public Scoreboard API",
      provider: "ESPN",
      category: "Sports and Finance",
      docsUrl: "https://www.espn.com",
      purpose: "Live Football (EPL) and NBA match scores, schedules, and statuses with zero API key required.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Fair-use public feed; cached 2 min.",
      backendEndpoint: "/api/live/sports?sport=soccer|nba",
      testable: true,
      probe: makeSimpleProbe("https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard", "ESPN Scoreboard"),
    },
    {
      id: "jolpica-f1",
      name: "Jolpica Formula 1 API",
      provider: "Jolpica / Ergast",
      category: "Sports and Finance",
      docsUrl: "https://api.jolpi.ca/ergast/",
      purpose: "Latest Formula 1 Grand Prix results, drivers, constructors, and standings with zero API key required.",
      requiredEnvVar: null,
      authMethod: "None (Keyless)",
      pricing: "Free",
      rateLimits: "Fair-use public API; cached server-side.",
      backendEndpoint: "/api/live/sports?sport=f1",
      testable: true,
      probe: makeSimpleProbe("https://api.jolpi.ca/ergast/f1/current/last/results.json", "Jolpica F1"),
    },
    {
      id: "sports-api",
      name: "Additional Sports API (Optional)",
      provider: "TheSportsDB / API-Sports",
      category: "Sports and Finance",
      docsUrl: "https://www.thesportsdb.com/api.php",
      purpose: "Optional upgrade for additional leagues beyond ESPN Football/NBA and Jolpica F1.",
      requiredEnvVar: "SPORTS_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "100 req/day on free tiers.",
      backendEndpoint: "/api/live/sports",
      fallbackNote: "Live Football (EPL), NBA, and Formula 1 are already active via keyless ESPN & Jolpica feeds.",
      setupInstructions: "Obtain a free API key from thesportsdb.com or api-sports.io and set SPORTS_API_KEY in server secrets.",
      testable: false,
      optional: true,
    },
    {
      id: "finance-api-upgrade",
      name: "Stocks & Market Data API (Optional)",
      provider: "Alpha Vantage / Twelve Data",
      category: "Sports and Finance",
      docsUrl: "https://www.alphavantage.co/documentation/",
      purpose: "Optional equities, indices, and intraday financial ticker data.",
      requiredEnvVar: "FINANCE_API_KEY",
      authMethod: "API Key",
      pricing: "Free Tier",
      rateLimits: "25 req/day on Alpha Vantage free tier.",
      backendEndpoint: "/api/live/finance",
      fallbackNote: "Live currency conversion is already active via ExchangeRate-API + Frankfurter ECB.",
      setupInstructions: "Register at alphavantage.co and set FINANCE_API_KEY in server secrets.",
      testable: false,
      optional: true,
    },

    // Infrastructure
    {
      id: "local-database",
      name: "Server JSON Database & Storage",
      provider: "Local Persistent Store",
      category: "Infrastructure",
      docsUrl: "https://nodejs.org/api/fs.html",
      purpose: "Stores search history, bookmarks, folders, notes, downloads, and settings.",
      requiredEnvVar: null,
      authMethod: "Local System",
      pricing: "Free",
      rateLimits: "Container disk bound.",
      backendEndpoint: "/api/history, /api/bookmarks, /api/folders, /api/settings",
      fallbackNote: "Optional external DATABASE_URL can be supplied for hosted SQL migration.",
      testable: true,
      probe: async () => {
        if (!opts.checkStorage) {
          return { ok: true, status: "Working", errorCategory: "none", message: "Local storage active." };
        }
        const check = opts.checkStorage();
        return {
          ok: check.ok,
          status: check.ok ? "Working" : "Provider unavailable",
          errorCategory: check.ok ? "none" : "http_error",
          message: check.message,
        };
      },
    },
  ];
}

export function getAPIRegistrySnapshot(defs: InternalDefinition[]): APIRegistryEntry[] {
  return defs.map((def) => {
    const hasKey = def.requiredEnvVar ? Boolean(process.env[def.requiredEnvVar]) : true;
    const cached = runtimeState.get(def.id);

    let status: APIStatus;
    let available = false;
    let errorCategory: APIErrorCategory = "none";
    let lastMessage = "";

    if (cached) {
      status = cached.status;
      available = cached.available;
      errorCategory = cached.errorCategory;
      lastMessage = cached.lastMessage;
    } else if (def.requiredEnvVar && !hasKey) {
      status = def.id === "image-generation" ? "Not configured" : "Missing API key";
      available = false;
      errorCategory = "missing_key";
      lastMessage = def.fallbackNote
        ? `${def.requiredEnvVar} not set. ${def.fallbackNote}`
        : `Set ${def.requiredEnvVar} in server environment variables to enable.`;
    } else if (def.authMethod === "Browser Native") {
      status = "Working";
      available = true;
      lastMessage = "Runs directly in supported browsers with no API key.";
    } else if (def.requiredEnvVar && hasKey) {
      status = "Connected";
      available = true;
      lastMessage = `${def.requiredEnvVar} is configured. Run Test Connection to verify live response.`;
    } else {
      status = "Connected";
      available = true;
      lastMessage = "Keyless provider ready. Run Test Connection to verify live response.";
    }

    return {
      id: def.id,
      name: def.name,
      provider: def.provider,
      category: def.category,
      docsUrl: def.docsUrl,
      purpose: def.purpose,
      requiredEnvVar: def.requiredEnvVar,
      authMethod: def.authMethod,
      pricing: def.pricing,
      rateLimits: def.rateLimits,
      backendEndpoint: def.backendEndpoint,
      fallbackNote: def.fallbackNote,
      setupInstructions: def.setupInstructions,
      testable: def.testable,
      optional: def.optional,
      status,
      hasKey,
      available,
      errorCategory,
      lastCheckedAt: cached?.lastCheckedAt || null,
      latencyMs: cached?.latencyMs ?? null,
      lastMessage,
    };
  });
}

export async function runAPIHealthTest(
  defs: InternalDefinition[],
  targetId?: string
): Promise<APIRegistryEntry[]> {
  const targets = targetId ? defs.filter((d) => d.id === targetId) : defs.filter((d) => d.testable && d.probe);

  await Promise.all(
    targets.map(async (def) => {
      if (!def.probe) return;
      const start = Date.now();
      try {
        const result = await def.probe();
        runtimeState.set(def.id, {
          status: result.status,
          available: result.ok,
          errorCategory: result.errorCategory,
          lastCheckedAt: new Date().toISOString(),
          latencyMs: Date.now() - start,
          lastMessage: result.rateLimitNote ? `${result.message} ${result.rateLimitNote}` : result.message,
        });
      } catch (err: any) {
        runtimeState.set(def.id, {
          status: "Provider unavailable",
          available: false,
          errorCategory: "network_error",
          lastCheckedAt: new Date().toISOString(),
          latencyMs: Date.now() - start,
          lastMessage: err?.message || "Unexpected probe failure.",
        });
      }
    })
  );

  return getAPIRegistrySnapshot(defs);
}

export function validateStartupEnv(): void {
  const required = ["GEMINI_API_KEY"];
  const optional = [
    "SEARCH_API_KEY",
    "TRANSLATION_API_KEY",
    "NEWS_API_KEY",
    "WEATHER_API_KEY",
    "FINANCE_API_KEY",
    "SPORTS_API_KEY",
    "SPEECH_API_KEY",
    "IMAGE_API_KEY",
    "GOOGLE_CLIENT_ID",
    "STORAGE_URL",
    "DATABASE_URL",
  ];
  const reqOk = required.filter((k) => Boolean(process.env[k]));
  const reqMissing = required.filter((k) => !process.env[k]);
  const optSet = optional.filter((k) => Boolean(process.env[k]));
  console.log(`[OMNI Env Check] Required configured: ${reqOk.join(", ") || "none"}${reqMissing.length ? ` | MISSING: ${reqMissing.join(", ")}` : ""}`);
  if (optSet.length) {
    console.log(`[OMNI Env Check] Optional overrides active: ${optSet.join(", ")}`);
  }
  console.log(`[OMNI Env Check] Keyless/built-in providers handle search, weather, news, geography, science, education, dictionary, currency, sports, speech, and storage.`);
}
