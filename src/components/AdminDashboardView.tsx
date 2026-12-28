import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Shield, Users, Cpu, BarChart2, HardDrive, RefreshCw,
  CheckCircle, AlertCircle, ExternalLink, Key, Activity,
  XCircle, Clock, Search
} from "lucide-react";
import { AdminStats } from "../types";

interface AdminDashboardViewProps {
  theme: "light" | "dark";
}

type APIStatus =
  | "Connected"
  | "Working"
  | "Missing API key"
  | "Invalid credentials"
  | "Rate limit reached"
  | "Provider unavailable"
  | "Not configured"
  | "Disabled";

interface APIRegistryEntry {
  id: string;
  name: string;
  provider: string;
  category: string;
  docsUrl: string;
  purpose: string;
  requiredEnvVar: string | null;
  authMethod: string;
  pricing: string;
  rateLimits: string;
  backendEndpoint: string;
  fallbackNote?: string;
  setupInstructions?: string;
  testable: boolean;
  optional?: boolean;
  status: APIStatus;
  hasKey: boolean;
  available: boolean;
  errorCategory: string;
  lastCheckedAt: string | null;
  latencyMs: number | null;
  lastMessage: string;
}

interface APISummary {
  total: number;
  working: number;
  connected: number;
  missingKey: number;
  optionalUnset?: number;
  errors: number;
}

