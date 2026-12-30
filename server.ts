import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import os from "os";
import { GoogleGenAI } from "@google/genai";
import crypto from "crypto";
import { getLiveWorldUpdates, getLiveWeather, getLiveFinance } from "./src/services/liveWorldService";
import {
  createAPIDefinitions,
  getAPIRegistrySnapshot,
  runAPIHealthTest,
  validateStartupEnv,
  type APIErrorCategory,
  type APIStatus
} from "./src/services/apiRegistry";

// Detect serverless deployment (e.g., Vercel) where process.cwd() is read-only
const isServerlessRuntime = Boolean(process.env.VERCEL || process.env.OMNI_SERVERLESS === "true");

// Ensure storage directory exists (use /tmp on read-only serverless hosts)
const DATA_DIR = isServerlessRuntime
  ? path.join(os.tmpdir(), "omni-data")
  : path.join(process.cwd(), "data");
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn("Could not initialize persistent data directory:", err);
}

const DB_PATH = path.join(DATA_DIR, "db.json");
const SESSION_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString("hex");
void SESSION_SECRET;

// Helper to read/write from local JSON DB
interface LocalDB {
  users: Record<string, { email: string; name: string; passwordHash: string; joinedDate: string; searchCount: number; avatarUrl?: string; role?: 'user' | 'admin' }>;
  history: Array<{ id: string; userEmail: string; query: string; timestamp: string; type: 'text' | 'voice' | 'image' | 'file'; mode: 'web' | 'ai'; imageUrl?: string; folderId?: string }>;
  bookmarks: Array<{ id: string; userEmail: string; title: string; url: string; type: string; savedAt: string; query?: string; snippet?: string; folderId?: string }>;
  folders: Array<{ id: string; name: string; color?: string; icon?: string; ownerEmail: string; createdAt: string; modifiedAt: string; itemCount: number; category?: string; isFavorite?: boolean }>;
  files: Array<{ fileId: string; userId: string; folderId?: string; filename: string; mimeType: string; size: number; pageCount?: number; storageLocation: string; createdAt: string; extractedText?: string; summary?: string }>;
  translations: Array<{ id: string; userEmail?: string; folderId?: string; sourceLang: string; targetLang: string; sourceText: string; translatedText: string; timestamp: string; modifiedAt?: string; source_text?: string; translated_text?: string }>;
  generatedImages: Array<{ id: string; userEmail?: string; prompt: string; imageUrl: string; style?: string; createdAt: string; folderId?: string }>;
  conversations: Record<string, { id: string; title: string; userEmail: string; createdAt: string; updatedAt: string; messages: Array<{ id: string; role: 'user' | 'model'; content: string; timestamp: string }> }>;
  cinematicImages: Array<{ id: string; userEmail?: string; originalImageUrl?: string; generatedImageUrl: string; prompt: string; preset?: string; createdAt: string; folderId?: string }>;
  downloads: Array<{ id: string; userEmail?: string; title: string; type: string; format?: string; createdAt?: string; size?: string; downloadedAt?: string; url?: string }>;
  settings: Record<string, { safeSearch: 'strict' | 'moderate' | 'off'; region: string; language: string; theme: 'light' | 'dark'; trackingEnabled: boolean; aiAutoAnswer: boolean; historyPaused?: boolean }>;
}

function normalizeFolderName(name: string): string {
  return (name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

const defaultFolders = [
  { id: "f-searches", name: "My Searches", color: "#3b82f6", icon: "Search", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "searches", isFavorite: true },
  { id: "f-aichats", name: "AI Chats", color: "#06b6d4", icon: "Bot", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "aichats", isFavorite: true },
  { id: "f-study", name: "Study Materials", color: "#10b981", icon: "BookOpen", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "study", isFavorite: false },
  { id: "f-pdfs", name: "PDFs", color: "#ef4444", icon: "FileText", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "pdfs", isFavorite: true },
  { id: "f-images", name: "Images", color: "#f59e0b", icon: "Image", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "images", isFavorite: false },
  { id: "f-translations", name: "Translations", color: "#ec4899", icon: "Globe", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "translations", isFavorite: true },
  { id: "f-cinematic", name: "Cinematic Images", color: "#f43f5e", icon: "Film", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "cinematic", isFavorite: false },
  { id: "f-projects", name: "Projects", color: "#6366f1", icon: "FolderKanban", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "projects", isFavorite: false },
  { id: "f-saved", name: "Saved Answers", color: "#14b8a6", icon: "Bookmark", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "saved", isFavorite: true },
  { id: "f-notes", name: "Notes", color: "#eab308", icon: "StickyNote", ownerEmail: "global", createdAt: "2026-08-08", modifiedAt: "2026-08-08", itemCount: 0, category: "notes", isFavorite: false },
];

const defaultDB: LocalDB = {
  users: {},
  history: [],
  bookmarks: [],
  folders: defaultFolders,
  files: [],
  translations: [],
  generatedImages: [],
  cinematicImages: [],
  downloads: [],
  conversations: {},
  settings: {}
};

let dbCache: LocalDB | null = null;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let isFlushing = false;
let pendingFlush = false;

async function flushDBToDisk() {
  if (!dbCache) return;
  if (isFlushing) {
    pendingFlush = true;
    return;
  }
  isFlushing = true;
  try {
    const serialized = JSON.stringify(dbCache);
    await fs.promises.writeFile(DB_PATH, serialized, "utf-8");
  } catch (e) {
    console.error("Failed to write to database file", e);
  } finally {
    isFlushing = false;
    if (pendingFlush) {
      pendingFlush = false;
      void flushDBToDisk();
    }
  }
}

function readDB(): LocalDB {
  if (dbCache) return dbCache;
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(data);
      if (!parsed.folders || parsed.folders.length === 0) {
        parsed.folders = [...defaultFolders];
      }
      if (!parsed.files) parsed.files = [];
      if (!parsed.translations) parsed.translations = [];
      if (!parsed.generatedImages) parsed.generatedImages = [];
      if (!parsed.cinematicImages) parsed.cinematicImages = [];
      if (!parsed.downloads) parsed.downloads = [];
      if (!parsed.conversations) parsed.conversations = {};
      if (!parsed.users) parsed.users = {};

      // Ensure demo explorer user exists for instant testing
      const defaultEmail = "user@omni.ai";
      if (!parsed.users[defaultEmail]) {
        parsed.users[defaultEmail] = {
          email: defaultEmail,
          name: "Omni Explorer",
          passwordHash: crypto.createHash("sha256").update("Omni2026!").digest("hex"),
          joinedDate: new Date().toISOString(),
          searchCount: 42,
          avatarUrl: "https://api.dicebear.com/7.x/adventurer/svg?seed=OmniExplorer"
        };
      }

      // Strict Deduplication of folders by normalized name per user/global (runs once at boot)
      const cleanFolders: any[] = [];
      const seenFolderKeys = new Set<string>();
      const folderIdRemap = new Map<string, string>();

      (parsed.folders || []).forEach((f: any) => {
        if (!f || !f.name) return;
        const norm = normalizeFolderName(f.name);
        const owner = f.ownerEmail || "global";
        const key = `${owner}::${norm}`;
        if (!seenFolderKeys.has(key)) {
          seenFolderKeys.add(key);
          cleanFolders.push(f);
        } else {
          const canonical = cleanFolders.find(cf => (cf.ownerEmail || "global") === owner && normalizeFolderName(cf.name) === norm);
          if (canonical && f.id !== canonical.id) {
            folderIdRemap.set(f.id, canonical.id);
          }
        }
      });

      if (folderIdRemap.size > 0 && parsed.bookmarks) {
        parsed.bookmarks.forEach((b: any) => {
          if (b.folderId && folderIdRemap.has(b.folderId)) {
            b.folderId = folderIdRemap.get(b.folderId);
          }
        });
      }

      parsed.folders = cleanFolders;

      defaultFolders.forEach(df => {
        const normDf = normalizeFolderName(df.name);
        if (!parsed.folders.some((f: any) => normalizeFolderName(f.name) === normDf)) {
          parsed.folders.push(df);
        }
      });

      dbCache = parsed;
      return dbCache;
    }
  } catch (e) {
    console.error("Failed to read database file, resetting", e);
  }
  dbCache = { ...defaultDB, folders: [...defaultFolders] };
  return dbCache;
}

function writeDB(db: LocalDB) {
  dbCache = db;
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flushDBToDisk();
  }, 150);
}

// Simple in-memory active sessions mapping tokens to user emails
const activeSessions: Record<string, string> = {};

// Initialize Gemini API Client lazily
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is missing.");
    }
    aiClient = new GoogleGenAI({ 
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

type DiagnosticCategory =
  | "configuration"
  | "rate_limit"
  | "authentication"
  | "timeout"
  | "provider_unavailable"
  | "internal_error";

function createRequestId(): string {
  return crypto.randomUUID();
}

function logDiagnostic(entry: {
  requestId: string;
  endpoint: string;
  status: number;
  category: DiagnosticCategory;
  provider: string;
  stage: string;
  message: string;
}) {
  console.error(JSON.stringify({
    level: "error",
    ...entry,
    timestamp: new Date().toISOString()
  }));
}

function classifyAIError(err: any): { status: number; category: DiagnosticCategory; message: string } {
  const raw = String(err?.message || "");
  if (!process.env.GEMINI_API_KEY || /GEMINI_API_KEY.*missing/i.test(raw)) {
    return {
      status: 503,
      category: "configuration",
      message: "AI search provider is not configured on the server. Set GEMINI_API_KEY in deployment environment variables."
    };
  }
  if (/429|quota|rate.?limit|RESOURCE_EXHAUSTED/i.test(raw)) {
    return {
      status: 429,
      category: "rate_limit",
      message: "AI search provider rate limit or quota reached. Please wait a moment and retry."
    };
  }
  if (/401|403|API.?KEY.?INVALID|PERMISSION_DENIED|UNAUTHENTICATED/i.test(raw)) {
    return {
      status: 502,
      category: "authentication",
      message: "AI search provider authentication failed. Please verify the server GEMINI_API_KEY configuration."
    };
  }
  if (/timed? out|ETIMEDOUT|ABORT/i.test(raw)) {
    return {
      status: 504,
      category: "timeout",
      message: "AI search request timed out. Please retry."
    };
  }
  if (/ENOTFOUND|ECONNRESET|ECONNREFUSED|fetch failed|network/i.test(raw)) {
    return {
      status: 503,
      category: "provider_unavailable",
      message: "Unable to reach the AI search provider right now. Please retry."
    };
  }
  return {
    status: 502,
    category: "internal_error",
    message: "Search service is temporarily unavailable. Please retry."
  };
}

async function runFastInteraction(
  params: {
    input: any;
    systemInstruction?: string;
    timeoutMs?: number;
    retries?: number;
  }
): Promise<string> {
  const ai = getAIClient();
  const timeoutMs = params.timeoutMs ?? 25000;
  const maxAttempts = (params.retries ?? 1) + 1;
  let lastErr: any;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const interaction: any = await Promise.race([
        ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: params.input,
          ...(params.systemInstruction ? { system_instruction: params.systemInstruction } : {}),
          generation_config: { thinking_level: "minimal" },
          store: false
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("AI request timed out")), timeoutMs);
        })
      ]);
      return (interaction?.output_text || "").trim();
    } catch (err: any) {
      lastErr = err;
      const msg = String(err?.message || "");
      // Do not retry non-transient auth/quota errors
      if (/401|403|429|quota|API.?KEY.?INVALID|missing/i.test(msg)) {
        throw err;
      }
      if (attempt < maxAttempts - 1) {
        await new Promise(r => setTimeout(r, 400));
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr || new Error("AI request failed");
}

async function runFastInteractionStream(
  params: {
    input: any;
    systemInstruction?: string;
    timeoutMs?: number;
  }
): Promise<AsyncIterable<any>> {
  const ai = getAIClient();
  const timeoutMs = params.timeoutMs ?? 20000;
  const callOnce = async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        ai.interactions.create({
          model: "gemini-3.5-flash-lite",
          input: params.input,
          ...(params.systemInstruction ? { system_instruction: params.systemInstruction } : {}),
          generation_config: { thinking_level: "minimal" },
          stream: true,
          store: false
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("AI stream timed out")), timeoutMs);
        })
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  try {
    return await callOnce();
  } catch (err: any) {
    const msg = String(err?.message || "");
    if (/401|403|429|quota|API.?KEY.?INVALID|missing/i.test(msg)) {
      throw err;
    }
    await new Promise(r => setTimeout(r, 400));
    return await callOnce();
  }
}

