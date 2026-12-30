/**
 * Type declarations for AetherSearch AI Platform
 * Project creation date: 08/08/2026
 * Founder: VASANNAGARI HEMANTH KUMAR
 * CEO: V HEMANTH KUMAR
 */

export type AppView = 
  | 'landing'
  | 'home' 
  | 'results' 
  | 'world-updates'
  | 'ai-mode' 
  | 'ai-tools' 
  | 'translator' 
  | 'pdf-reader' 
  | 'student-assistant' 
  | 'image-understanding' 
  | 'image-generator' 
  | 'image-editor'
  | 'cinematic-studio'
  | 'voice' 
  | 'lens'
  | 'workspace'
  | 'folders' 
  | 'history' 
  | 'saved' 
  | 'downloads'
  | 'settings' 
  | 'about' 
  | 'admin'
  | 'dashboard'
  | 'login'
  | 'signup'
  | 'forgot-password';

export interface WorldNewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  publishedTimestamp: number;
  timeAgo: string;
  eventTime?: string;
  country?: string;
  region?: string;
  city?: string;
  category: 'breaking' | 'news' | 'science-tech' | 'education' | 'sports' | 'finance' | 'upcoming' | 'ongoing' | 'scheduled' | 'announced' | 'general' | 'local';
  status: 'confirmed' | 'developing' | 'scheduled' | 'unverified';
  relatedSourcesCount?: number;
  tag?: string;
}

export interface WebResult {
  id: string;
  title: string;
  url: string;
  snippet: string;
  siteName: string;
  favicon?: string;
  publishDate?: string;
  category?: 'all' | 'news' | 'science' | 'tech' | 'finance' | 'maps' | 'documents';
}

export interface ImageResult {
  id: string;
  title: string;
  imageUrl: string;
  sourceUrl: string;
  width?: number;
  height?: number;
}

export interface VideoResult {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: string;
  views: string;
  channelName: string;
  publishDate: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  isError?: boolean;
  retryText?: string;
}

export interface Conversation {
  id: string;
  title: string;
  userEmail: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: string;
  type: 'text' | 'voice' | 'image' | 'file';
  mode: 'web' | 'ai';
  imageUrl?: string;
  folderId?: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  type: 'web' | 'image' | 'video' | 'news' | 'ai-overview' | 'note' | 'document';
  savedAt: string;
  query?: string;
  snippet?: string;
  folderId?: string;
}

export interface FolderItem {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  ownerEmail: string;
  createdAt: string; // 08/08/2026 default baseline
  modifiedAt: string;
  itemCount: number;
  isSystem?: boolean;
  isFavorite?: boolean;
  category?: string;
}

export interface StoredFile {
  fileId: string;
  userId: string;
  folderId?: string;
  filename: string;
  mimeType: string;
  size: number;
  pageCount?: number;
  storageLocation: string;
  createdAt: string;
  extractedText?: string;
  summary?: string;
}

export interface TranslationRecord {
  id: string;
  user_id?: string;
  userEmail?: string;
  folderId?: string;
  sourceLang: string;
  source_language?: string;
  targetLang: string;
  target_language?: string;
  sourceText: string;
  source_text?: string;
  translatedText: string;
  translated_text?: string;
  timestamp: string;
  created_at?: string;
}

export interface GeneratedImageRecord {
  id: string;
  prompt: string;
  imageUrl: string;
  generatedImageUrl?: string;
  originalImageUrl?: string;
  isCinematic?: boolean;
  preset?: string;
  style?: string;
  createdAt: string;
  folderId?: string;
}

export interface DownloadItem {
  id: string;
  userEmail?: string;
  title: string;
  type?: string;
  format?: string;
  size?: string;
  url?: string;
  downloadedAt: string;
  createdAt?: string;
}

export interface UserProfile {
  email: string;
  name: string;
  searchCount: number;
  joinedDate: string;
  avatarUrl?: string;
  role?: 'user' | 'admin';
  isGuest?: boolean;
}

export interface SearchSettings {
  safeSearch: 'strict' | 'moderate' | 'off';
  region: string;
  language: string;
  timezone?: string;
  theme: 'light' | 'dark';
  trackingEnabled: boolean;
  aiAutoAnswer: boolean;
  historyPaused?: boolean;
  accentColor?: string;
  fontSize?: 'sm' | 'base' | 'lg';
  resultsPerPage?: number;
  openInNewTab?: boolean;
  aiModel?: string;
  responseLength?: 'concise' | 'balanced' | 'comprehensive';
  aiTone?: 'neutral' | 'academic' | 'creative' | 'direct';
  citations?: boolean;
  personalization?: boolean;
}

export interface VisionResult {
  description: string;
  labels: string[];
  similarQueries: string[];
  detectedObjects: Array<{ name: string; confidence: number }>;
  suggestedProducts: Array<{ name: string; price: string; imageUrl: string; url: string }>;
  extractedText?: string;
  textbookExplanation?: string;
}

export interface SystemAdminStats {
  totalUsers: number;
  totalSearches: number;
  totalAIQueries: number;
  storageUsedMB: number;
  activeSessions: number;
  systemHealth: 'healthy' | 'degraded' | 'maintenance';
  uptimeHours: number;
  apiCallsToday: number;
  creationDate?: string;
  founder?: string;
  ceo?: string;
}

export type AdminStats = SystemAdminStats;

export interface SearchTurn {
  id: string;
  query: string;
  mode: 'web' | 'ai';
  imagePreview?: string;
  aiAnswer: string;
  aiLoading: boolean;
  searchError: string | null;
  results: {
    web: WebResult[];
    images?: ImageResult[];
    videos?: VideoResult[];
    intent?: "direct_answer" | "web_request" | "current_info";
    sources?: WebResult[];
  };
  timestamp: number;
}