export default function AdminDashboardView({ theme: _theme }: AdminDashboardViewProps) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [apis, setApis] = useState<APIRegistryEntry[]>([]);
  const [summary, setSummary] = useState<APISummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testingAll, setTestingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [statsRes, apisRes] = await Promise.all([
        fetch("/api/admin/stats"),
        fetch("/api/admin/apis"),
      ]);
      if (statsRes.ok) {
        const statsData = await statsRes.json().catch(() => null);
        if (statsData && typeof statsData === "object") setStats(statsData);
      }
      if (apisRes.ok) {
        const apisData = await apisRes.json().catch(() => null);
        if (apisData && Array.isArray(apisData.apis)) {
          setApis(apisData.apis);
          setSummary(apisData.summary || null);
        }
      } else {
        setErrorMsg("Unable to load API registry status from server.");
      }
    } catch {
      setErrorMsg("Unable to reach backend administration endpoints.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleTest = async (id?: string) => {
    setErrorMsg(null);
    if (id) setTestingId(id);
    else setTestingAll(true);

    try {
      const res = await fetch("/api/admin/apis/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(id ? { id } : { all: true }),
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (!res.ok) {
        throw new Error(data.error || `Connection test failed (${res.status}).`);
      }
      if (Array.isArray(data.apis)) {
        setApis(data.apis);
        setSummary(data.summary || null);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to execute connection test.");
    } finally {
      setTestingId(null);
      setTestingAll(false);
    }
  };

  const categories = useMemo(() => {
    const unique = Array.from(new Set(apis.map((a) => a.category)));
    return ["All", ...unique];
  }, [apis]);

  const filteredApis = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apis.filter((api) => {
      if (selectedCategory !== "All" && api.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        api.name.toLowerCase().includes(q) ||
        api.provider.toLowerCase().includes(q) ||
        api.purpose.toLowerCase().includes(q) ||
        (api.requiredEnvVar || "").toLowerCase().includes(q)
      );
    });
  }, [apis, selectedCategory, searchQuery]);

  const getStatusStyle = (status: APIStatus) => {
    switch (status) {
      case "Working":
        return "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
      case "Connected":
        return "border-[var(--omni-accent)]/35 bg-[var(--omni-accent-soft)] omni-accent-text dark:omni-accent-text";
      case "Missing API key":
      case "Not configured":
        return "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300";
      default:
        return "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300";
    }
  };

  const getStatusIcon = (status: APIStatus) => {
    if (status === "Working") return <CheckCircle className="w-3.5 h-3.5 shrink-0" />;
    if (status === "Connected") return <Activity className="w-3.5 h-3.5 shrink-0" />;
    if (status === "Missing API key" || status === "Not configured") {
      return <Key className="w-3.5 h-3.5 shrink-0" />;
    }
    return <XCircle className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8" id="admin-dashboard-view">
      {/* Header */}
      <div className="pb-6 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-2">
            <Shield className="w-3.5 h-3.5" />
            <span>Administration &amp; API Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-medium font-display tracking-tight text-light-on-surface dark:text-dark-on-surface">
            API Registry &amp; System Health
          </h1>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-2xl">
            Live connectivity checks across OMNI&apos;s AI, search, weather, news, education, language, and finance providers. Credentials are managed strictly on the server and never exposed in the browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading || testingAll}
            className="px-4 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-xs font-semibold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => handleTest()}
            disabled={testingAll || Boolean(testingId)}
            className="px-4 py-2 rounded-full omni-accent-bg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Activity className={`w-3.5 h-3.5 ${testingAll ? "animate-pulse" : ""}`} />
            <span>{testingAll ? "Testing All..." : "Test All Connections"}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Honest Server & Registry KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container">
          <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
            <span>Searches Recorded</span>
            <BarChart2 className="w-4 h-4" />
          </div>
          <div className="text-2xl font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
            {stats ? stats.totalSearches.toLocaleString() : "—"}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container">
          <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
            <span>AI Interactions</span>
            <Cpu className="w-4 h-4" />
          </div>
          <div className="text-2xl font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
            {stats ? stats.totalAIQueries.toLocaleString() : "—"}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container">
          <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
            <span>Active Sessions</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="text-2xl font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
            {stats ? stats.activeSessions : "—"}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container">
          <div className="flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">
            <span>Storage Footprint</span>
            <HardDrive className="w-4 h-4" />
          </div>
          <div className="text-2xl font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
            {stats ? `${stats.storageUsedMB} MB` : "—"}
          </div>
        </div>
      </div>

      {/* API Summary Strip */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total Providers", value: summary.total },
            { label: "Verified Working", value: summary.working },
            { label: "Required Missing", value: summary.missingKey },
            { label: "Optional Upgrades", value: summary.optionalUnset ?? 0 },
            { label: "Unavailable / Error", value: summary.errors },
          ].map((item) => (
            <div
              key={item.label}
              className="p-3.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-center"
            >
              <div className="text-xl font-mono font-semibold text-light-on-surface dark:text-dark-on-surface">
                {item.value}
              </div>
              <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Secret Management Note */}
      <div className="p-4 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-start gap-2.5">
        <Key className="w-4 h-4 shrink-0 mt-0.5 text-light-on-surface dark:text-dark-on-surface" />
        <div>
          <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">Server-Side Credential Policy:</span>{" "}
          To keep keys secure, set or rotate environment variables directly in your hosting platform&apos;s secret manager (listed in <code className="font-mono">.env.example</code>). Restart the server after updating any variable, then click <strong>Test Connection</strong> to verify.
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-[var(--omni-accent-soft)] omni-accent-text border-[var(--omni-accent)]/35"
                  : "bg-white dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter providers or env vars..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface outline-none focus:border-[var(--omni-accent)]"
          />
        </div>
      </div>

      {/* Complete API Registry Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" id="developer-status-screen">
        {filteredApis.map((api) => (
          <article
            key={api.id}
            className="p-5 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {api.category} · {api.provider}
                  </div>
                  <h2 className="text-base font-title font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                    {api.name}
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${getStatusStyle(api.status)}`}
                >
                  {getStatusIcon(api.status)}
                  <span>{api.status}</span>
                </span>
              </div>

              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {api.purpose}
              </p>

              <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Auth / Pricing</span>
                  <span className="font-medium text-light-on-surface dark:text-dark-on-surface">
                    {api.authMethod} · {api.pricing}
                  </span>
                </div>
                <div>
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Env Variable</span>
                  <span className="font-mono font-medium text-light-on-surface dark:text-dark-on-surface">
                    {api.requiredEnvVar || "None required"}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Endpoint</span>
                  <span className="font-mono text-light-on-surface dark:text-dark-on-surface break-words">
                    {api.backendEndpoint}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant block">Rate Limits</span>
                  <span className="text-light-on-surface dark:text-dark-on-surface">
                    {api.rateLimits}
                  </span>
                </div>
              </div>

              <div className="text-[11px] p-2.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-light-on-surface-variant dark:text-dark-on-surface-variant space-y-1">
                <div className="text-light-on-surface dark:text-dark-on-surface">{api.lastMessage}</div>
                {api.errorCategory !== "none" && (
                  <div>Error category: <span className="font-mono">{api.errorCategory}</span></div>
                )}
                {api.fallbackNote && !api.lastMessage.includes(api.fallbackNote) && (
                  <div>Fallback: {api.fallbackNote}</div>
                )}
                {api.setupInstructions && !api.hasKey && (
                  <div>Setup: {api.setupInstructions}</div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-[11px]">
              <div className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <Clock className="w-3 h-3" />
                <span>
                  {api.lastCheckedAt
                    ? `Checked ${new Date(api.lastCheckedAt).toLocaleTimeString()}${api.latencyMs !== null ? ` (${api.latencyMs}ms)` : ""}`
                    : "Not tested yet"}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={api.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  <span>Docs</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {api.testable && (
                  <button
                    type="button"
                    onClick={() => handleTest(api.id)}
                    disabled={testingAll || testingId === api.id}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full omni-accent-bg font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${testingId === api.id ? "animate-spin" : ""}`} />
                    <span>{testingId === api.id ? "Testing..." : "Test"}</span>
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Platform Attribution */}
      <footer className="pt-6 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
        <div>
          Created: <span className="font-mono text-light-on-surface dark:text-dark-on-surface">{stats?.creationDate || "08/08/2026"}</span>
          {" · "}
          Founder: <span className="font-medium text-light-on-surface dark:text-dark-on-surface">{stats?.founder || "VASANNAGARI HEMANTH KUMAR"}</span>
        </div>
        <div className="font-mono text-[11px]">
          Uptime: {stats ? `${stats.uptimeHours}h` : "—"} · Engine: Gemini 3.5 Flash-Lite
        </div>
      </footer>
    </div>
  );
}