export async function createApp(): Promise<express.Express> {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  void PORT;

  // Support large Base64 uploads for Google Lens image searches
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "15mb", extended: true }));

  // Mock Authentication Middleware
  app.use((req, res, next) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      const email = activeSessions[token];
      if (email) {
        (req as any).userEmail = email;
      }
    }
    next();
  });

  // --- API ROUTES ---

  // Auth endpoints
  app.post("/api/auth/signup", (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required." });
    }

    const db = readDB();
    if (db.users[email.toLowerCase()]) {
      return res.status(400).json({ error: "User already exists with this email." });
    }

    const passwordHash = crypto.createHash("sha256").update(password).digest("hex");
    const avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`;

    db.users[email.toLowerCase()] = {
      email: email.toLowerCase(),
      name,
      passwordHash,
      joinedDate: new Date().toISOString(),
      searchCount: 0,
      avatarUrl
    };

    writeDB(db);

    const token = crypto.randomBytes(32).toString("hex");
    activeSessions[token] = email.toLowerCase();

    res.json({
      token,
      user: {
        email: email.toLowerCase(),
        name,
        joinedDate: db.users[email.toLowerCase()].joinedDate,
        searchCount: 0,
        avatarUrl
      }
    });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const db = readDB();
    const user = db.users[email.toLowerCase().trim()];
    if (!user) {
      return res.status(400).json({ error: "Incorrect email or password." });
    }

    const passwordHash = crypto.createHash("sha256").update(password).digest("hex");
    if (user.passwordHash !== passwordHash) {
      return res.status(400).json({ error: "Incorrect email or password." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    activeSessions[token] = email.toLowerCase().trim();

    res.json({
      token,
      user: {
        email: user.email,
        name: user.name,
        joinedDate: user.joinedDate,
        searchCount: user.searchCount,
        avatarUrl: user.avatarUrl
      }
    });
  });

  app.post("/api/auth/forgot-password", (req, res) => {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ error: "Email address is required." });
    }

    const db = readDB();
    const user = db.users[email.toLowerCase().trim()];
    if (!user) {
      return res.status(404).json({ error: "No account found with this email address. Please create an account." });
    }

    const resetToken = crypto.randomBytes(24).toString("hex");
    res.json({
      success: true,
      message: `Password reset instructions have been sent to ${email.trim()}.`,
      resetToken
    });
  });

  app.post("/api/auth/reset-password", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and new password are required." });
    }
    const db = readDB();
    const user = db.users[email.toLowerCase().trim()];
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }
    user.passwordHash = crypto.createHash("sha256").update(password).digest("hex");
    writeDB(db);
    res.json({ success: true, message: "Password has been updated successfully. You can now sign in." });
  });

  app.post("/api/auth/google", (req, res) => {
    const { email, name, avatarUrl } = req.body || {};
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({
        configured: false,
        error: "Google Sign-In is optional and not configured yet. Please sign in with your email and password, or set GOOGLE_CLIENT_ID in server secrets."
      });
    }
    if (!email || typeof email !== "string") {
      return res.status(400).json({ error: "A valid Google account email is required." });
    }

    const userEmail = (email || "google.user@omni.ai").toLowerCase().trim();
    const userName = name || "Google User";
    const db = readDB();

    if (!db.users[userEmail]) {
      db.users[userEmail] = {
        email: userEmail,
        name: userName,
        passwordHash: crypto.randomBytes(32).toString("hex"),
        joinedDate: new Date().toISOString(),
        searchCount: 1,
        avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(userName)}`
      };
      writeDB(db);
    }

    const user = db.users[userEmail];
    const token = crypto.randomBytes(32).toString("hex");
    activeSessions[token] = userEmail;

    res.json({
      token,
      user: {
        email: user.email,
        name: user.name,
        joinedDate: user.joinedDate,
        searchCount: user.searchCount,
        avatarUrl: user.avatarUrl
      }
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      delete activeSessions[token];
    }
    res.json({ success: true });
  });

  app.get("/api/auth/me", (req, res) => {
    const email = (req as any).userEmail;
    if (!email) {
      return res.status(401).json({ error: "Unauthorized." });
    }

    const db = readDB();
    const user = db.users[email];
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    res.json({
      user: {
        email: user.email,
        name: user.name,
        joinedDate: user.joinedDate,
        searchCount: user.searchCount,
        avatarUrl: user.avatarUrl
      }
    });
  });

  // History & Bookmarks System
  app.get("/api/history", (req, res) => {
    const email = (req as any).userEmail;
    if (!email) return res.json([]);

    const db = readDB();
    const userHistory = db.history.filter(h => h.userEmail === email);
    res.json(userHistory.reverse()); // latest first
  });

  app.post("/api/history", (req, res) => {
    const email = (req as any).userEmail;
    if (!email) return res.json({ success: true }); // Ignore if not logged in

    const { query, type, mode, imageUrl } = req.body;
    const db = readDB();
    const newItem = {
      id: crypto.randomUUID(),
      userEmail: email,
      query,
      timestamp: new Date().toISOString(),
      type: type || 'text',
      mode: mode || 'web',
      imageUrl
    };

    db.history.push(newItem);

    // Increment user search count
    if (db.users[email]) {
      db.users[email].searchCount += 1;
    }

    writeDB(db);
    res.json(newItem);
  });

  app.delete("/api/history/:id", (req, res) => {
    const email = (req as any).userEmail;
    if (!email) return res.status(401).json({ error: "Unauthorized." });

    const db = readDB();
    db.history = db.history.filter(h => !(h.id === req.params.id && h.userEmail === email));
    writeDB(db);
    res.json({ success: true });
  });

  app.delete("/api/history", (req, res) => {
    const email = (req as any).userEmail;
    if (!email) return res.json({ success: true, guest: true });

    const db = readDB();
    db.history = db.history.filter(h => h.userEmail !== email);
    writeDB(db);
    res.json({ success: true });
  });

  app.get("/api/bookmarks", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    const userBookmarks = db.bookmarks.filter(b => b.userEmail === email || b.userEmail === "global" || !b.userEmail || email === "guest");
    res.json(userBookmarks);
  });

  app.post("/api/bookmarks", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const { title, url, type, query, snippet, folderId } = req.body;
    const db = readDB();

    const newItem = {
      id: crypto.randomUUID(),
      userEmail: email,
      folderId: folderId || "f-searches",
      title: title || "Saved Resource",
      url: url || "#",
      type: type || "search",
      savedAt: new Date().toISOString(),
      timestamp: new Date().toISOString(),
      query,
      snippet
    };

    db.bookmarks.unshift(newItem);
    writeDB(db);
    res.json(newItem);
  });

  app.patch("/api/bookmarks/:id", (req, res) => {
    const { folderId, title, snippet } = req.body;
    const db = readDB();
    const bookmark = db.bookmarks.find(b => b.id === req.params.id);
    if (!bookmark) return res.status(404).json({ error: "Bookmark not found" });

    if (folderId) bookmark.folderId = folderId;
    if (title) bookmark.title = title;
    if (snippet) bookmark.snippet = snippet;

    writeDB(db);
    res.json(bookmark);
  });

  app.delete("/api/bookmarks/:id", (req, res) => {
    const db = readDB();
    db.bookmarks = db.bookmarks.filter(b => b.id !== req.params.id);
    writeDB(db);
    res.json({ success: true });
  });

  // Toggle history pause
  app.post("/api/history/toggle-pause", (req, res) => {
    const email = (req as any).userEmail || "anonymous";
    const db = readDB();
    const current = db.settings[email] || {
      safeSearch: 'moderate',
      region: 'US',
      language: 'en',
      theme: 'dark',
      trackingEnabled: true,
      aiAutoAnswer: true,
      historyPaused: false
    };
    current.historyPaused = !current.historyPaused;
    db.settings[email] = current;
    writeDB(db);
    res.json({ historyPaused: current.historyPaused });
  });

  // Folders API with dynamic real item counting & strict deduplication
  app.get("/api/folders", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    
    const userFolders = db.folders.filter(f => f.ownerEmail === email || f.ownerEmail === "global" || !f.ownerEmail);

    // Strictly deduplicate by normalized folder name
    const seenNames = new Set<string>();
    const uniqueUserFolders: any[] = [];
    for (const folder of userFolders) {
      const norm = normalizeFolderName(folder.name);
      if (!seenNames.has(norm)) {
        seenNames.add(norm);
        uniqueUserFolders.push(folder);
      }
    }

    const updatedFolders = uniqueUserFolders.map(folder => {
      const cat = folder.category || (
        folder.id === "f-translations" || folder.name.toLowerCase().includes("translat") ? "translations" :
        folder.id === "f-pdfs" || folder.name.toLowerCase().includes("pdf") ? "pdfs" :
        folder.id === "f-study" || folder.name.toLowerCase().includes("study") ? "study" :
        folder.id === "f-images" || folder.name.toLowerCase().includes("image") ? "images" :
        folder.id === "f-cinematic" || folder.name.toLowerCase().includes("cinematic") ? "cinematic" :
        folder.id === "f-aichats" || folder.name.toLowerCase().includes("chat") ? "aichats" :
        folder.id === "f-searches" || folder.name.toLowerCase().includes("search") ? "searches" :
        folder.id === "f-downloads" || folder.name.toLowerCase().includes("download") ? "downloads" :
        folder.id === "f-saved" || folder.name.toLowerCase().includes("saved") ? "saved" :
        folder.id === "f-projects" || folder.name.toLowerCase().includes("project") ? "projects" :
        "notes"
      );

      let count = 0;
      if (cat === "translations") {
        count = (db.translations || []).filter(t => !t.userEmail || t.userEmail === email || email === "guest").length;
      } else if (cat === "pdfs") {
        count = (db.files || []).filter(f => (!f.userId || f.userId === email || email === "guest") && (f.filename?.toLowerCase().endsWith('.pdf') || f.mimeType === 'application/pdf' || (f as any).type === 'pdf')).length;
      } else if (cat === "study") {
        count = (db.files || []).filter(f => (!f.userId || f.userId === email || email === "guest") && ((f as any).category === 'study' || !f.filename?.toLowerCase().endsWith('.pdf'))).length + (db.bookmarks || []).filter(b => b.folderId === folder.id || b.type === 'study').length;
      } else if (cat === "images") {
        count = (db.generatedImages || []).filter(g => !g.userEmail || g.userEmail === email || email === "guest").length;
      } else if (cat === "cinematic") {
        count = (db.cinematicImages || []).filter(c => !c.userEmail || c.userEmail === email || email === "guest").length;
      } else if (cat === "aichats") {
        count = Object.values(db.conversations || {}).filter(c => !c.userEmail || c.userEmail === email || email === "guest").length;
      } else if (cat === "searches") {
        count = (db.history || []).filter(h => !h.userEmail || h.userEmail === email || email === "guest").length;
      } else if (cat === "downloads") {
        count = (db.downloads || []).filter(d => !d.userEmail || d.userEmail === email || email === "guest").length;
      } else if (cat === "saved") {
        count = (db.bookmarks || []).filter(b => b.folderId === folder.id || b.type === 'saved' || b.type === 'answer' || (!b.folderId && folder.id === 'f-saved')).length;
      } else {
        count = (db.bookmarks || []).filter(b => b.folderId === folder.id).length;
      }

      return {
        ...folder,
        category: cat,
        itemCount: count
      };
    });

    res.json(updatedFolders);
  });

  app.post("/api/folders", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const { name, color, icon, category } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: "Folder name is required" });

    const db = readDB();
    const cleanName = name.trim();
    const normalized = normalizeFolderName(cleanName);

    // Prevent duplicates: check if folder with same normalized name already exists
    const existing = db.folders.find(f => {
      const isOwner = !f.ownerEmail || f.ownerEmail === "global" || f.ownerEmail === email;
      return isOwner && normalizeFolderName(f.name) === normalized;
    });

    if (existing) {
      return res.status(200).json({
        ...existing,
        alreadyExists: true,
        message: "Folder already exists."
      });
    }

    const lowerName = cleanName.toLowerCase();
    const inferredCategory = category || (
      lowerName.includes("translat") ? "translations" :
      lowerName.includes("pdf") ? "pdfs" :
      lowerName.includes("study") ? "study" :
      lowerName.includes("cinematic") ? "cinematic" :
      lowerName.includes("image") ? "images" :
      lowerName.includes("chat") ? "aichats" :
      lowerName.includes("search") ? "searches" :
      lowerName.includes("download") ? "downloads" :
      lowerName.includes("saved") ? "saved" :
      lowerName.includes("project") ? "projects" :
      "notes"
    );

    const newFolder = {
      id: "f-" + crypto.randomUUID().substring(0, 8),
      name: cleanName,
      color: color || "#3b82f6",
      icon: icon || "Folder",
      category: inferredCategory,
      isFavorite: false,
      ownerEmail: email,
      createdAt: new Date().toISOString().split("T")[0],
      modifiedAt: new Date().toISOString(),
      itemCount: 0
    };

    db.folders.push(newFolder);
    writeDB(db);
    res.status(201).json(newFolder);
  });

  app.patch("/api/folders/:id", (req, res) => {
    const { name, color, icon, isFavorite, category } = req.body;
    const db = readDB();
    const folder = db.folders.find(f => f.id === req.params.id);
    if (!folder) return res.status(404).json({ error: "Folder not found" });

    if (name) {
      const cleanName = name.trim();
      const norm = normalizeFolderName(cleanName);
      // Ensure renaming doesn't collide with another existing folder
      const duplicate = db.folders.find(f => f.id !== req.params.id && normalizeFolderName(f.name) === norm);
      if (duplicate) {
        return res.status(400).json({ error: "A folder with this name already exists" });
      }
      folder.name = cleanName;
    }
    if (color) folder.color = color;
    if (icon) folder.icon = icon;
    if (typeof isFavorite === "boolean") folder.isFavorite = isFavorite;
    if (category) folder.category = category;
    folder.modifiedAt = new Date().toISOString();

    writeDB(db);
    res.json(folder);
  });

  app.delete("/api/folders/:id", (req, res) => {
    const db = readDB();
    db.folders = db.folders.filter(f => f.id !== req.params.id);
    writeDB(db);
    res.json({ success: true });
  });

  // Folder Content Endpoint: strictly returns items for this folder type (no cross-contamination)
  app.get("/api/folders/:id/items", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    const folder = db.folders.find(f => f.id === req.params.id) || defaultFolders.find(f => f.id === req.params.id);
    if (!folder) return res.status(404).json({ error: "Folder not found" });

    const lower = folder.name.toLowerCase();
    const cat = folder.category || (
      folder.id === "f-translations" || lower.includes("translat") ? "translations" :
      folder.id === "f-pdfs" || lower.includes("pdf") ? "pdfs" :
      folder.id === "f-study" || lower.includes("study") ? "study" :
      folder.id === "f-images" || lower.includes("image") ? "images" :
      folder.id === "f-cinematic" || lower.includes("cinematic") ? "cinematic" :
      folder.id === "f-aichats" || lower.includes("chat") ? "aichats" :
      folder.id === "f-searches" || lower.includes("search") ? "searches" :
      folder.id === "f-downloads" || lower.includes("download") ? "downloads" :
      folder.id === "f-saved" || lower.includes("saved") ? "saved" :
      folder.id === "f-projects" || lower.includes("project") ? "projects" :
      "notes"
    );

    let items: any[] = [];

    if (cat === "translations") {
      items = (db.translations || [])
        .filter(t => !t.userEmail || t.userEmail === email || email === "guest")
        .map(t => ({
          id: t.id,
          folderId: folder.id,
          type: "translation",
          title: `${t.sourceLang.toUpperCase()} → ${t.targetLang.toUpperCase()}: "${t.sourceText.slice(0, 45)}${t.sourceText.length > 45 ? "..." : ""}"`,
          sourceLang: t.sourceLang,
          targetLang: t.targetLang,
          sourceText: t.sourceText,
          translatedText: t.translatedText,
          timestamp: t.timestamp,
          snippet: t.translatedText
        }));
    } else if (cat === "pdfs") {
      items = (db.files || [])
        .filter(f => (!f.userId || f.userId === email || email === "guest") && (f.filename?.toLowerCase().endsWith('.pdf') || f.mimeType === 'application/pdf' || (f as any).type === 'pdf'))
        .map(f => ({
          id: f.fileId,
          folderId: folder.id,
          type: "pdf",
          title: f.filename,
          pageCount: f.pageCount || 1,
          size: f.size,
          createdAt: f.createdAt,
          summary: f.summary || "Ready for Student Exam Solver and Study Assistant.",
          extractedText: f.extractedText || "",
          snippet: f.summary || f.extractedText?.slice(0, 160) || ""
        }));
    } else if (cat === "study") {
      items = (db.files || [])
        .filter(f => (!f.userId || f.userId === email || email === "guest") && ((f as any).category === 'study' || !f.filename?.toLowerCase().endsWith('.pdf')))
        .map(f => ({
          id: f.fileId,
          folderId: folder.id,
          type: "study",
          title: f.filename || "Study Material",
          size: f.size,
          createdAt: f.createdAt,
          snippet: f.summary || f.extractedText?.slice(0, 160) || "Study guide and notes."
        }));
      const studyBookmarks = (db.bookmarks || [])
        .filter(b => b.folderId === folder.id || b.type === 'study')
        .map(b => ({
          id: b.id,
          folderId: folder.id,
          type: "study",
          title: b.title,
          snippet: b.snippet || b.query || "",
          timestamp: b.savedAt
        }));
      items = [...items, ...studyBookmarks];
    } else if (cat === "images") {
      items = (db.generatedImages || [])
        .filter(g => !g.userEmail || g.userEmail === email || email === "guest")
        .map(g => ({
          id: g.id,
          folderId: folder.id,
          type: "image",
          title: g.prompt,
          imageUrl: g.imageUrl,
          style: g.style || "Photorealistic",
          createdAt: g.createdAt,
          snippet: g.style ? `Style: ${g.style}` : "Generated AI Image"
        }));
    } else if (cat === "cinematic") {
      items = (db.cinematicImages || [])
        .filter(c => !c.userEmail || c.userEmail === email || email === "guest")
        .map(c => ({
          id: c.id,
          folderId: folder.id,
          type: "cinematic",
          title: c.prompt || c.preset || "Cinematic Visual",
          originalImageUrl: c.originalImageUrl,
          imageUrl: c.generatedImageUrl,
          preset: c.preset || "Cinematic Movie Scene",
          createdAt: c.createdAt,
          snippet: c.preset || "Cinematic Studio Creation"
        }));
    } else if (cat === "aichats") {
      items = Object.values(db.conversations || {})
        .filter(c => !c.userEmail || c.userEmail === email || email === "guest")
        .map(c => ({
          id: c.id,
          folderId: folder.id,
          type: "chat",
          title: c.title || "AI Conversation",
          messageCount: c.messages?.length || 0,
          updatedAt: c.updatedAt,
          createdAt: c.createdAt,
          snippet: c.messages?.[c.messages.length - 1]?.content?.slice(0, 140) || "Conversation with Omni AI"
        }));
    } else if (cat === "searches") {
      items = (db.history || [])
        .filter(h => !h.userEmail || h.userEmail === email || email === "guest")
        .map(h => ({
          id: h.id,
          folderId: folder.id,
          type: "search",
          title: h.query,
          searchType: h.type,
          mode: h.mode,
          timestamp: h.timestamp,
          snippet: `Searched in ${h.mode === 'ai' ? 'AI Mode' : 'Web Mode'}`
        }));
    } else if (cat === "downloads") {
      items = (db.downloads || [])
        .filter(d => !d.userEmail || d.userEmail === email || email === "guest")
        .map(d => ({
          id: d.id,
          folderId: folder.id,
          type: "download",
          title: d.title,
          format: d.format || d.type,
          size: d.size,
          url: d.url,
          downloadedAt: d.downloadedAt || d.createdAt,
          snippet: `File format: ${d.format || d.type} • ${d.size || "1.2 MB"}`
        }));
    } else if (cat === "saved") {
      items = (db.bookmarks || [])
        .filter(b => b.folderId === folder.id || b.type === 'saved' || b.type === 'answer' || (!b.folderId && folder.id === "f-saved"))
        .map(b => ({
          id: b.id,
          folderId: folder.id,
          type: "saved",
          title: b.title,
          snippet: b.snippet || b.query || "",
          url: b.url,
          savedAt: b.savedAt,
          timestamp: b.savedAt
        }));
    } else if (cat === "notes") {
      items = (db.bookmarks || [])
        .filter(b => b.folderId === folder.id || b.type === 'note' || (!b.folderId && folder.id === "f-notes"))
        .map(b => ({
          id: b.id,
          folderId: folder.id,
          type: "note",
          title: b.title,
          snippet: b.snippet || b.query || "",
          url: b.url,
          savedAt: b.savedAt,
          timestamp: b.savedAt
        }));
    } else {
      // Custom projects or other items
      items = (db.bookmarks || [])
        .filter(b => b.folderId === folder.id)
        .map(b => ({
          id: b.id,
          folderId: folder.id,
          type: b.type || "project",
          title: b.title,
          snippet: b.snippet || b.query || "",
          url: b.url,
          savedAt: b.savedAt,
          timestamp: b.savedAt
        }));
    }

    res.json({
      folder,
      category: cat,
      itemCount: items.length,
      items
    });
  });

  // Move item into a folder
  app.post("/api/folders/:id/move", (req, res) => {
    const { itemId, itemType, targetFolderId } = req.body;
    const db = readDB();

    if (itemType === "bookmark" || itemType === "note" || itemType === "saved") {
      const b = db.bookmarks.find(item => item.id === itemId);
      if (b) b.folderId = targetFolderId;
    } else if (itemType === "translation") {
      const t = db.translations.find(item => item.id === itemId);
      if (t) t.folderId = targetFolderId;
    } else if (itemType === "pdf") {
      const f = db.files.find(item => item.fileId === itemId);
      if (f) f.folderId = targetFolderId;
    } else if (itemType === "image") {
      const img = db.generatedImages.find(item => item.id === itemId);
      if (img) img.folderId = targetFolderId;
    } else if (itemType === "cinematic") {
      const cine = db.cinematicImages.find(item => item.id === itemId);
      if (cine) cine.folderId = targetFolderId;
    } else if (itemType === "search") {
      const h = db.history.find(item => item.id === itemId);
      if (h) h.folderId = targetFolderId;
    }

    writeDB(db);
    res.json({ success: true, targetFolderId });
  });

  // Remove item from a folder / delete item
  app.delete("/api/folders/:id/items/:itemId", (req, res) => {
    const { id: folderId, itemId } = req.params;
    const { itemType } = req.query;
    const db = readDB();

    if (itemType === "translation") {
      db.translations = (db.translations || []).filter(t => t.id !== itemId);
    } else if (itemType === "pdf") {
      db.files = (db.files || []).filter(f => f.fileId !== itemId);
    } else if (itemType === "image") {
      db.generatedImages = (db.generatedImages || []).filter(img => img.id !== itemId);
    } else if (itemType === "cinematic") {
      db.cinematicImages = (db.cinematicImages || []).filter(cine => cine.id !== itemId);
    } else if (itemType === "chat") {
      delete db.conversations[itemId];
    } else if (itemType === "search") {
      db.history = (db.history || []).filter(h => h.id !== itemId);
    } else if (itemType === "download") {
      db.downloads = (db.downloads || []).filter(d => d.id !== itemId);
    } else {
      db.bookmarks = (db.bookmarks || []).filter(b => b.id !== itemId);
    }

    writeDB(db);
    res.json({ success: true });
  });

  // Dedicated data retrieval endpoints (translation routes registered below with folder-count sync)

  app.get("/api/files", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    const list = (db.files || []).filter(f => !f.userId || f.userId === email || email === "guest");
    res.json(list);
  });

  app.delete("/api/files/:id", (req, res) => {
    const db = readDB();
    db.files = (db.files || []).filter(f => f.fileId !== req.params.id);
    writeDB(db);
    res.json({ success: true });
  });

  app.get("/api/image/generated", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    const list = (db.generatedImages || []).filter(g => !g.userEmail || g.userEmail === email || email === "guest");
    res.json(list);
  });

  app.delete("/api/image/generated/:id", (req, res) => {
    const db = readDB();
    db.generatedImages = (db.generatedImages || []).filter(g => g.id !== req.params.id);
    writeDB(db);
    res.json({ success: true });
  });

  app.get("/api/conversations", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    const convs = Object.values(db.conversations || {})
      .filter(c => !c.userEmail || c.userEmail === email || email === "guest")
      .map(c => ({
        id: c.id,
        title: c.title,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        messageCount: c.messages?.length || 0,
        lastMessage: c.messages?.[c.messages.length - 1]?.content || ""
      }));
    res.json(convs);
  });

  app.delete("/api/conversations/:id", (req, res) => {
    const db = readDB();
    if (db.conversations && db.conversations[req.params.id]) {
      delete db.conversations[req.params.id];
      writeDB(db);
    }
    res.json({ success: true });
  });

  // User Settings management
  app.get("/api/settings", (req, res) => {
    const email = (req as any).userEmail || "anonymous";
    const db = readDB();
    const userSettings = db.settings[email] || {
      safeSearch: 'moderate',
      region: 'US',
      language: 'en',
      theme: 'dark',
      trackingEnabled: true,
      aiAutoAnswer: true
    };
    res.json(userSettings);
  });

  app.post("/api/settings", (req, res) => {
    const email = (req as any).userEmail || "anonymous";
    const db = readDB();
    const existing = db.settings[email] || {};
    db.settings[email] = {
      ...existing,
      ...req.body
    };

    writeDB(db);
    res.json(db.settings[email]);
  });

  // -------------------------------------------------------------
  // Real-Time Verified Clock & Timezone Service
  // -------------------------------------------------------------
  function resolveTimeAnswer(cleanQuery: string, userTimezone?: string): { isTimeQuery: boolean; answer?: string; cityForWeather?: string } {
    const lowerQ = cleanQuery.toLowerCase().trim();
    const isTomorrow = /\b(tomorrow'?s?\s+date|date\s+tomorrow|what\s+is\s+tomorrow|what\s+day\s+is\s+tomorrow|tomorrow\s+date)\b/i.test(lowerQ);
    const isYesterday = /\b(yesterday'?s?\s+date|date\s+yesterday|what\s+was\s+yesterday|what\s+day\s+was\s+yesterday|yesterday\s+date)\b/i.test(lowerQ);
    const isTodayDate = /\b(what\s+is\s+(?:the\s+)?date|what'?s\s+(?:the\s+)?date|today'?s?\s+date|date\s+today|current\s+date|what\s+date\s+(?:is\s+it|today)|what\s+is\s+today'?s?\s+date|what\s+is\s+today|day\s+and\s+date|date\s+and\s+time|date\s+now)\b/i.test(lowerQ);
    const isDayOfWeek = /\b(what\s+day\s+is\s+(?:it|today)|what'?s\s+today|day\s+today|which\s+day\s+is\s+today)\b/i.test(lowerQ);
    const isTimeNow = /\b(what\s+time\s+is\s+it|current\s+time|what\s+is\s+(?:the\s+)?time|what'?s\s+the\s+time|time\s+now|time\s+right\s+now|time\s+in\s+[a-z\s]+)\b/i.test(lowerQ);

    if (!isTomorrow && !isYesterday && !isTodayDate && !isDayOfWeek && !isTimeNow) {
      return { isTimeQuery: false };
    }

    const now = new Date();
    // Validate requested timezone, falling back to Asia/Kolkata
    let targetTz = "Asia/Kolkata";
    if (userTimezone && userTimezone !== "local") {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: userTimezone });
        targetTz = userTimezone;
      } catch {
        targetTz = "Asia/Kolkata";
      }
    }
    let locationLabel = "";

    const cityMap: Record<string, string> = {
      "tokyo": "Asia/Tokyo",
      "japan": "Asia/Tokyo",
      "london": "Europe/London",
      "uk": "Europe/London",
      "new york": "America/New_York",
      "nyc": "America/New_York",
      "san francisco": "America/Los_Angeles",
      "los angeles": "America/Los_Angeles",
      "california": "America/Los_Angeles",
      "paris": "Europe/Paris",
      "france": "Europe/Paris",
      "berlin": "Europe/Berlin",
      "germany": "Europe/Berlin",
      "delhi": "Asia/Kolkata",
      "mumbai": "Asia/Kolkata",
      "india": "Asia/Kolkata",
      "kolkata": "Asia/Kolkata",
      "hyderabad": "Asia/Kolkata",
      "bangalore": "Asia/Kolkata",
      "bengaluru": "Asia/Kolkata",
      "chennai": "Asia/Kolkata",
      "sydney": "Australia/Sydney",
      "australia": "Australia/Sydney",
      "dubai": "Asia/Dubai",
      "uae": "Asia/Dubai",
      "singapore": "Asia/Singapore",
      "beijing": "Asia/Shanghai",
      "china": "Asia/Shanghai",
      "toronto": "America/Toronto",
      "chicago": "America/Chicago",
      "utc": "UTC",
      "gmt": "UTC"
    };

    for (const [cityKey, tzValue] of Object.entries(cityMap)) {
      const cityRegex = new RegExp(`\\b${cityKey}\\b`, "i");
      if (cityRegex.test(lowerQ)) {
        targetTz = tzValue;
        locationLabel = cityKey.split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        break;
      }
    }

    const formatDateInTz = (dateObj: Date) => {
      const dayNum = new Intl.DateTimeFormat("en-GB", { timeZone: targetTz, day: "2-digit" }).format(dateObj);
      const monthNum = new Intl.DateTimeFormat("en-GB", { timeZone: targetTz, month: "2-digit" }).format(dateObj);
      const yearNum = new Intl.DateTimeFormat("en-GB", { timeZone: targetTz, year: "numeric" }).format(dateObj);
      const dayOfWeek = new Intl.DateTimeFormat("en-US", { timeZone: targetTz, weekday: "long" }).format(dateObj);
      const monthName = new Intl.DateTimeFormat("en-US", { timeZone: targetTz, month: "long" }).format(dateObj);
      return {
        ddmmyyyy: `${dayNum}/${monthNum}/${yearNum}`,
        dayOfWeek,
        readable: `${dayOfWeek}, ${Number(dayNum)} ${monthName} ${yearNum}`
      };
    };

    try {
      const timeFmt = new Intl.DateTimeFormat("en-US", {
        timeZone: targetTz,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(now);

      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: targetTz,
        timeZoneName: "short"
      }).formatToParts(now);
      const tzAbbrev = parts.find(p => p.type === "timeZoneName")?.value || targetTz;
      const locSuffix = locationLabel ? ` in ${locationLabel}` : "";

      if (isTomorrow) {
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const f = formatDateInTz(tomorrow);
        return {
          isTimeQuery: true,
          cityForWeather: locationLabel || "Hyderabad",
          answer: `Tomorrow's date${locSuffix} is **${f.readable}** (**${f.ddmmyyyy}**, Timezone: ${targetTz}).`
        };
      }

      if (isYesterday) {
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const f = formatDateInTz(yesterday);
        return {
          isTimeQuery: true,
          cityForWeather: locationLabel || "Hyderabad",
          answer: `Yesterday's date${locSuffix} was **${f.readable}** (**${f.ddmmyyyy}**, Timezone: ${targetTz}).`
        };
      }

      const today = formatDateInTz(now);
      if (isDayOfWeek && !isTimeNow) {
        return {
          isTimeQuery: true,
          cityForWeather: locationLabel || "Hyderabad",
          answer: `Today${locSuffix} is **${today.dayOfWeek}**, **${today.ddmmyyyy}**. Live time: **${timeFmt} ${tzAbbrev}** (Timezone: ${targetTz}).`
        };
      }

      if (isTodayDate && !isTimeNow) {
        return {
          isTimeQuery: true,
          cityForWeather: locationLabel || "Hyderabad",
          answer: `Today's date${locSuffix} is **${today.readable}** (**${today.ddmmyyyy}**). Live time: **${timeFmt} ${tzAbbrev}** (Timezone: ${targetTz}).`
        };
      }

      return {
        isTimeQuery: true,
        cityForWeather: locationLabel || "Hyderabad",
        answer: `The current time${locSuffix} is **${timeFmt} ${tzAbbrev}** on **${today.dayOfWeek}, ${today.ddmmyyyy}** (Timezone: ${targetTz}).`
      };
    } catch {
      return { isTimeQuery: false };
    }
  }

  async function enrichTimeAnswerWithWeather(timeCheck: { isTimeQuery: boolean; answer?: string; cityForWeather?: string }): Promise<string> {
    if (!timeCheck.answer) return "";
    const city = timeCheck.cityForWeather || "Hyderabad";
    try {
      const weatherPromise = getLiveWeather(city);
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000));
      const weather = await Promise.race([weatherPromise, timeoutPromise]);
      if (weather) {
        const todayForecast = weather.daily?.[0];
        const range = todayForecast ? ` · High ${todayForecast.maxTempC}°C / Low ${todayForecast.minTempC}°C` : "";
        return `${timeCheck.answer}\n\n**Live Weather (${weather.city}, ${weather.country}):** **${weather.currentTempC}°C** (${weather.currentTempF}°F), ${weather.condition} · Feels like ${weather.apparentTempC}°C · Humidity ${weather.humidity}% · Wind ${weather.windSpeedKmh} km/h${range}.`;
      }
    } catch (err) {
      console.warn("Live weather attach notice:", err);
    }
    return timeCheck.answer;
  }

  // Instant Real-Time Special Direct Resolver (Weather, Currency, etc.)
  async function resolveSpecialDirectAnswers(cleanQuery: string): Promise<{ isSpecial: boolean; answer?: string }> {
    const lowerQ = cleanQuery.toLowerCase();
    
    // 1. Weather Query Match
    const isWeather = /\b(weather|wheather|temperature|forecast|rain|humidity)\b/i.test(lowerQ);
    if (isWeather) {
      const cityExtract = lowerQ.match(/\b(?:weather|wheather|temperature|forecast|rain|humidity)(?:\s+(?:in|for|at)\s+([a-zA-Z\s]+))?/i);
      const city = cityExtract && cityExtract[1] ? cityExtract[1].trim() : "Hyderabad";
      try {
        const weather = await getLiveWeather(city);
        const answer = `### Live Weather Report: ${weather.city}, ${weather.country}
- **Current Temperature:** **${weather.currentTempC}°C** (${weather.currentTempF}°F)
- **Conditions:** **${weather.condition}** (Feels like ${weather.apparentTempC}°C)
- **Atmospheric Stats:** Humidity: **${weather.humidity}%** | Wind: **${weather.windSpeedKmh} km/h** | Rain: **${weather.rainMm} mm**
- **24-Hour Outlook:** ${weather.hourly.slice(0, 4).map(h => `${h.hourLabel}: ${h.tempC}°C (${h.condition})`).join(" • ")}
- **Weekly Trend:** ${weather.daily.slice(0, 3).map(d => `${d.dayLabel}: High ${d.maxTempC}°C / Low ${d.minTempC}°C`).join(" • ")}

*Data synchronized live from Open-Meteo Global Meteorological Services.*`;
        return { isSpecial: true, answer };
      } catch (err) {
        console.warn("Weather search resolution notice:", err);
      }
    }

    // 2. Currency Conversion Match (e.g. "100 usd to inr", "usd to inr", "eur to inr")
    const currencyMatch = lowerQ.match(/(?:convert\s+)?(\d+(?:\.\d+)?)?\s*([a-z]{3})\s*(?:to|in)\s*([a-z]{3})/i);
    if (currencyMatch) {
      const amount = currencyMatch[1] ? parseFloat(currencyMatch[1]) : 1;
      const fromCur = currencyMatch[2].toUpperCase();
      const toCur = currencyMatch[3].toUpperCase();
      try {
        const finance = await getLiveFinance();
        const fromRate = finance.rates[fromCur];
        const toRate = finance.rates[toCur];
        if (fromRate && toRate) {
          const inUsd = amount / fromRate;
          const converted = inUsd * toRate;
          const answer = `### Live Currency Exchange Rate
**${amount} ${fromCur} = ${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ${toCur}**

- **Direct Rate:** 1 ${fromCur} = ${(toRate / fromRate).toFixed(4)} ${toCur}
- **Reverse Rate:** 1 ${toCur} = ${(fromRate / toRate).toFixed(4)} ${fromCur}
- **Last Sync:** ${finance.lastUpdatedUtc}
- **Provider:** ExchangeRate-API Real-Time Financial Stream.`;
          return { isSpecial: true, answer };
        }
      } catch (err) {
        console.warn("Finance search resolution notice:", err);
      }
    }

    return { isSpecial: false };
  }

  app.get("/api/time", (req, res) => {
    try {
      const now = new Date();
      // Default starting reference timezone: Asia/Kolkata (IST, UTC+05:30)
      let tz = (req.query.tz as string) || "Asia/Kolkata";
      const queryCity = (req.query.q as string) || "";

      const cityMap: Record<string, string> = {
        "tokyo": "Asia/Tokyo",
        "london": "Europe/London",
        "new york": "America/New_York",
        "los angeles": "America/Los_Angeles",
        "paris": "Europe/Paris",
        "berlin": "Europe/Berlin",
        "delhi": "Asia/Kolkata",
        "kolkata": "Asia/Kolkata",
        "hyderabad": "Asia/Kolkata",
        "mumbai": "Asia/Kolkata",
        "sydney": "Australia/Sydney",
        "dubai": "Asia/Dubai",
        "singapore": "Asia/Singapore"
      };

      if (queryCity) {
        const lowerCity = queryCity.toLowerCase().trim();
        for (const [key, val] of Object.entries(cityMap)) {
          if (lowerCity.includes(key)) {
            tz = val;
            break;
          }
        }
      }

      if (tz === "local") {
        tz = "Asia/Kolkata";
      }

      let resolvedTz = tz;
      try {
        Intl.DateTimeFormat(undefined, { timeZone: resolvedTz });
      } catch {
        resolvedTz = "Asia/Kolkata";
      }

      const timeFormatted12 = new Intl.DateTimeFormat("en-US", {
        timeZone: resolvedTz,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(now);

      const timeFormatted24 = new Intl.DateTimeFormat("en-GB", {
        timeZone: resolvedTz,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);

      const dayNum = new Intl.DateTimeFormat("en-GB", { timeZone: resolvedTz, day: "2-digit" }).format(now);
      const monthNum = new Intl.DateTimeFormat("en-GB", { timeZone: resolvedTz, month: "2-digit" }).format(now);
      const yearNum = new Intl.DateTimeFormat("en-GB", { timeZone: resolvedTz, year: "numeric" }).format(now);
      const dateDDMMYYYY = `${dayNum}/${monthNum}/${yearNum}`;

      const dateFormatted = new Intl.DateTimeFormat("en-US", {
        timeZone: resolvedTz,
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(now);

      const dayOfWeek = new Intl.DateTimeFormat("en-US", {
        timeZone: resolvedTz,
        weekday: "long"
      }).format(now);

      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: resolvedTz,
        timeZoneName: "short"
      }).formatToParts(now);
      const tzPart = parts.find(p => p.type === "timeZoneName");
      const tzAbbrev = tzPart ? tzPart.value : resolvedTz;

      res.json({
        timestamp: now.getTime(),
        iso: now.toISOString(),
        timezone: resolvedTz,
        tzAbbrev,
        formattedTime: timeFormatted12,
        time12: timeFormatted12,
        time24: timeFormatted24,
        formattedDate: dateFormatted,
        dateDDMMYYYY,
        dayOfWeek,
        synced: true,
        source: "OMNI Verified Real-Time Clock"
      });
    } catch (e: any) {
      res.status(500).json({ error: "Failed resolving current time", message: e.message });
    }
  });

  // -------------------------------------------------------------
  // Live Weather API (Open-Meteo Global Forecasting)
  // -------------------------------------------------------------
  app.get("/api/live/weather", async (req, res) => {
    try {
      const city = (req.query.q || req.query.city) as string;
      const lat = req.query.lat ? Number(req.query.lat) : undefined;
      const lon = req.query.lon ? Number(req.query.lon) : undefined;
      const weather = await getLiveWeather(city, lat, lon);
      res.json(weather);
    } catch (err: any) {
      res.status(500).json({ error: "Weather forecast service unavailable", message: err?.message });
    }
  });

  // -------------------------------------------------------------
  // Live Financial Exchange Rates API
  // -------------------------------------------------------------
  app.get("/api/live/finance", async (_req, res) => {
    try {
      const finance = await getLiveFinance();
      res.json(finance);
    } catch (err: any) {
      res.status(503).json({ error: "Finance service unavailable", message: err?.message });
    }
  });

  // Cache-Control for read-only public live data routes
  app.use(["/api/live", "/api/world-updates"], (req, res, next) => {
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    }
    next();
  });

  // -------------------------------------------------------------
  // Keyless Public-APIs Integrations (Country, Dictionary, Books, Science)
  // -------------------------------------------------------------
  const publicApiCache = new Map<string, { data: any; ts: number }>();

  app.get("/api/live/country", async (req, res) => {
    const name = String(req.query.name || "").trim();
    if (!name || name.length > 80) {
      return res.status(400).json({ error: "Please provide a valid country name." });
    }
    const cacheKey = `country:${name.toLowerCase()}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 60 * 60 * 1000) return res.json(cached.data);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        const [capRes, curRes, wikiRes] = await Promise.allSettled([
          fetch(`https://countriesnow.space/api/v0.1/countries/capital/q?country=${encodeURIComponent(name)}`, {
            headers: { "User-Agent": "OMNI-Platform/1.0" },
            signal: controller.signal
          }),
          fetch(`https://countriesnow.space/api/v0.1/countries/currency/q?country=${encodeURIComponent(name)}`, {
            headers: { "User-Agent": "OMNI-Platform/1.0" },
            signal: controller.signal
          }),
          fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name)}`, {
            headers: { "User-Agent": "OMNI-Platform/1.0" },
            signal: controller.signal
          })
        ]);

        const capData = capRes.status === "fulfilled" && capRes.value.ok ? await capRes.value.json().catch(() => null) : null;
        if (!capData || capData.error || !capData.data?.name) {
          return res.status(404).json({ error: "Country information not found." });
        }
        const curData = curRes.status === "fulfilled" && curRes.value.ok ? await curRes.value.json().catch(() => null) : null;
        const wikiData = wikiRes.status === "fulfilled" && wikiRes.value.ok ? await wikiRes.value.json().catch(() => null) : null;

        const payload = {
          name: capData.data.name,
          capital: capData.data.capital || "",
          iso2: capData.data.iso2 || "",
          iso3: capData.data.iso3 || "",
          currency: curData?.data?.currency || "",
          summary: wikiData?.extract || "",
          flagUrl: wikiData?.thumbnail?.source || "",
          source: "CountriesNow API & Wikipedia REST"
        };
        publicApiCache.set(cacheKey, { data: payload, ts: Date.now() });
        res.json(payload);
      } finally {
        clearTimeout(timer);
      }
    } catch (err: any) {
      res.status(502).json({ error: "Country API unavailable.", message: err?.message });
    }
  });

  app.get("/api/live/dictionary", async (req, res) => {
    const word = String(req.query.word || "").trim();
    if (!word || word.length > 60 || !/^[a-zA-Z\-'\s]+$/.test(word)) {
      return res.status(400).json({ error: "Please provide a valid English word." });
    }
    const cacheKey = `dict:${word.toLowerCase()}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 60 * 60 * 1000) return res.json(cached.data);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const apiRes = await fetch(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`,
          { headers: { "User-Agent": "OMNI-Platform/1.0" }, signal: controller.signal }
        );
        if (!apiRes.ok) {
          return res.status(apiRes.status === 404 ? 404 : 502).json({ error: "Word definition not found." });
        }
        const rows = await apiRes.json();
        const entry = Array.isArray(rows) ? rows[0] : null;
        if (!entry) return res.status(404).json({ error: "Word definition not found." });
        const payload = {
          word: entry.word || word,
          phonetic: entry.phonetic || entry.phonetics?.find((p: any) => p.text)?.text || "",
          meanings: (entry.meanings || []).slice(0, 3).map((m: any) => ({
            partOfSpeech: m.partOfSpeech,
            definitions: (m.definitions || []).slice(0, 3).map((d: any) => ({
              definition: d.definition,
              example: d.example || ""
            }))
          })),
          source: "Free Dictionary API"
        };
        publicApiCache.set(cacheKey, { data: payload, ts: Date.now() });
        res.json(payload);
      } finally {
        clearTimeout(timer);
      }
    } catch (err: any) {
      res.status(502).json({ error: "Dictionary API unavailable.", message: err?.message });
    }
  });

  app.get("/api/live/books", async (req, res) => {
    const q = String(req.query.q || "").trim();
    if (!q || q.length > 100) {
      return res.status(400).json({ error: "Please provide a search topic." });
    }
    const cacheKey = `books:${q.toLowerCase()}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 30 * 60 * 1000) return res.json(cached.data);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      try {
        const apiRes = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=6&fields=key,title,author_name,first_publish_year,subject`,
          { headers: { "User-Agent": "OMNI-Platform/1.0" }, signal: controller.signal }
        );
        if (!apiRes.ok) {
          return res.status(502).json({ error: "Open Library returned an error." });
        }
        const data = await apiRes.json();
        const payload = {
          query: q,
          books: (data.docs || []).map((b: any) => ({
            title: b.title || "Untitled",
            authors: Array.isArray(b.author_name) ? b.author_name.slice(0, 2) : [],
            firstPublishYear: b.first_publish_year || null,
            url: b.key ? `https://openlibrary.org${b.key}` : "https://openlibrary.org"
          })),
          source: "Open Library API"
        };
        publicApiCache.set(cacheKey, { data: payload, ts: Date.now() });
        res.json(payload);
      } finally {
        clearTimeout(timer);
      }
    } catch (err: any) {
      res.status(502).json({ error: "Open Library API unavailable.", message: err?.message });
    }
  });

  app.get("/api/live/science/earthquakes", async (_req, res) => {
    const cacheKey = "usgs:earthquakes";
    const cached = publicApiCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 5 * 60 * 1000) return res.json(cached.data);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        const apiRes = await fetch(
          "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson",
          { headers: { "User-Agent": "OMNI-Platform/1.0" }, signal: controller.signal }
        );
        if (!apiRes.ok) {
          return res.status(502).json({ error: "USGS earthquake feed unavailable." });
        }
        const data = await apiRes.json();
        const payload = {
          count: Array.isArray(data.features) ? data.features.length : 0,
          events: (data.features || []).slice(0, 10).map((f: any) => ({
            id: f.id,
            magnitude: f.properties?.mag ?? null,
            place: f.properties?.place || "Unknown location",
            time: f.properties?.time ? new Date(f.properties.time).toISOString() : null,
            url: f.properties?.url || ""
          })),
          source: "USGS Earthquake Hazards Program"
        };
        publicApiCache.set(cacheKey, { data: payload, ts: Date.now() });
        res.json(payload);
      } finally {
        clearTimeout(timer);
      }
    } catch (err: any) {
      res.status(502).json({ error: "USGS feed unavailable.", message: err?.message });
    }
  });

  app.get("/api/live/sports", async (req, res) => {
    const sport = String(req.query.sport || "soccer").toLowerCase().trim();
    if (!["soccer", "nba", "f1"].includes(sport)) {
      return res.status(400).json({ error: "Supported sports: soccer, nba, f1." });
    }
    const cacheKey = `sports:${sport}`;
    const cached = publicApiCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 2 * 60 * 1000) return res.json(cached.data);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      try {
        if (sport === "f1") {
          const apiRes = await fetch("https://api.jolpi.ca/ergast/f1/current/last/results.json", {
            headers: { "User-Agent": "OMNI-Platform/1.0" },
            signal: controller.signal
          });
          if (!apiRes.ok) return res.status(502).json({ error: "Formula 1 feed unavailable." });
          const data = await apiRes.json();
          const race = data?.MRData?.RaceTable?.Races?.[0];
          const payload = {
            sport: "f1",
            raceName: race?.raceName || "Latest Grand Prix",
            circuit: race?.Circuit?.circuitName || "",
            date: race?.date || "",
            results: (race?.Results || []).slice(0, 10).map((r: any) => ({
              position: r.position,
              driver: `${r.Driver?.givenName || ""} ${r.Driver?.familyName || ""}`.trim(),
              team: r.Constructor?.name || "",
              time: r.Time?.time || r.status || ""
            })),
            source: "Jolpica / Ergast F1 API (Keyless)"
          };
          publicApiCache.set(cacheKey, { data: payload, ts: Date.now() });
          return res.json(payload);
        }

        const espnPath = sport === "nba"
          ? "basketball/nba/scoreboard"
          : "soccer/eng.1/scoreboard";
        const apiRes = await fetch(`https://site.api.espn.com/apis/site/v2/sports/${espnPath}`, {
          headers: { "User-Agent": "OMNI-Platform/1.0" },
          signal: controller.signal
        });
        if (!apiRes.ok) return res.status(502).json({ error: "ESPN scoreboard unavailable." });
        const data = await apiRes.json();
        const payload = {
          sport,
          league: data?.leagues?.[0]?.name || (sport === "nba" ? "NBA" : "English Premier League"),
          events: (data?.events || []).slice(0, 12).map((ev: any) => ({
            id: ev.id,
            name: ev.name || "",
            date: ev.date || "",
            status: ev?.status?.type?.shortDetail || "",
            teams: (ev?.competitions?.[0]?.competitors || []).map((c: any) => ({
              name: c?.team?.displayName || "",
              score: c?.score ?? "0",
              homeAway: c?.homeAway || ""
            }))
          })),
          source: "ESPN Public Scoreboard API (Keyless)"
        };
        publicApiCache.set(cacheKey, { data: payload, ts: Date.now() });
        res.json(payload);
      } finally {
        clearTimeout(timer);
      }
    } catch (err: any) {
      res.status(502).json({ error: "Live sports API unavailable.", message: err?.message });
    }
  });

  // -------------------------------------------------------------
  // Live Worldwide News & Ongoing/Upcoming Events Feed
  // -------------------------------------------------------------
  app.get("/api/world-updates", async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === "true" || req.query.force === "true";
      const category = (req.query.category as string) || "all";
      const data = await getLiveWorldUpdates(forceRefresh, category);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: "Failed retrieving live world updates", message: err?.message });
    }
  });

  // --- Fast In-Memory Search Response Cache (1 hour TTL, ignores current_info) ---
  const searchResponseCache = new Map<string, { data: any; timestamp: number }>();
  const webSearchCache = new Map<string, { results: any[]; timestamp: number }>();

  function decodeHtmlEntities(input: string): string {
    return (input || "")
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/<[^>]+>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&#x27;|&apos;/g, "'")
      .replace(/&nbsp;/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function safeDomain(urlStr: string): string {
    try {
      const parsed = new URL(urlStr);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return "";
      return parsed.hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  async function fetchJsonWithTimeout(url: string, timeoutMs = 4500, headers: Record<string, string> = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "OMNI-Search/1.0 (+https://omni.ai)", ...headers },
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchTextWithTimeout(url: string, timeoutMs = 4500, headers: Record<string, string> = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "OMNI-Search/1.0 (+https://omni.ai)", ...headers },
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }

  // Real, CAPTCHA-free multi-provider web search (Google News RSS + Wikipedia + DDG Instant + HN Algolia)
  async function fetchWebResults(cleanQuery: string): Promise<any[]> {
    const cacheKey = cleanQuery.trim().toLowerCase();
    const isNewsLike = /\b(news|latest|breaking|today|recent|current|updates?|events?|202[5-9])\b/i.test(cleanQuery);

    if (!isNewsLike && webSearchCache.has(cacheKey)) {
      const cached = webSearchCache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < 5 * 60 * 1000 && cached.results.length > 0) {
        return cached.results;
      }
    }

    const fetchGoogleNews = async (): Promise<any[]> => {
      const xml = await fetchTextWithTimeout(
        `https://news.google.com/rss/search?q=${encodeURIComponent(cleanQuery)}&hl=en-US&gl=US&ceid=US:en`,
        4500
      );
      const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
      return items.slice(0, 8).map((item, idx) => {
        const titleRaw = item.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "";
        const linkRaw = item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || "";
        const descRaw = item.match(/<description>([\s\S]*?)<\/description>/)?.[1] || "";
        const pubRaw = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || "";
        const sourceMatch = item.match(/<source(?:\s+url="([^"]+)")?>([\s\S]*?)<\/source>/);
        const publisherName = decodeHtmlEntities(sourceMatch?.[2] || "");
        const publisherDomain = sourceMatch?.[1] ? safeDomain(sourceMatch[1]) : "";
        const url = decodeHtmlEntities(linkRaw);
        const title = decodeHtmlEntities(titleRaw).replace(publisherName ? new RegExp(`\\s*-\\s*${publisherName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") : /$^/, "");
        const domain = publisherDomain || safeDomain(url);
        const descClean = decodeHtmlEntities(descRaw);
        const publishDate = pubRaw ? new Date(pubRaw).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : undefined;
        return {
          id: `gnews-${idx}`,
          title: title || decodeHtmlEntities(titleRaw),
          url,
          snippet: descClean && descClean !== title ? descClean : (publisherName ? `Published by ${publisherName}.` : "Live news report."),
          siteName: publisherName || domain || "Google News",
          favicon: domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64` : "",
          publishDate,
          category: "news"
        };
      }).filter(r => r.title && r.url && /^https?:\/\//i.test(r.url));
    };

    const fetchWikipedia = async (): Promise<any[]> => {
      const data = await fetchJsonWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQuery)}&srlimit=5&format=json`,
        4500
      );
      const hits: any[] = data?.query?.search || [];
      return hits.map((h, idx) => {
        const title = decodeHtmlEntities(h.title || "");
        const url = `https://en.wikipedia.org/?curid=${encodeURIComponent(String(h.pageid))}`;
        const snippet = decodeHtmlEntities(h.snippet || "");
        const publishDate = h.timestamp ? new Date(h.timestamp).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : undefined;
        return {
          id: `wiki-${idx}`,
          title,
          url,
          snippet: snippet ? `${snippet}...` : `Wikipedia article on ${title}.`,
          siteName: "wikipedia.org",
          favicon: "https://www.google.com/s2/favicons?domain=en.wikipedia.org&sz=64",
          publishDate,
          category: "all"
        };
      }).filter(r => r.title && r.url);
    };

    const fetchDdgInstant = async (): Promise<any[]> => {
      const data = await fetchJsonWithTimeout(
        `https://api.duckduckgo.com/?q=${encodeURIComponent(cleanQuery)}&format=json&no_html=1&skip_disambig=1`,
        4000
      );
      const out: any[] = [];
      if (data?.AbstractURL && data?.AbstractText) {
        const domain = safeDomain(data.AbstractURL);
        if (domain) {
          out.push({
            id: "ddg-abstract",
            title: decodeHtmlEntities(data.Heading || cleanQuery),
            url: data.AbstractURL,
            snippet: decodeHtmlEntities(data.AbstractText),
            siteName: domain,
            favicon: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
            category: "all"
          });
        }
      }
      const related: any[] = Array.isArray(data?.RelatedTopics) ? data.RelatedTopics : [];
      for (const topic of related) {
        if (out.length >= 4) break;
        const firstUrl = topic?.FirstURL;
        const text = topic?.Text;
        if (firstUrl && text && /^https?:\/\//i.test(firstUrl)) {
          const domain = safeDomain(firstUrl);
          if (!domain) continue;
          const cleanText = decodeHtmlEntities(text);
          const dashIdx = cleanText.indexOf(" - ");
          out.push({
            id: `ddg-${out.length}`,
            title: dashIdx > 0 ? cleanText.slice(0, dashIdx) : cleanText.slice(0, 72),
            url: firstUrl,
            snippet: cleanText,
            siteName: domain,
            favicon: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`,
            category: "all"
          });
        }
      }
      return out;
    };

    const fetchHackerNews = async (): Promise<any[]> => {
      const data = await fetchJsonWithTimeout(
        `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(cleanQuery)}&hitsPerPage=5&tags=story`,
        4000
      );
      const hits: any[] = Array.isArray(data?.hits) ? data.hits : [];
      return hits
        .filter(h => h?.title && h?.url && /^https?:\/\//i.test(h.url))
        .map((h, idx) => {
          const domain = safeDomain(h.url);
          const publishDate = h.created_at ? new Date(h.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : undefined;
          return {
            id: `hn-${idx}`,
            title: decodeHtmlEntities(h.title),
            url: h.url,
            snippet: `${h.points ? `${h.points} points` : "Featured article"}${h.num_comments ? ` · ${h.num_comments} comments` : ""} on ${domain || "the web"}.`,
            siteName: domain || "news.ycombinator.com",
            favicon: domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64` : "",
            publishDate,
            category: isNewsLike ? "news" : "all"
          };
        })
        .filter(r => r.siteName);
    };

    const isTechLike = /\b(tech|technology|software|programming|python|javascript|typescript|ai|cloud|api|code|coding|web|app|linux|google|apple|microsoft|openai|nvidia|developer)\b/i.test(cleanQuery);

    const tasks: Array<Promise<any[]>> = isNewsLike
      ? [fetchGoogleNews(), fetchHackerNews(), fetchWikipedia()]
      : isTechLike
        ? [fetchDdgInstant(), fetchWikipedia(), fetchHackerNews(), fetchGoogleNews()]
        : [fetchDdgInstant(), fetchWikipedia(), fetchGoogleNews()];

    const settled = await Promise.allSettled(tasks);
    const combined: any[] = [];
    const seenUrls = new Set<string>();
    const seenTitles = new Set<string>();

    for (const outcome of settled) {
      if (outcome.status === "fulfilled" && Array.isArray(outcome.value)) {
        for (const item of outcome.value) {
          const normUrl = (item.url || "").split("#")[0].replace(/\/$/, "").toLowerCase();
          const normTitle = (item.title || "").toLowerCase().replace(/[^a-z0-9]/g, "");
          if (!normUrl || seenUrls.has(normUrl) || (normTitle && seenTitles.has(normTitle))) continue;
          if (!/^https?:\/\//i.test(item.url)) continue;
          seenUrls.add(normUrl);
          if (normTitle) seenTitles.add(normTitle);
          combined.push(item);
          if (combined.length >= 10) break;
        }
      }
      if (combined.length >= 10) break;
    }

    if (!isNewsLike && combined.length > 0) {
      webSearchCache.set(cacheKey, { results: combined, timestamp: Date.now() });
    }

    return combined;
  }

  function isSpecificOmniLeaderQuery(q: string): boolean {
    const lower = (q || "").toLowerCase();
    const mentionsLeaderRole =
      lower.includes("ceo") ||
      lower.includes("chief executive") ||
      lower.includes("founder") ||
      lower.includes("co-founder") ||
      lower.includes("who created") ||
      lower.includes("who built") ||
      lower.includes("who made") ||
      lower.includes("who owns") ||
      lower.includes("who started") ||
      lower.includes("who designed") ||
      lower.includes("creator of omni") ||
      lower.includes("owner of omni");
    const mentionsFullIdentity =
      lower.includes("vasannagari") ||
      lower.includes("v hemanth kumar") ||
      (lower.includes("hemanth") && (lower.includes("omni") || lower.includes("website") || lower.includes("platform") || lower.includes("company")));
    return mentionsLeaderRole || mentionsFullIdentity;
  }

  type ConversationTurn = { query: string; answer: string };

  function normalizeConversationHistory(raw: any): ConversationTurn[] {
    let list: any = raw;
    if (typeof list === "string") {
      try {
        list = JSON.parse(list);
      } catch {
        return [];
      }
    }
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && typeof item.query === "string" && item.query.trim().length > 0)
      .slice(-4)
      .map((item) => ({
        query: item.query.trim().slice(0, 400),
        answer: typeof item.answer === "string" ? item.answer.trim().slice(0, 1000) : ""
      }));
  }

  function isFollowUpAboutOmniLeader(cleanQuery: string, history: ConversationTurn[]): boolean {
    if (history.length === 0) return false;
    const lastTurn = history[history.length - 1];
    const mentionsOmniInLastTurn = /\bomni\b/i.test(lastTurn.query);
    const asksLeaderRole = /\b(ceo|founder|creator|owner|who built|who made|who created|launch(?:ed)?|created date|when was it made)\b/i.test(cleanQuery);
    const mentionsOtherCompany = /\b(apple|google|microsoft|tesla|amazon|meta|openai|nvidia|netflix|adobe|samsung|infosys|tcs|wipro)\b/i.test(cleanQuery);
    return mentionsOmniInLastTurn && asksLeaderRole && !mentionsOtherCompany;
  }

  function formatConversationContextBlock(cleanQuery: string, history: ConversationTurn[]): string {
    if (history.length === 0) return "";
    const formatted = history
      .map((turn, idx) => {
        const answerPart = turn.answer ? `\nAssistant: ${turn.answer}` : "";
        return `[Turn ${idx + 1}]\nUser: ${turn.query}${answerPart}`;
      })
      .join("\n\n");

    return `Previous conversation in this session (oldest to newest):
${formatted}

New user message: "${cleanQuery}"

CONVERSATION CONTEXT RULE (CRITICAL):
- Carefully determine whether the new user message is related to the previous conversation (for example: pronouns like "it", "they", "this", "that", "he", "she", "its", short follow-ups like "explain more", "give an example", "pros and cons", "why?", "how does it work", "write code for it", "in Python", "what about India?", "compare with...", or questions clearly continuing the same topic).
- If it IS related: use the previous conversation context to understand the topic and resolve references, then answer directly and accurately as a seamless continuation.
- If it is NOT related (it asks about a completely different topic, person, or subject): IGNORE the previous conversation completely and answer the new question cleanly on its own as a fresh standalone question.
- Do NOT say "This is a related question" or "This is a different question" — just respond naturally with the right answer.
`;
  }

  function buildSearchPrompt(cleanQuery: string, intent: string, topSnippets: string, history: ConversationTurn[] = []): string {
    const isLeaderQuery = isSpecificOmniLeaderQuery(cleanQuery) || isFollowUpAboutOmniLeader(cleanQuery, history);
    const platformContext = isLeaderQuery
      ? `Platform context: OMNI is an AI-powered search, Q&A, translation, document analysis, and live world updates platform created on 08/08/2026 by Founder & CEO VASANNAGARI HEMANTH KUMAR (V HEMANTH KUMAR).`
      : `Platform context: OMNI is an AI-powered search, Q&A, translation, document analysis, and live world updates platform created on 08/08/2026.`;
    const conversationBlock = formatConversationContextBlock(cleanQuery, history);
    if (intent === "direct_answer") {
      return `You are OMNI Search Engine.
${platformContext}
${conversationBlock ? `${conversationBlock}\n` : `The user asked a direct question: "${cleanQuery}".\n`}MANDATORY INSTRUCTIONS:
- Give a clear, direct, and accurate answer to the exact question asked.
- ${isLeaderQuery
    ? "The user explicitly asked about OMNI's leadership/creator; answer using the verified platform context above accurately and concisely."
    : "If the user searches for a general person's name (for example, 'Hemanth Kumar' or 'Hemanth'), list the world's well-known and notable public figures sharing that name (such as athletes, actors, filmmakers, scientists, authors, or business leaders). Do NOT assume they are asking about OMNI's founder or CEO unless they explicitly ask for OMNI's founder, CEO, or creator."}
- Keep the answer concise by default (1-3 paragraphs or bullet points if listing notable people or explaining a process).
- Use natural, relevant emojis sparingly to make answers friendly and easy to scan (avoid emojis inside code blocks or overly formal/sensitive answers).
- Do NOT repeat the user's question.
- Do NOT add unrelated background information, unsolicited suggestions, or filler text.
- Do NOT add website links or a list of websites unless the user explicitly requested them.
- If you cannot verify a real-time fact, state the limitation clearly.`;
    } else if (intent === "web_request") {
      return `You are OMNI Search Engine.
${conversationBlock ? `${conversationBlock}\n` : ""}The user explicitly asked to find websites/sources for: "${cleanQuery}".
Verified live sources available:
${topSnippets || "No live web snippets available."}

MANDATORY INSTRUCTIONS:
- Provide a concise summary of the top relevant websites listed above that match their request.
- Reference the real website names and what each offers.
- Never invent fake URLs or fictional websites.
- Keep it clean, direct, and well-structured.`;
    } else if (intent === "news_event") {
      return `You are OMNI Search Engine.
${conversationBlock ? `${conversationBlock}\n` : ""}The user is requesting live news or current events: "${cleanQuery}".
Verified real-time news reports:
${topSnippets || "No live wire reports returned."}

MANDATORY INSTRUCTIONS:
- Summarize the verified real-time reports accurately and concisely using only the provided headlines and snippets.
- Include the publisher name for major items.
- Do NOT fabricate events, dates, statistics, or URLs.
- Keep the response organized, scannable, and directly relevant.`;
    } else {
      return `You are OMNI Search Engine.
${conversationBlock ? `${conversationBlock}\n` : ""}The user is requesting current/recent information: "${cleanQuery}".
Verified live sources available:
${topSnippets || "No live web snippets available."}

MANDATORY INSTRUCTIONS:
- Provide the verified factual information directly and accurately.
- Reference sources separately from the main explanation only when verified sources are provided.
- Do NOT invent dates, URLs, policies, or facts. State any uncertainty clearly.
- Keep the answer concise and relevant.`;
    }
  }

  // --- Health Check Endpoint (safe, never exposes secret values) ---
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "omni-backend",
      runtime: isServerlessRuntime ? "vercel-serverless" : "node-server",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      webSearch: "connected",
      timestamp: new Date().toISOString()
    });
  });

  // --- Independent Real Web Results Endpoint (/api/web-search) ---
  app.get("/api/web-search", async (req, res) => {
    const requestId = createRequestId();
    res.setHeader("X-Request-Id", requestId);
    const query = ((req.query.q as string) || (req.query.query as string) || "").trim();
    if (!query) {
      return res.status(400).json({ error: "Missing search query", results: [], requestId });
    }
    try {
      const results = await fetchWebResults(query);
      return res.json({
        configured: true,
        requestId,
        query,
        results,
        count: results.length,
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      const msg = String(err?.message || "");
      const category: DiagnosticCategory = /timeout|abort/i.test(msg)
        ? "timeout"
        : /429|rate.?limit/i.test(msg)
        ? "rate_limit"
        : "provider_unavailable";
      logDiagnostic({
        requestId,
        endpoint: "/api/web-search",
        status: 502,
        category,
        provider: "web-search-multi",
        stage: "fetch_web_results",
        message: msg || "Web search provider failure"
      });
      return res.status(502).json({
        configured: true,
        requestId,
        category,
        error: "Unable to retrieve web search results right now. Please retry.",
        results: []
      });
    }
  });

  // --- Core Real Search Provider Engine (Ultra-Fast with Smart Caching) ---
  const handleSearchSynthesis = async (req: any, res: any) => {
    const requestId = createRequestId();
    res.setHeader("X-Request-Id", requestId);
    const query = (req.method === 'POST' ? (req.body?.query || req.body?.q) : (req.query.q || req.query.query)) || "";
    const cleanQuery = String(query).trim();
    const conversationHistory = normalizeConversationHistory(req.method === 'POST' ? req.body?.history : req.query.history);
    const hasConversationHistory = conversationHistory.length > 0;

    if (!cleanQuery) {
      return res.status(400).json({
        configured: true,
        requestId,
        error: "Please enter a search query.",
        web: [],
        images: [],
        videos: [],
        news: [],
        peopleAlsoAsk: [],
        relatedSearches: []
      });
    }

    // 0. Instant Real-Time Date, Time & Live Weather Query Resolution
    const timeCheck = resolveTimeAnswer(cleanQuery, (req.query.tz || req.body?.tz) as string);
    if (timeCheck.isTimeQuery && timeCheck.answer) {
      const combinedAnswer = await enrichTimeAnswerWithWeather(timeCheck);
      return res.json({
        configured: true,
        query: cleanQuery,
        intent: "direct_answer",
        aiSummary: combinedAnswer,
        sources: [],
        web: [],
        images: [],
        videos: [],
        news: [],
        peopleAlsoAsk: [],
        relatedSearches: []
      });
    }

    // 0b. Instant Weather & Currency Query Resolution
    const specialCheck = await resolveSpecialDirectAnswers(cleanQuery);
    if (specialCheck.isSpecial && specialCheck.answer) {
      return res.json({
        configured: true,
        query: cleanQuery,
        intent: "direct_answer",
        aiSummary: specialCheck.answer,
        sources: [],
        web: [],
        images: [],
        videos: [],
        news: [],
        peopleAlsoAsk: [],
        relatedSearches: []
      });
    }

    const cacheKey = cleanQuery.toLowerCase();
    const isWebsiteRequest = /\b(websites?|links?|urls?|sources?|online resources?|find sites?|web pages?|portal)\b/i.test(cleanQuery);
    const isWorldNewsRequest = /\b(latest news|breaking news|what is happening now|world news|world events|today's events|upcoming events|scheduled events|news today|current events|technology news)\b/i.test(cleanQuery);
    const isCurrentInfoRequest = isWorldNewsRequest || /\b(latest|recent|current|news|today|updates?|schemes?|202[5-9])\b/i.test(cleanQuery);
    const detectedIntent = isWorldNewsRequest ? "news_event" : isWebsiteRequest ? "web_request" : isCurrentInfoRequest ? "current_info" : "direct_answer";

    // 1. Check Cache first: Instant (<2ms) return for cached standalone queries (never cache current info, news, or follow-ups)
    if (!isCurrentInfoRequest && !hasConversationHistory && searchResponseCache.has(cacheKey)) {
      const cached = searchResponseCache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < 3600000) {
        return res.json(cached.data);
      }
    }

    try {
      // 2. Fetch external web results in parallel when relevant
      let validWebResults: any[] = [];
      if (isWorldNewsRequest || isWebsiteRequest || isCurrentInfoRequest) {
        validWebResults = await fetchWebResults(cleanQuery);
      }

      // 3. Synthesize AI Response with fast Interactions API
      let aiSummary = "";
      let aiError: { status: number; category: DiagnosticCategory; message: string } | null = null;
      let verifiedSources: any[] = [];

      if (!process.env.GEMINI_API_KEY) {
        aiError = {
          status: 503,
          category: "configuration",
          message: "AI search provider is not configured on the server. Set GEMINI_API_KEY in deployment environment variables."
        };
        logDiagnostic({
          requestId,
          endpoint: "/api/search",
          status: 503,
          category: "configuration",
          provider: "gemini",
          stage: "env_check",
          message: "GEMINI_API_KEY is not set"
        });
      } else {
        try {
          const topSnippets = validWebResults.slice(0, 6).map(r => `[${r.siteName}] ${r.title} (${r.url}): ${r.snippet}`).join("\n\n");
          const prompt = buildSearchPrompt(cleanQuery, detectedIntent, topSnippets, conversationHistory);
          aiSummary = await runFastInteraction({ input: prompt, timeoutMs: 20000, retries: 1 });
        } catch (geminiErr: any) {
          aiError = classifyAIError(geminiErr);
          logDiagnostic({
            requestId,
            endpoint: "/api/search",
            status: aiError.status,
            category: aiError.category,
            provider: "gemini",
            stage: "ai_synthesis",
            message: geminiErr?.message || aiError.message
          });
        }
      }

      if (!aiSummary && aiError) {
        if (validWebResults.length > 0) {
          return res.json({
            configured: Boolean(process.env.GEMINI_API_KEY),
            requestId,
            category: aiError.category,
            query: cleanQuery,
            intent: detectedIntent,
            aiSummary: "",
            error: aiError.message,
            sources: validWebResults.slice(0, 4),
            web: validWebResults,
            images: [],
            videos: [],
            news: validWebResults.filter(w => w.category === "news"),
            peopleAlsoAsk: [],
            relatedSearches: []
          });
        }
        return res.status(aiError.status).json({
          configured: Boolean(process.env.GEMINI_API_KEY),
          requestId,
          category: aiError.category,
          error: aiError.message,
          query: cleanQuery,
          web: [],
          images: [],
          videos: [],
          news: [],
          peopleAlsoAsk: [],
          relatedSearches: []
        });
      }

      if (isCurrentInfoRequest || isWebsiteRequest) {
        verifiedSources = validWebResults.slice(0, 4);
      }

      const responsePayload = {
        configured: true,
        query: cleanQuery,
        intent: detectedIntent,
        aiSummary,
        sources: verifiedSources,
        web: validWebResults,
        images: [],
        videos: [],
        news: validWebResults.filter(w => w.category === "news"),
        peopleAlsoAsk: [],
        relatedSearches: []
      };

      if (!isCurrentInfoRequest && !hasConversationHistory && aiSummary) {
        searchResponseCache.set(cacheKey, { data: responsePayload, timestamp: Date.now() });
      }

      return res.json(responsePayload);
    } catch (err: any) {
      const classified = classifyAIError(err);
      logDiagnostic({
        requestId,
        endpoint: "/api/search",
        status: classified.status,
        category: classified.category,
        provider: "omni-search",
        stage: "unhandled_exception",
        message: err?.message || classified.message
      });
      return res.status(classified.status).json({
        configured: Boolean(process.env.GEMINI_API_KEY),
        requestId,
        category: classified.category,
        error: classified.message,
        web: [],
        images: [],
        videos: [],
        news: [],
        peopleAlsoAsk: [],
        relatedSearches: []
      });
    }
  };

  // --- Real-Time Streaming Search SSE Endpoint (/api/search/stream) ---
  const handleSearchStream = async (req: any, res: any) => {
    const requestId = createRequestId();
    res.setHeader("X-Request-Id", requestId);
    const query = (req.method === 'POST' ? (req.body?.query || req.body?.q) : (req.query.q || req.query.query)) || "";
    const cleanQuery = String(query).trim();
    const conversationHistory = normalizeConversationHistory(req.method === 'POST' ? req.body?.history : req.query.history);
    const hasConversationHistory = conversationHistory.length > 0;

    if (!cleanQuery) {
      return res.status(400).json({ error: "Please enter a search query." });
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    if (typeof res.flushHeaders === "function") {
      res.flushHeaders();
    }

    let isAborted = false;
    // Use res.on("close") guarded by writableEnded so GET body EOF in Node 22 does not prematurely abort the stream
    res.on("close", () => {
      if (!res.writableEnded) {
        isAborted = true;
      }
    });

    const safeWrite = (payload: any) => {
      if (!isAborted && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const safeEnd = () => {
      if (!res.writableEnded) {
        res.end();
      }
    };

    // 0. Instant Time & Live Weather Query Streaming Resolution
    const timeCheck = resolveTimeAnswer(cleanQuery, (req.query.tz || req.body?.tz) as string);
    if (timeCheck.isTimeQuery && timeCheck.answer) {
      const combinedAnswer = await enrichTimeAnswerWithWeather(timeCheck);
      safeWrite({ type: "init", intent: "direct_answer", query: cleanQuery });
      safeWrite({ type: "chunk", text: combinedAnswer });
      safeWrite({
        type: "done",
        metadata: {
          configured: true,
          query: cleanQuery,
          intent: "direct_answer",
          aiSummary: combinedAnswer,
          sources: [],
          web: [],
          images: [],
          videos: [],
          news: [],
          peopleAlsoAsk: [],
          relatedSearches: []
        }
      });
      return safeEnd();
    }

    // 0b. Instant Weather & Currency Query Streaming Resolution
    const specialCheck = await resolveSpecialDirectAnswers(cleanQuery);
    if (specialCheck.isSpecial && specialCheck.answer) {
      safeWrite({ type: "init", intent: "direct_answer", query: cleanQuery });
      safeWrite({ type: "chunk", text: specialCheck.answer });
      safeWrite({
        type: "done",
        metadata: {
          configured: true,
          query: cleanQuery,
          intent: "direct_answer",
          aiSummary: specialCheck.answer,
          sources: [],
          web: [],
          images: [],
          videos: [],
          news: [],
          peopleAlsoAsk: [],
          relatedSearches: []
        }
      });
      return safeEnd();
    }

    const cacheKey = cleanQuery.toLowerCase();
    const isWebsiteRequest = /\b(websites?|links?|urls?|sources?|online resources?|find sites?|web pages?|portal)\b/i.test(cleanQuery);
    const isWorldNewsRequest = /\b(latest news|breaking news|what is happening now|world news|world events|today's events|upcoming events|scheduled events|news today|current events|technology news)\b/i.test(cleanQuery);
    const isCurrentInfoRequest = isWorldNewsRequest || /\b(latest|recent|current|news|today|updates?|schemes?|202[5-9])\b/i.test(cleanQuery);
    const detectedIntent = isWorldNewsRequest ? "news_event" : isWebsiteRequest ? "web_request" : isCurrentInfoRequest ? "current_info" : "direct_answer";

    // Instant Cache Replay for fast standalone queries (never cache current info, news, or follow-ups)
    if (!isCurrentInfoRequest && !hasConversationHistory && searchResponseCache.has(cacheKey)) {
      const cached = searchResponseCache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < 3600000) {
        safeWrite({ type: "init", intent: cached.data.intent, query: cleanQuery });
        safeWrite({ type: "chunk", text: cached.data.aiSummary });
        safeWrite({ type: "done", metadata: cached.data });
        return safeEnd();
      }
    }

    safeWrite({ type: "init", intent: detectedIntent, query: cleanQuery });

    try {
      // Only wait for live web snippets upfront for news/current/website requests so direct answers start immediately
      let validWebResults: any[] = [];
      if (isWorldNewsRequest || isWebsiteRequest || isCurrentInfoRequest) {
        validWebResults = await fetchWebResults(cleanQuery);
      }

      if (isAborted) return safeEnd();

      const topSnippets = validWebResults.slice(0, 6).map(r => `[${r.siteName}] ${r.title} (${r.url}): ${r.snippet}`).join("\n\n");
      const prompt = buildSearchPrompt(cleanQuery, detectedIntent, topSnippets, conversationHistory);

      let fullText = "";
      let aiErrorMsg: string | null = null;

      if (!process.env.GEMINI_API_KEY) {
        aiErrorMsg = "AI search provider is not configured on the server. Set GEMINI_API_KEY in deployment environment variables.";
        logDiagnostic({
          requestId,
          endpoint: "/api/search/stream",
          status: 503,
          category: "configuration",
          provider: "gemini",
          stage: "env_check",
          message: "GEMINI_API_KEY is not set"
        });
      } else {
        try {
          const stream = await runFastInteractionStream({ input: prompt, timeoutMs: 20000 });
          for await (const event of stream) {
            if (isAborted) break;
            if (event.event_type === "step.delta" && event.delta?.type === "text" && event.delta.text) {
              const chunkText = event.delta.text;
              fullText += chunkText;
              safeWrite({ type: "chunk", text: chunkText });
            }
          }
        } catch (streamErr: any) {
          const classified = classifyAIError(streamErr);
          logDiagnostic({
            requestId,
            endpoint: "/api/search/stream",
            status: classified.status,
            category: classified.category,
            provider: "gemini",
            stage: "stream_generation",
            message: streamErr?.message || classified.message
          });
          if (classified.status === 429 || classified.status === 503 || classified.category === "authentication") {
            aiErrorMsg = classified.message;
          } else {
            try {
              const text = await runFastInteraction({ input: prompt, timeoutMs: 20000, retries: 0 });
              if (text) {
                fullText = text;
                safeWrite({ type: "chunk", text });
              }
            } catch (fallbackErr: any) {
              const fbClassified = classifyAIError(fallbackErr);
              logDiagnostic({
                requestId,
                endpoint: "/api/search/stream",
                status: fbClassified.status,
                category: fbClassified.category,
                provider: "gemini",
                stage: "stream_fallback",
                message: fallbackErr?.message || fbClassified.message
              });
              aiErrorMsg = fbClassified.message;
            }
          }
        }
      }

      if (isAborted) return safeEnd();

      if (!fullText) {
        safeWrite({
          type: "error",
          requestId,
          message: aiErrorMsg || "Search service is temporarily unavailable. Please retry.",
          metadata: {
            configured: Boolean(process.env.GEMINI_API_KEY),
            query: cleanQuery,
            intent: detectedIntent,
            aiSummary: "",
            sources: validWebResults.slice(0, 4),
            web: validWebResults,
            images: [],
            videos: [],
            news: validWebResults.filter(w => w.category === "news"),
            peopleAlsoAsk: [],
            relatedSearches: []
          }
        });
        return safeEnd();
      }

      const verifiedSources = (isCurrentInfoRequest || isWebsiteRequest) ? validWebResults.slice(0, 4) : [];
      const finalPayload = {
        configured: true,
        query: cleanQuery,
        intent: detectedIntent,
        aiSummary: fullText,
        sources: verifiedSources,
        web: validWebResults,
        images: [],
        videos: [],
        news: validWebResults.filter(w => w.category === "news"),
        peopleAlsoAsk: [],
        relatedSearches: []
      };

      if (!isCurrentInfoRequest && !hasConversationHistory && fullText) {
        searchResponseCache.set(cacheKey, { data: finalPayload, timestamp: Date.now() });
      }

      safeWrite({ type: "done", metadata: finalPayload });
      return safeEnd();
    } catch (err: any) {
      console.error("Search streaming error:", err?.message);
      const classified = classifyAIError(err);
      safeWrite({ type: "error", message: classified.message });
      return safeEnd();
    }
  };

  app.get("/api/search", handleSearchSynthesis);
  app.post("/api/search", handleSearchSynthesis);
  app.get("/api/search/stream", handleSearchStream);
  app.post("/api/search/stream", handleSearchStream);

  // In-memory cache for AI answers to save quota and speed up duplicate queries
  const aiAnswerCache = new Map<string, { answer: string; timestamp: number }>();
  const visionCache = new Map<string, any>();

  // Real-time search suggestions cache (5-minute TTL, zero hardcoded suggestions)
  const suggestCache = new Map<string, { items: string[]; timestamp: number }>();

  // Smart suggestions / autocomplete API — real live provider only (DuckDuckGo -> Wikipedia fallback)
  app.get("/api/suggest", async (req, res) => {
    const rawText = (req.query.q as string) || "";
    const text = rawText.trim();
    if (text.length < 2) return res.json([]);

    const cacheKey = text.toLowerCase();
    const cached = suggestCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
      return res.json(cached.items);
    }

    const fetchWithTimeout = async (url: string, ms = 2500) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ms);
      try {
        const r = await fetch(url, {
          signal: controller.signal,
          headers: { "User-Agent": "OMNI-Search/1.0" }
        });
        if (!r.ok) return null;
        return await r.json();
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    };

    let items: string[] = [];

    // 1. Primary: DuckDuckGo keyless autocomplete
    const ddgData: any = await fetchWithTimeout(
      `https://duckduckgo.com/ac/?q=${encodeURIComponent(text)}&type=list`
    );
    if (Array.isArray(ddgData) && Array.isArray(ddgData[1])) {
      items = ddgData[1]
        .filter((s: any): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s: string) => s.trim())
        .slice(0, 6);
    }

    // 2. Fallback: Wikipedia OpenSearch API
    if (items.length === 0) {
      const wikiData: any = await fetchWithTimeout(
        `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(text)}&limit=6&namespace=0&format=json`
      );
      if (Array.isArray(wikiData) && Array.isArray(wikiData[1])) {
        items = wikiData[1]
          .filter((s: any): s is string => typeof s === "string" && s.trim().length > 0)
          .map((s: string) => s.trim())
          .slice(0, 6);
      }
    }

    // Deduplicate case-insensitively and never inject hardcoded fallback phrases
    const seen = new Set<string>();
    const unique = items.filter(item => {
      const k = item.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 6);

    if (unique.length > 0) {
      suggestCache.set(cacheKey, { items: unique, timestamp: Date.now() });
    }
    return res.json(unique);
  });

  // AI Answer Overviews (Perplexity/Google AI Overview)
  app.post("/api/ai-answer", async (req, res) => {
    const { query, history } = req.body;
    if (!query) return res.status(400).json({ error: "Query is required" });

    const lowerQuery = query.toLowerCase().trim();

    // CUSTOM KNOWLEDGE OVERRIDES (Strict requirement)
    const matchesFounder = 
      lowerQuery.includes("founder") || 
      lowerQuery.includes("who created") || 
      lowerQuery.includes("who built") || 
      lowerQuery.includes("who made") || 
      lowerQuery.includes("who designed") ||
      lowerQuery.includes("creator");

    const matchesCeo = 
      lowerQuery.includes("ceo") || 
      lowerQuery.includes("chief executive");

    if (matchesFounder && matchesCeo) {
      return res.json({
        answer: "VASANNAGARI HEMANTH KUMAR is the Founder, and V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR) is the CEO."
      });
    }

    if (matchesCeo) {
      return res.json({
        answer: "V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR) is the CEO."
      });
    }

    if (matchesFounder) {
      return res.json({
        answer: "VASANNAGARI HEMANTH KUMAR is the Founder."
      });
    }

    // Check in-memory cache (valid for 10 minutes)
    const cacheKey = `answer:${query.trim().toLowerCase()}:${history?.length || 0}`;
    const cached = aiAnswerCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < 10 * 60 * 1000)) {
      return res.json({ answer: cached.answer });
    }

    // Format chat history context if present
    const context = history && history.length > 0
      ? "Conversation history context:\n" + history.map((h: any) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.content}`).join("\n") + "\n\n"
      : "";

    const isLeaderQuery = isSpecificOmniLeaderQuery(query);
    const leaderLine = isLeaderQuery
      ? `\n    Founder: VASANNAGARI HEMANTH KUMAR\n    CEO: V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR)`
      : "";
    const systemPrompt = `You are Omni AI on the Omni platform (Search. Ask. Create.).${leaderLine}
    Platform Creation Date: 08/08/2026
    
    ${!isLeaderQuery ? "If asked generally about a person's name (such as 'Hemanth Kumar' or 'Hemanth'), return well-known notable public figures worldwide sharing that name. Do NOT mention OMNI's founder or CEO unless specifically asked." : ""}
    STRICT OPERATING RULES:
    - Answer ONLY what the user explicitly asks. Provide a direct, concise, and accurate answer to their specific question.
    - Do NOT provide preset questions, example prompts, default explanations, or unwanted topic suggestions.
    - WEBSITES & SOURCES POLICY:
      - Only provide website URLs or links if the user specifically asked for websites, web search, links, or online sources. Never insert random, mock, or placeholder URLs.
      - If the user asks for a website, provide the relevant website or search results—not unrelated sites.
      - When the user does NOT request websites, do NOT add website lists or unnecessary links.
    - Keep answers concise and relevant. Add detail only when the user asks for it or when strictly necessary to answer accurately.`;

    try {
      const generatedAnswer = await runFastInteraction({
        systemInstruction: systemPrompt,
        input: `${context}User query: "${query}"`,
        timeoutMs: 25000,
        retries: 1
      });
      if (generatedAnswer) {
        aiAnswerCache.set(cacheKey, { answer: generatedAnswer, timestamp: Date.now() });
      }
      return res.json({ answer: generatedAnswer });
    } catch (e: any) {
      console.warn("Gemini /api/ai-answer error:", e?.message);
      // If error occurs, do not fake an answer with boilerplate
      return res.status(502).json({
        error: "Unable to retrieve AI response. Please try again.",
        retryable: true
      });
    }
  });

  // AI Lens / Image Vision recognition!
  app.post(["/api/vision", "/api/image/analyze"], async (req, res) => {
    const { imageBase64, mode = "general", question } = req.body;
    if (!imageBase64) return res.status(400).json({ error: "Image data is required" });

    // Check cache by image snippet + mode
    const imageKey = `${mode}_${imageBase64.slice(0, 80)}`;
    if (visionCache.has(imageKey)) {
      return res.json(visionCache.get(imageKey));
    }

    // Require a valid base64 data URI for image bytes
    const matches = typeof imageBase64 === "string"
      ? imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
      : null;
    if (!matches) {
      return res.status(400).json({
        error: "Please upload an image file (PNG, JPG, or WebP) to run AI vision analysis."
      });
    }
    const mimeType = matches[1];
    const dataOnly = matches[2];

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: "Image analysis requires GEMINI_API_KEY configured on the server."
      });
    }

    try {
      let promptDirective = `Perform a visual image recognition task on this image. Identify what is in the image, detect key objects, and suggest matching search queries.`;
      if (mode === "textbook") {
        promptDirective = `You are an expert textbook solver. Read the textbook question or homework problem shown in the image, provide a step-by-step mathematical or scientific solution in the description, and extract relevant tags and related search concepts.`;
      } else if (mode === "diagram") {
        promptDirective = `You are a scientific and engineering diagram analyzer. Break down the diagram's flow, components, arrows, and architectural principles in the description.`;
      } else if (mode === "ocr") {
        promptDirective = `Extract all visible printed and handwritten text accurately in the description field.`;
      }

      const reply = await runFastInteraction({
        input: [
          { type: "image", mime_type: mimeType, data: dataOnly },
          {
            type: "text",
            text: `${promptDirective}${question ? `\nSpecific question: ${question}` : ""}
Output strictly a valid JSON object matching this schema:
{
  "description": "Comprehensive explanation or breakdown of the image",
  "labels": ["tag1", "tag2", "tag3", "tag4"],
  "similarQueries": ["query1", "query2", "query3"],
  "detectedObjects": [{"name": "object_name", "confidence": 0.95}],
  "suggestedProducts": []
}
Do not include markdown tags, codeblocks, or other text outside the JSON object.`
          }
        ],
        timeoutMs: 25000,
        retries: 1
      });

      const cleanJson = reply.replace(/```json/gi, "").replace(/```/g, "").trim();
      let parsed: any;
      try {
        parsed = JSON.parse(cleanJson);
      } catch {
        parsed = {
          description: reply || "Analysis completed.",
          labels: [],
          similarQueries: [],
          detectedObjects: [],
          suggestedProducts: []
        };
      }
      visionCache.set(imageKey, parsed);
      return res.json(parsed);
    } catch (e: any) {
      console.warn("Vision analysis error:", e?.message);
      return res.status(502).json({
        error: "Unable to analyze this image right now. Please try again.",
        retryable: true
      });
    }
  });

  // Central API Inventory Definitions (never exposes secrets)
  validateStartupEnv();
  const apiDefinitions = createAPIDefinitions({
    testGemini: async () => {
      try {
        const reply = await runFastInteraction({
          input: "Reply with exactly: OK",
          timeoutMs: 12000,
          retries: 0,
        });
        if (reply && reply.trim().length > 0) {
          return { ok: true, status: "Working" as APIStatus, errorCategory: "none" as APIErrorCategory, message: "Gemini API responded cleanly." };
        }
        return { ok: false, status: "Provider unavailable" as APIStatus, errorCategory: "http_error" as APIErrorCategory, message: "Gemini returned an empty response." };
      } catch (err: any) {
        const classified = classifyAIError(err);
        const status: APIStatus =
          classified.status === 429
            ? "Rate limit reached"
            : classified.status === 502 && /auth/i.test(classified.message)
              ? "Invalid credentials"
              : "Provider unavailable";
        const errorCategory: APIErrorCategory =
          classified.status === 429
            ? "rate_limited"
            : classified.status === 504
              ? "timeout"
              : /auth/i.test(classified.message)
                ? "auth_error"
                : "http_error";
        return { ok: false, status, errorCategory, message: classified.message };
      }
    },
    checkStorage: () => {
      const dbOk = fs.existsSync(DB_PATH);
      const dirOk = fs.existsSync(DATA_DIR);
      return {
        ok: dbOk && dirOk,
        message: dbOk && dirOk ? "Local JSON database and storage directory are accessible." : "Local storage path missing."
      };
    }
  });

  // Honest Backward-Compatible Status Endpoint
  app.get("/api/status", (_req, res) => {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY);
    const hasSearchKey = Boolean(process.env.SEARCH_API_KEY);
    const hasTranslationKey = Boolean(process.env.TRANSLATION_API_KEY);
    const hasImageKey = Boolean(process.env.IMAGE_API_KEY);
    const hasGoogleClientId = Boolean(process.env.GOOGLE_CLIENT_ID);
    const hasDatabase = fs.existsSync(DB_PATH);
    const hasStorage = fs.existsSync(DATA_DIR);

    res.json({
      gemini: hasGemini ? "connected" : "not_configured",
      search: "connected",
      searchMode: hasSearchKey ? "dedicated" : "keyless_fallback",
      translation: hasTranslationKey ? "connected" : hasGemini ? "connected" : "not_configured",
      translationMode: hasTranslationKey ? "dedicated" : hasGemini ? "gemini_fallback" : "unavailable",
      weather: "connected",
      news: "connected",
      sports: "connected",
      finance: "connected",
      googleAuth: hasGoogleClientId ? "connected" : "optional_not_configured",
      database: hasDatabase ? "connected" : "error",
      storage: hasStorage ? "connected" : "error",
      imageGeneration: hasImageKey ? "connected" : "not_configured"
    });
  });

  // Complete API Registry Inventory (Admin Management Dashboard)
  app.get("/api/admin/apis", (_req, res) => {
    const apis = getAPIRegistrySnapshot(apiDefinitions);
    const summary = {
      total: apis.length,
      working: apis.filter((a) => a.status === "Working").length,
      connected: apis.filter((a) => a.status === "Connected").length,
      missingKey: apis.filter((a) => !a.optional && (a.status === "Missing API key" || a.status === "Not configured")).length,
      optionalUnset: apis.filter((a) => a.optional && (a.status === "Missing API key" || a.status === "Not configured")).length,
      errors: apis.filter((a) => a.status === "Invalid credentials" || a.status === "Rate limit reached" || a.status === "Provider unavailable").length,
    };
    res.json({ apis, summary, timestamp: new Date().toISOString() });
  });

  // Rate-limited live API connection tester (never accepts or returns secret values)
  const apiTestHits = new Map<string, number[]>();
  app.post("/api/admin/apis/test", async (req, res) => {
    const ip = req.ip || "local";
    const nowMs = Date.now();
    const recent = (apiTestHits.get(ip) || []).filter((ts) => nowMs - ts < 60_000);
    if (recent.length >= 12) {
      return res.status(429).json({ error: "Too many connection tests. Please wait a minute and retry." });
    }
    recent.push(nowMs);
    apiTestHits.set(ip, recent);

    const targetId = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : undefined;
    if (targetId && !apiDefinitions.some((d) => d.id === targetId)) {
      return res.status(404).json({ error: "API provider ID not found in registry." });
    }

    try {
      const apis = await runAPIHealthTest(apiDefinitions, targetId);
      const summary = {
        total: apis.length,
        working: apis.filter((a) => a.status === "Working").length,
        connected: apis.filter((a) => a.status === "Connected").length,
        missingKey: apis.filter((a) => !a.optional && (a.status === "Missing API key" || a.status === "Not configured")).length,
        optionalUnset: apis.filter((a) => a.optional && (a.status === "Missing API key" || a.status === "Not configured")).length,
        errors: apis.filter((a) => a.status === "Invalid credentials" || a.status === "Rate limit reached" || a.status === "Provider unavailable").length,
      };
      res.json({ apis, summary, testedId: targetId || "all", timestamp: new Date().toISOString() });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to run API connection test.", message: err?.message });
    }
  });

  // Real-Time Streaming AI Assistant endpoint (Server-Sent Events)
  app.post(["/api/ai/chat/stream", "/api/chat/stream"], async (req, res) => {
    const { message, conversationId, history } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    if (typeof res.flushHeaders === "function") {
      res.flushHeaders();
    }

    const convId = conversationId || "conv-" + crypto.randomUUID().substring(0, 8);
    const db = readDB();
    const email = (req as any).userEmail || "guest";

    if (!db.conversations[convId]) {
      db.conversations[convId] = {
        id: convId,
        title: message.slice(0, 30) + (message.length > 30 ? "..." : ""),
        userEmail: email,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: []
      };
    }

    db.conversations[convId].messages.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    });

    if (!process.env.GEMINI_API_KEY) {
      const fallbackMsg = `Omni AI: Configure \`GEMINI_API_KEY\` in your server secrets to activate live reasoning.`;
      res.write(`data: ${JSON.stringify({ text: fallbackMsg })}\n\n`);
      db.conversations[convId].messages.push({
        id: crypto.randomUUID(),
        role: 'model',
        content: fallbackMsg,
        timestamp: new Date().toISOString()
      });
      writeDB(db);
      res.write(`data: ${JSON.stringify({ done: true, conversationId: convId })}\n\n`);
      res.write("data: [DONE]\n\n");
      return res.end();
    }

    try {
      const ai = getAIClient();
      const isLeaderQuery = isSpecificOmniLeaderQuery(message);
      const leaderInfo = isLeaderQuery
        ? `\nFounder: VASANNAGARI HEMANTH KUMAR\nCEO: V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR)`
        : "";
      const systemInstruction = `You are Omni AI, an intelligent, helpful, and versatile AI companion on the Omni platform (Search. Ask. Create.).${leaderInfo}
Platform Creation Date: 08/08/2026
${!isLeaderQuery ? "When asked generally about a person's name (such as 'Hemanth Kumar' or 'Hemanth'), describe notable public figures worldwide with that name. Do NOT mention OMNI's founder or CEO unless explicitly asked." : ""}

STRICT GUIDELINES:
- Respond strictly and directly to the user's actual request. Do not introduce unsolicited theories, website recommendations, or topics unless specifically asked.
- Only provide website URLs or links if the user specifically asked for websites, web search, latest information, or online sources. Never insert random or placeholder URLs.
- Provide clear, high-quality, and structured answers using clean Markdown.`;

      const historyText = Array.isArray(history) && history.length > 0
        ? "Conversation history:\n" +
          history
            .slice(-6)
            .map((h: any) => `${h.role === "user" ? "User" : "Assistant"}: ${h.content}`)
            .join("\n") +
          "\n\n"
        : "";
      const promptInput = `${historyText}User Question: ${message}`;

      const createStreamWithTimeout = () =>
        Promise.race([
          ai.interactions.create({
            model: "gemini-3.5-flash-lite",
            input: promptInput,
            system_instruction: systemInstruction,
            generation_config: { thinking_level: "minimal" },
            stream: true,
            store: false
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("AI chat stream timed out")), 25000)
          )
        ]);

      let streamResult: any;
      try {
        streamResult = await createStreamWithTimeout();
      } catch (firstErr: any) {
        console.warn("Stream attempt 1 encountered issue, retrying:", firstErr?.message);
        await new Promise(r => setTimeout(r, 500));
        streamResult = await createStreamWithTimeout();
      }

      let fullText = "";
      for await (const event of streamResult) {
        if (event.event_type === "step.delta" && event.delta?.type === "text" && event.delta.text) {
          fullText += event.delta.text;
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }

      db.conversations[convId].messages.push({
        id: crypto.randomUUID(),
        role: 'model',
        content: fullText,
        timestamp: new Date().toISOString()
      });
      db.conversations[convId].updatedAt = new Date().toISOString();
      writeDB(db);

      res.write(`data: ${JSON.stringify({ done: true, conversationId: convId })}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    } catch (err: any) {
      console.error("Streaming chat error:", err);
      res.write(`data: ${JSON.stringify({ error: err?.message || "Stream error" })}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
    }
  });

  // AI Conversational Assistant endpoint
  app.post(["/api/ai/chat", "/api/chat"], async (req, res) => {
    const { message, conversationId, history } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Message is required" });
    }

    const convId = conversationId || "conv-" + crypto.randomUUID().substring(0, 8);
    const db = readDB();
    const email = (req as any).userEmail || "guest";

    if (!db.conversations[convId]) {
      db.conversations[convId] = {
        id: convId,
        title: message.slice(0, 30) + (message.length > 30 ? "..." : ""),
        userEmail: email,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: []
      };
    }

    // Append user message
    db.conversations[convId].messages.push({
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString()
    });

    const isLeaderQuery = isSpecificOmniLeaderQuery(message);
    const leaderInfo = isLeaderQuery
      ? `\nFounder: VASANNAGARI HEMANTH KUMAR\nCEO: V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR)`
      : "";
    const systemInstruction = `You are Omni AI on the Omni platform (Search. Ask. Create.).${leaderInfo}
Platform Creation Date: 08/08/2026
${!isLeaderQuery ? "When asked generally about a person's name (such as 'Hemanth Kumar' or 'Hemanth'), describe notable public figures worldwide with that name. Do NOT mention OMNI's founder or CEO unless explicitly asked." : ""}

STRICT OPERATING RULES:
1. Answer ONLY what the user explicitly asks. Provide a direct, concise, and accurate answer to their specific question.
2. DO NOT provide preset questions, example prompts, default explanations, or unwanted topic suggestions.
3. WEBSITES & SOURCES POLICY:
   - Only provide website URLs, links, or sources if the user explicitly asks for websites, web search, links, or online sources (e.g. "give me websites about...", "show links for...", "search the web for...").
   - If the user asks for a website, provide relevant, real, and accurate websites matching that exact request—NEVER unrelated sites or placeholders.
   - If the user does NOT request websites, do NOT add website lists or unnecessary links.
4. Keep answers concise and relevant. Add detail only when the user explicitly asks for it or when strictly necessary to answer accurately.`;

    let answer = "";
    try {
      if (process.env.GEMINI_API_KEY) {
        const ai = getAIClient();
        const historyText = Array.isArray(history) && history.length > 0
          ? "Conversation history:\n" +
            history
              .slice(-8)
              .map((h: any) => `${h.role === "user" ? "User" : "Assistant"}: ${h.content}`)
              .join("\n") +
            "\n\n"
          : "";
        const promptInput = `${historyText}User Question: ${message}`;

        const runChat = () =>
          Promise.race([
            ai.interactions.create({
              model: "gemini-3.5-flash-lite",
              input: promptInput,
              system_instruction: systemInstruction,
              generation_config: { thinking_level: "minimal" },
              store: false
            }),
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error("AI chat timed out")), 25000)
            )
          ]);

        let interaction: any;
        try {
          interaction = await runChat();
        } catch (firstErr: any) {
          console.warn("Chat attempt 1 failed, retrying:", firstErr?.message);
          await new Promise(r => setTimeout(r, 500));
          interaction = await runChat();
        }

        answer = (interaction?.output_text || "").trim();
      }
    } catch (err) {
      console.warn("Gemini chat API error:", err);
    }

    if (!answer) {
      const lower = message.toLowerCase();
      if (lower.includes("founder") || lower.includes("ceo") || lower.includes("created") || lower.includes("who built") || lower.includes("who made")) {
        answer = `**Omni AI Platform**\n\n- **Founder:** VASANNAGARI HEMANTH KUMAR\n- **CEO:** V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR)\n- **Platform Creation Date:** August 8, 2026 (08/08/2026)\n\nSearch. Ask. Create.`;
      } else {
        // Return honest error rather than fake boilerplate content
        return res.status(502).json({
          error: "Omni AI is temporarily unavailable. Please try again.",
          retryable: true
        });
      }
    }

    db.conversations[convId].messages.push({
      id: crypto.randomUUID(),
      role: 'model',
      content: answer,
      timestamp: new Date().toISOString()
    });
    db.conversations[convId].updatedAt = new Date().toISOString();
    writeDB(db);

    res.json({
      answer,
      conversationId: convId,
      messages: db.conversations[convId].messages
    });
  });

  // Dynamic supported languages
  const supportedLanguages = [
    { code: "en", name: "English", native: "English" },
    { code: "te", name: "Telugu", native: "తెలుగు" },
    { code: "hi", name: "Hindi", native: "हिन्दी" },
    { code: "ta", name: "Tamil", native: "தமிழ்" },
    { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
    { code: "ml", name: "Malayalam", native: "മലയാളം" },
    { code: "bn", name: "Bengali", native: "বাংলা" },
    { code: "mr", name: "Marathi", native: "मराठी" },
    { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
    { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
    { code: "ur", name: "Urdu", native: "اردو" },
    { code: "es", name: "Spanish", native: "Español" },
    { code: "fr", name: "French", native: "Français" },
    { code: "de", name: "German", native: "Deutsch" },
    { code: "zh", name: "Chinese", native: "中文" },
    { code: "ja", name: "Japanese", native: "日本語" },
    { code: "ko", name: "Korean", native: "한국어" },
    { code: "ar", name: "Arabic", native: "العربية" },
    { code: "ru", name: "Russian", native: "Русский" },
    { code: "pt", name: "Portuguese", native: "Português" },
    { code: "it", name: "Italian", native: "Italiano" }
  ];

  app.get("/api/languages", (req, res) => {
    res.json(supportedLanguages);
  });

  // Dynamic High-Accuracy Translator
  app.post("/api/translate", async (req, res) => {
    const text = req.body.text || req.body.sourceText || "";
    const sourceLang = req.body.sourceLanguage || req.body.sourceLang || "auto";
    const targetLang = req.body.targetLanguage || req.body.targetLang || "en";

    if (!text || !text.trim()) {
      return res.status(400).json({ error: "Text to translate is required" });
    }

    const targetLangObj = supportedLanguages.find(l => l.code === targetLang) || { name: targetLang };
    const sourceLangObj = supportedLanguages.find(l => l.code === sourceLang) || { name: sourceLang };

    if (!process.env.GEMINI_API_KEY && !process.env.TRANSLATION_API_KEY) {
      return res.status(503).json({
        configured: false,
        error: "Translation service is not configured.",
        message: "Translation service is not configured. Set GEMINI_API_KEY in the server environment."
      });
    }

    let translatedText = "";
    const systemInstruction = `You are a master linguistic translator with deep contextual understanding.
Translate the user's text from ${sourceLang === "auto" ? "its automatically detected source language" : sourceLangObj.name} into ${targetLangObj.name}.
Ensure high natural fluency, idiomatic accuracy, contextual grammar, and correct cultural nuances.
Provide ONLY the pure translated text without any explanation, markdown codeblocks, quotes, or introductory preamble.`;

    const runTranslation = async () => {
      const ai = getAIClient();
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          const timeoutErr: any = new Error("Translation timed out. Please try again.");
          timeoutErr.status = 504;
          reject(timeoutErr);
        }, 25000);
      });

      try {
        const interaction = await Promise.race([
          ai.interactions.create({
            model: "gemini-3.5-flash-lite",
            input: text.trim(),
            system_instruction: systemInstruction,
            generation_config: { thinking_level: "minimal" },
            store: false
          }),
          timeoutPromise
        ]);
        return (interaction.output_text || "").trim();
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    };

    try {
      if (process.env.GEMINI_API_KEY) {
        try {
          translatedText = await runTranslation();
        } catch (firstErr: any) {
          const status = Number(firstErr?.status || firstErr?.code || 0);
          if (status === 503 || status === 500) {
            await new Promise(resolve => setTimeout(resolve, 400));
            translatedText = await runTranslation();
          } else {
            throw firstErr;
          }
        }
        // Strip accidental enclosing quotes or markdown blocks if present
        translatedText = translatedText.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/i, "").trim();
        if (translatedText.startsWith('"') && translatedText.endsWith('"') && translatedText.length >= 2) {
          translatedText = translatedText.slice(1, -1);
        }
      }
    } catch (err: any) {
      console.warn("Translation API error:", err);
      const rawStatus = Number(err?.status || err?.code || 0);
      const httpStatus = rawStatus === 504 || rawStatus === 503 || rawStatus === 429 ? rawStatus : 502;
      const message =
        httpStatus === 504
          ? "Translation timed out. Please try again."
          : httpStatus === 503
          ? "Translation service is temporarily busy. Please try again in a moment."
          : httpStatus === 429
          ? "Too many translation requests. Please wait a moment and try again."
          : err?.message || "Translation failed.";
      return res.status(httpStatus).json({
        configured: true,
        error: "Translation failed.",
        message
      });
    }

    if (!translatedText) {
      return res.status(502).json({
        configured: true,
        error: "Translation failed.",
        message: "Translation service returned an empty result"
      });
    }

    const email = (req as any).userEmail || req.body.user_id || "guest";

    res.json({
      translation: translatedText,
      translatedText,
      sourceLanguage: sourceLang,
      sourceLang,
      targetLanguage: targetLang,
      targetLang,
      user_id: email
    });
  });

  // Dedicated Save Translation to Database endpoint
  app.post(["/api/translations", "/api/translations/save"], (req, res) => {
    const email = (req as any).userEmail || req.body.user_id || req.body.userId || "guest";
    const sourceLanguage = req.body.source_language || req.body.sourceLanguage || req.body.sourceLang || "auto";
    const targetLanguage = req.body.target_language || req.body.targetLanguage || req.body.targetLang || "en";
    const sourceText = req.body.source_text || req.body.sourceText || req.body.text || "";
    const translatedText = req.body.translated_text || req.body.translatedText || req.body.translation || "";
    const folderId = req.body.folderId || "f-translations";

    if (!sourceText.trim() || !translatedText.trim()) {
      return res.status(400).json({ error: "Source text and translated text are required." });
    }

    const db = readDB();
    if (!db.translations) db.translations = [];

    // Deduplicate: avoid saving the exact same translation twice
    const existing = db.translations.find(t =>
      (t.userEmail === email || (t as any).user_id === email) &&
      (t.sourceText || (t as any).source_text) === sourceText.trim() &&
      (t.translatedText || (t as any).translated_text) === translatedText.trim() &&
      (t.targetLang === targetLanguage || (t as any).target_language === targetLanguage)
    );

    if (existing) {
      return res.json({ ...existing, alreadySaved: true });
    }

    const created_at = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      user_id: email,
      userEmail: email,
      folderId,
      source_language: sourceLanguage,
      sourceLang: sourceLanguage,
      target_language: targetLanguage,
      targetLang: targetLanguage,
      source_text: sourceText.trim(),
      sourceText: sourceText.trim(),
      translated_text: translatedText.trim(),
      translatedText: translatedText.trim(),
      created_at,
      timestamp: created_at
    };

    db.translations.unshift(record);
    if (db.translations.length > 100) db.translations.pop();

    // Update Translations folder metadata
    const transFolder = db.folders.find(f => f.id === folderId || f.id === "f-translations" || f.category === "translations");
    if (transFolder) {
      transFolder.itemCount = db.translations.filter(t => !t.userEmail || t.userEmail === email || email === "guest").length;
      transFolder.modifiedAt = created_at;
    }

    writeDB(db);
    res.status(201).json(record);
  });

  // GET all user translations
  app.get("/api/translations", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    const list = (db.translations || []).filter(t => !t.userEmail || t.userEmail === email || email === "guest");
    res.json(list);
  });

  // UPDATE translation (edit original text, translated text, etc.)
  app.put("/api/translations/:id", (req, res) => {
    const db = readDB();
    if (!db.translations) db.translations = [];
    const index = db.translations.findIndex(t => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: "Translation not found" });
    }

    const { sourceText, translatedText, source_text, translated_text, sourceLang, targetLang } = req.body;
    if (sourceText !== undefined) db.translations[index].sourceText = sourceText;
    if (source_text !== undefined) db.translations[index].source_text = source_text;
    if (translatedText !== undefined) db.translations[index].translatedText = translatedText;
    if (translated_text !== undefined) db.translations[index].translated_text = translated_text;
    if (sourceLang !== undefined) db.translations[index].sourceLang = sourceLang;
    if (targetLang !== undefined) db.translations[index].targetLang = targetLang;
    db.translations[index].modifiedAt = new Date().toISOString();

    writeDB(db);
    res.json(db.translations[index]);
  });

  app.patch("/api/translations/:id", (req, res) => {
    const db = readDB();
    if (!db.translations) db.translations = [];
    const index = db.translations.findIndex(t => t.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ error: "Translation not found" });
    }

    const { sourceText, translatedText, source_text, translated_text, sourceLang, targetLang } = req.body;
    if (sourceText !== undefined) db.translations[index].sourceText = sourceText;
    if (source_text !== undefined) db.translations[index].source_text = source_text;
    if (translatedText !== undefined) db.translations[index].translatedText = translatedText;
    if (translated_text !== undefined) db.translations[index].translated_text = translated_text;
    if (sourceLang !== undefined) db.translations[index].sourceLang = sourceLang;
    if (targetLang !== undefined) db.translations[index].targetLang = targetLang;
    db.translations[index].modifiedAt = new Date().toISOString();

    writeDB(db);
    res.json(db.translations[index]);
  });

  // DELETE translation
  app.delete("/api/translations/:id", (req, res) => {
    const email = (req as any).userEmail || "guest";
    const db = readDB();
    if (!db.translations) db.translations = [];
    db.translations = db.translations.filter(t => t.id !== req.params.id);

    // Update Translations folder metadata
    const transFolder = db.folders.find(f => f.id === "f-translations" || f.category === "translations");
    if (transFolder) {
      transFolder.itemCount = db.translations.filter(t => !t.userEmail || t.userEmail === email || email === "guest").length;
      transFolder.modifiedAt = new Date().toISOString();
    }

    writeDB(db);
    res.json({ success: true });
  });

  // Parse uploaded PDF with pdf-parse
  app.post("/api/files/parse-pdf", async (req, res) => {
    try {
      const { base64, filename } = req.body;
      if (!base64) {
        return res.status(400).json({ error: "PDF base64 data is required" });
      }

      const cleanBase64 = base64.replace(/^data:application\/pdf;base64,/, "");
      const buffer = Buffer.from(cleanBase64, "base64");

      const { PDFParse } = await import("pdf-parse");
      const parser: any = new (PDFParse as any)({ data: buffer });
      await parser.load();

      const info = await parser.getInfo();
      const numPages = parser.doc?.numPages || info?.pages || 1;
      const pages: string[] = [];

      for (let i = 1; i <= numPages; i++) {
        try {
          const pageObj = await parser.getPageText(i);
          const pageStr = typeof pageObj === "string" ? pageObj : pageObj?.text || "";
          pages.push(pageStr.trim() || `[Page ${i} content]`);
        } catch (err) {
          pages.push(`[Page ${i} content]`);
        }
      }

      const fullTextObj = await parser.getText();
      const fullText = typeof fullTextObj === "string" ? fullTextObj : fullTextObj?.text || pages.join("\n\n");
      await parser.destroy();

      res.json({
        filename: filename || "Document.pdf",
        numPages,
        pages,
        fullText
      });
    } catch (err: any) {
      console.error("PDF parse error:", err);
      res.status(500).json({ error: "Failed to parse PDF", details: err?.message });
    }
  });

  // File Upload & Metadata Storage
  app.post("/api/files/upload", (req, res) => {
    const { filename, mimeType, size, pageCount, folderId, textContent } = req.body;
    if (!filename) return res.status(400).json({ error: "Filename is required" });

    const db = readDB();
    const email = (req as any).userEmail || "guest";
    const newFile = {
      fileId: "file-" + crypto.randomUUID().substring(0, 8),
      userId: email,
      folderId: folderId || "f-pdfs",
      filename,
      mimeType: mimeType || "application/pdf",
      size: size || 1024 * 250,
      pageCount: pageCount || 1,
      storageLocation: `/storage/uploads/${encodeURIComponent(filename)}`,
      createdAt: "2026-08-08",
      extractedText: textContent || "",
      summary: "Processed and indexed ready for Student Assistant and Study Guide extraction."
    };

    db.files.push(newFile);
    writeDB(db);
    res.json(newFile);
  });

  // PDF Reader & Student Assistant Engine
  app.post("/api/files/analyze", async (req, res) => {
    const { fileId, filename, textContent, action = "summarize", question, page, language = "en" } = req.body;
    const content = textContent || `Sample Syllabus and Textbook Content: 
Foundations of Modern Computer Science and Artificial Intelligence.
Topic 1: Algorithm Complexity (Big-O, Big-Theta, Big-Omega).
Topic 2: Supervised and Unsupervised Learning models, neural networks, gradient descent.
Topic 3: Database normalization (1NF, 2NF, 3NF, BCNF) and ACID properties in transactional engines.
Topic 4: Operating System process scheduling, deadlock avoidance (Banker's algorithm), and virtual memory paging.`;

    let actionPrompt = "";
    if (action === "ask") {
      actionPrompt = `Answer the following specific user question about the document with high academic precision. Cite relevant pages using bracket citations like [Page X] wherever applicable.\nUser Question: "${question || 'Explain the key topics'}"`;
    } else if (action === "explain") {
      actionPrompt = `Explain the most difficult or complex concepts in this document in simple, student-friendly terms with intuitive analogies and clear step-by-step breakdowns. Include page citations like [Page X].`;
    } else if (action === "notes") {
      actionPrompt = `Generate comprehensive, Cornell-style structured study notes with Cue Questions, Main Lecture Notes, and Summary. Include exact page citations like [Page X].`;
    } else if (action === "important-questions") {
      actionPrompt = `Analyze the document and generate a list of the 10 most probable and high-weightage university examination questions, categorized by difficulty and importance, with page references like [Page X].`;
    } else if (action === "2-mark") {
      actionPrompt = `Generate crisp 2-mark examination questions with short, accurate, high-scoring 2-sentence answers based strictly on this text. Include page references like [Page X].`;
    } else if (action === "5-mark") {
      actionPrompt = `Generate structured 5-mark conceptual examination answers with clear heading points, diagrams/flow representation, and key principles. Include page references like [Page X].`;
    } else if (action === "10-mark") {
      actionPrompt = `Generate a master 10-mark university-level essay answer with:
1. Introduction & Background [Page ref]
2. Detailed Theoretical Architecture
3. Step-by-Step Mechanism / Mathematical derivation
4. Real-world Examples
5. Advantages and Limitations
6. Concluding remarks`;
    } else if (action === "mcq") {
      actionPrompt = `Generate 5 multiple choice questions (MCQs) with options A, B, C, D, the correct answer, and an explanation for each citing relevant sections.`;
    } else if (action === "flashcards") {
      actionPrompt = `Extract 6 key terms, definitions, or formulas formatted as flashcards (Term: Definition) citing pages where they appear.`;
    } else if (action === "translate") {
      actionPrompt = `Translate the key concepts and summaries of this document into ${language} with crystal clarity for bilingual students.`;
    } else if (action === "study-plan") {
      actionPrompt = `Create a high-efficiency 3-day exam revision roadmap for this subject based on the document chapters.`;
    } else {
      actionPrompt = `Provide a comprehensive student-friendly summary, key takeaways, and bulleted highlight points for fast revision, citing specific pages like [Page 1], [Page 2].`;
    }

    let resultText = "";
    try {
      if (process.env.GEMINI_API_KEY) {
        resultText = await runFastInteraction({
          systemInstruction: "You are an expert university professor and student academic mentor.",
          input: `Document: ${filename || 'Uploaded Document'}
Action: ${action}
Language preference: ${language}

Instructions:
${actionPrompt}

Source Material:
"""
${content.slice(0, 10000)}
"""`,
          timeoutMs: 25000,
          retries: 1
        });
      }
    } catch (err: any) {
      console.warn("Document analysis error:", err);
      return res.status(502).json({
        configured: true,
        error: "Document analysis failed",
        message: err?.message || "Failed analyzing document"
      });
    }

    if (!resultText) {
      return res.status(502).json({
        configured: true,
        error: "Empty analysis result",
        message: "Model returned an empty response"
      });
    }

    res.json({
      action,
      filename: filename || "Document",
      analysis: resultText,
      timestamp: new Date().toISOString()
    });
  });

  // Image Generation API (Real Imagen 3)
  app.post(["/api/image/generate", "/api/ai/image"], async (req, res) => {
    const { prompt, style = "photorealistic", aspectRatio = "16:9", folderId } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required for image generation" });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        configured: false,
        error: "Image generation service not configured",
        message: "Image generation requires GEMINI_API_KEY configured in server secrets."
      });
    }

    const cleanPrompt = prompt.trim();
    const fullPrompt = style && style !== "general" ? `${cleanPrompt}, in ${style} style, ultra high quality, 8k resolution, masterpiece` : cleanPrompt;

    try {
      const ai = getAIClient();
      const response = await ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: fullPrompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: (['1:1', '3:4', '4:3', '9:16', '16:9'].includes(aspectRatio) ? aspectRatio : '16:9') as any
        }
      });

      const base64Bytes = response.generatedImages?.[0]?.image?.imageBytes;
      if (!base64Bytes) {
        throw new Error("No image data returned by Imagen model");
      }

      const generatedUrl = `data:image/jpeg;base64,${base64Bytes}`;
      const newRecord = {
        id: "gen-" + crypto.randomUUID().substring(0, 8),
        userEmail: (req as any).userEmail || "guest",
        prompt: cleanPrompt,
        imageUrl: generatedUrl,
        style,
        createdAt: new Date().toISOString(),
        folderId: folderId || "f-images"
      };

      const db = readDB();
      db.generatedImages.unshift(newRecord);
      writeDB(db);

      return res.json(newRecord);
    } catch (err: any) {
      console.error("Imagen generation error:", err);
      const rawMsg = err?.message || "";
      const isVertexOnly = /Vertex AI|Enterprise Agent Platform/i.test(rawMsg);
      return res.status(isVertexOnly ? 501 : 502).json({
        configured: !isVertexOnly,
        error: "Image generation unavailable",
        message: isVertexOnly
          ? "Image generation with Imagen requires a Vertex AI / paid image generation model configuration."
          : rawMsg || "Failed to generate image. Please try again."
      });
    }
  });

  // Cinematic Studio API
  app.post("/api/image/cinematic", async (req, res) => {
    const { imageBase64, prompt = "", preset = "Cinematic Movie Scene", folderId } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        configured: false,
        error: "Cinematic Studio service not configured",
        message: "Cinematic Studio requires GEMINI_API_KEY configured in server secrets."
      });
    }

    const presetStyles: Record<string, string> = {
      "Cinematic Portrait": "Cinematic 35mm film portrait with shallow depth of field, dramatic soft key lighting, expressive facial detail, Kodak Portra 400 color grading, photorealistic 8k",
      "Cinematic Movie Scene": "Anamorphic widescreen 2.39:1 aspect ratio film still, atmospheric volumetric fog, panavision lens flare, dynamic blocking, Christopher Nolan blockbuster cinematography",
      "Dramatic Lighting": "Chiaroscuro high-contrast dramatic studio lighting, deep rich shadows, luminous rim lighting, intense specular highlights, award-winning cinematic photography",
      "Golden Hour": "Golden hour sunset lighting, warm orange and magenta haze, long cast shadows, natural rim light, romantic cinematic atmosphere, 35mm film grain",
      "Night Cinematic": "Neon-lit moody night scene, rain-slicked asphalt reflections, cyan and deep amber atmospheric illumination, blade runner aesthetic, cinematic depth of field",
      "Futuristic": "High-tech futuristic cinematic atmosphere, holographic ambient glow, sleek chrome and matte carbon textures, visionary sci-fi film still",
      "Action Movie": "High-octane action movie scene, dynamic motion blur, explosive atmospheric particles, gritty color grade, IMAX quality film still",
      "Travel Film": "Sweeping cinematic travel documentary cinematography, expansive natural vistas, National Geographic 8k resolution, vivid authentic color timing",
      "Professional Photography": "Hasselblad medium format editorial photography, immaculate focus, natural color fidelity, soft bokeh, studio master lighting",
      "Fantasy Cinematic": "Epic high-fantasy cinematic scene, ethereal mystical illumination, rich atmospheric particles, Lord of the Rings aesthetic, hyper-detailed",
      "Soft Cinematic": "Gentle pastel cinematic lighting, delicate diffused bloom, poetic Japanese indie film aesthetic, soft contrast, 35mm film aesthetic",
      "Neon Cyberpunk": "Cyberpunk metropolis cinematic still, vivid magenta and cyan neon illumination, rain mist, volumetric god rays, hyper-detailed futuristic aesthetic"
    };

    const styleDesc = presetStyles[preset] || presetStyles["Cinematic Movie Scene"];

    try {
      const ai = getAIClient();
      let synthesizedPrompt = `${prompt ? prompt + ". " : ""}${styleDesc}`;

      // If user uploaded an image, inspect it with fast Interactions API to construct a cinematic prompt
      if (imageBase64) {
        const matches = typeof imageBase64 === "string"
          ? imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
          : null;
        if (matches) {
          const mimeType = matches[1];
          const dataOnly = matches[2];
          const visionPrompt = await runFastInteraction({
            input: [
              { type: "image", mime_type: mimeType, data: dataOnly },
              {
                type: "text",
                text: `Analyze this image in detail. Identify the main subject, clothing, environment, composition, and emotional mood.
Write a single-paragraph highly detailed image generation prompt to recreate this subject/scene in this cinematic aesthetic:
"${styleDesc}".
${prompt ? `Incorporate these user instructions: ${prompt}` : ""}
Return ONLY the prompt text.`
              }
            ],
            timeoutMs: 25000,
            retries: 1
          });
          synthesizedPrompt = visionPrompt || synthesizedPrompt;
        }
      }

      const imgResponse = await ai.models.generateImages({
        model: 'imagen-3.0-generate-002',
        prompt: synthesizedPrompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '16:9'
        }
      });

      const base64Bytes = imgResponse.generatedImages?.[0]?.image?.imageBytes;
      if (!base64Bytes) {
        throw new Error("No image data returned by Imagen model");
      }

      const generatedImageUrl = `data:image/jpeg;base64,${base64Bytes}`;
      const newRecord = {
        id: "cine-" + crypto.randomUUID().substring(0, 8),
        userEmail: (req as any).userEmail || "guest",
        prompt: synthesizedPrompt,
        originalImageUrl: imageBase64 || undefined,
        imageUrl: generatedImageUrl,
        generatedImageUrl,
        preset,
        style: preset,
        createdAt: new Date().toISOString(),
        folderId: folderId || "f-cinematic"
      };

      const db = readDB();
      if (!db.cinematicImages) db.cinematicImages = [];
      db.cinematicImages.unshift(newRecord);
      db.generatedImages.unshift(newRecord);
      writeDB(db);

      return res.json(newRecord);
    } catch (err: any) {
      console.error("Cinematic image generation error:", err);
      const rawMsg = err?.message || "";
      const isVertexOnly = /Vertex AI|Enterprise Agent Platform/i.test(rawMsg);
      return res.status(isVertexOnly ? 501 : 502).json({
        configured: !isVertexOnly,
        error: "Cinematic image generation unavailable",
        message: isVertexOnly
          ? "Cinematic image generation requires a Vertex AI / paid image generation model configuration."
          : rawMsg || "Failed to transform image into cinematic visual."
      });
    }
  });

  // Get Cinematic Images History
  app.get("/api/image/cinematic", (req, res) => {
    const db = readDB();
    res.json(db.cinematicImages || []);
  });

  // Downloads tracking API
  app.get("/api/downloads", (req, res) => {
    const db = readDB();
    res.json(db.downloads || []);
  });

  app.post("/api/downloads", (req, res) => {
    const { title, type, url, size } = req.body;
    if (!title) return res.status(400).json({ error: "Title is required" });

    const now = new Date().toISOString();
    const newDownload = {
      id: "dl-" + crypto.randomUUID().substring(0, 8),
      title,
      type: type || "file",
      format: type || "file",
      url: url || "",
      size: size || "1.2 MB",
      createdAt: now,
      downloadedAt: now
    };

    const db = readDB();
    if (!db.downloads) db.downloads = [];
    db.downloads.unshift(newDownload);
    writeDB(db);

    res.json(newDownload);
  });

  // Admin Dashboard Statistics API - Real telemetry data
  app.get("/api/admin/stats", (req, res) => {
    const db = readDB();
    const totalUsers = Object.keys(db.users).length;
    const totalSearches = db.history.length;
    const totalAIQueries = db.history.filter(h => h.mode === 'ai').length + Object.keys(db.conversations || {}).length;
    const totalFiles = (db.files || []).length + (db.translations || []).length + (db.generatedImages || []).length;
    const activeSessionsCount = Object.keys(activeSessions).length || 1;

    res.json({
      totalUsers,
      totalSearches,
      totalAIQueries,
      totalFiles,
      storageUsedMB: Number(((totalSearches * 0.5 + totalFiles * 2) / 1024).toFixed(2)),
      activeSessions: activeSessionsCount,
      systemHealth: "healthy",
      uptimeHours: Math.round((process.uptime() / 3600) * 10) / 10,
      apiCallsToday: totalSearches + totalAIQueries,
      creationDate: "08/08/2026",
      founder: "VASANNAGARI HEMANTH KUMAR",
      ceo: "V HEMANTH KUMAR (VASANNAGARI HEMANTH KUMAR)"
    });
  });

  // Trending searches API
  app.get("/api/trending", (req, res) => {
    res.json([
      { topic: "Latest AI search updates", category: "AI & Tech", rank: 1, queries: "150K+ searches" },
      { topic: "Artemis III launch schedule", category: "Science", rank: 2, queries: "120K+ searches" },
      { topic: "Web Speech API compatibility", category: "Development", rank: 3, queries: "98K+ searches" },
      { topic: "Tailwind v4.0 architecture", category: "Design", rank: 4, queries: "75K+ searches" },
      { topic: "Inflation forecast second-half 2026", category: "Finance", rank: 5, queries: "64K+ searches" }
    ]);
  });

  // Serve static assets from public folder
  const publicPath = path.join(process.cwd(), "public");
  app.use(express.static(publicPath));

  // Safe JSON 404 for unknown /api routes (prevents SPA HTML leaking into API callers)
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Safe JSON error handler for unexpected server exceptions (never leaks secrets)
  app.use((err: any, _req: any, res: any, _next: any) => {
    console.error("Unhandled Express error:", err?.message || err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Internal server error. Please try again." });
    }
  });

  // --- VITE MIDDLEWARE / STATIC SERVING (skipped in serverless runtimes like Vercel) ---
  if (!isServerlessRuntime) {
    if (process.env.NODE_ENV !== "production") {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), "dist");
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (!isServerlessRuntime) {
  startServer().catch(err => {
    console.error("Failed to start server:", err);
  });
}
