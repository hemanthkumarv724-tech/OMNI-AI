import React, { useState, useEffect, useRef } from "react";
import { 
  Globe, Clock, RefreshCw, ExternalLink, ShieldCheck, AlertCircle, 
  Search, Filter, Calendar, Zap, Activity, Radio, Share2, 
  Bookmark, Check, ArrowUpRight, Flame, MapPin, ChevronRight,
  CloudSun, TrendingUp, Sparkles, Layers, DollarSign, GraduationCap,
  Trophy, Rocket, Compass, Droplets, Wind, ArrowRight, Sun, CloudRain
} from "lucide-react";
import { WorldNewsItem } from "../types";
import OmniSpiralLoader from "./OmniSpiralLoader";
import LiveClock from "./LiveClock";
import { LiveWeatherReport, LiveFinanceReport } from "../services/liveWorldService";

interface WorldUpdatesViewProps {
  theme?: "light" | "dark";
  onBookmark?: (item: any) => void;
  savedBookmarks?: any[];
}

export default function WorldUpdatesView({
  theme = "dark",
  onBookmark,
  savedBookmarks = [],
}: WorldUpdatesViewProps) {
  const isDark = theme === "dark";

  const [updates, setUpdates] = useState<WorldNewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [lastUpdatedIso, setLastUpdatedIso] = useState<string | null>(null);
  const [lastUpdatedTimestamp, setLastUpdatedTimestamp] = useState<number>(Date.now());
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedRegion, setSelectedRegion] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  // Weather sub-system state
  const [weatherData, setWeatherData] = useState<LiveWeatherReport | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherCityInput, setWeatherCityInput] = useState<string>("Hyderabad");
  const [tempUnit, setTempUnit] = useState<"C" | "F">("C");
  const [locationPermitted, setLocationPermitted] = useState<boolean>(false);

  // Finance sub-system state
  const [financeData, setFinanceData] = useState<LiveFinanceReport | null>(null);
  const [financeLoading, setFinanceLoading] = useState<boolean>(false);
  const [convertAmount, setConvertAmount] = useState<number>(100);
  const [convertFrom, setConvertFrom] = useState<string>("USD");
  const [convertTo, setConvertTo] = useState<string>("INR");

  // Fetch world news from real backend endpoint
  const fetchUpdates = async (force: boolean = false, category: string = selectedCategory) => {
    if (force) {
      setRefreshing(true);
    } else if (updates.length === 0) {
      setLoading(true);
    }

    try {
      const url = `/api/world-updates?category=${encodeURIComponent(category)}${force ? "&refresh=true" : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("World updates service temporarily unavailable");
      const data = await res.json();

      setUpdates(data.updates || []);
      setLastUpdatedIso(data.lastSuccessfulUpdate || new Date().toISOString());
      setLastUpdatedTimestamp(data.lastSuccessfulUpdateTimestamp || Date.now());

      if (data.stale && data.notice) {
        setErrorNotice(data.notice);
      } else {
        setErrorNotice(null);
      }
    } catch (err: any) {
      console.warn("World updates fetch notice:", err?.message);
      setErrorNotice("Live updates feed temporarily unreachable. Displaying cached information.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Fetch live weather from Open-Meteo endpoint
  const fetchWeather = async (city?: string, lat?: number, lon?: number) => {
    setWeatherLoading(true);
    try {
      let url = "/api/live/weather";
      if (lat !== undefined && lon !== undefined) {
        url += `?lat=${lat}&lon=${lon}`;
      } else if (city) {
        url += `?q=${encodeURIComponent(city)}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data: LiveWeatherReport = await res.json();
        setWeatherData(data);
        if (data.city) setWeatherCityInput(data.city);
      }
    } catch (err) {
      console.warn("Weather fetch error:", err);
    } finally {
      setWeatherLoading(false);
    }
  };

  // Fetch live finance rates
  const fetchFinance = async () => {
    setFinanceLoading(true);
    try {
      const res = await fetch("/api/live/finance");
      if (res.ok) {
        const data: LiveFinanceReport = await res.json();
        setFinanceData(data);
      }
    } catch (err) {
      console.warn("Finance fetch error:", err);
    } finally {
      setFinanceLoading(false);
    }
  };

  useEffect(() => {
    fetchUpdates(false, selectedCategory);
    fetchWeather(weatherCityInput);
    fetchFinance();

    // Auto-refresh periodically every 2 minutes
    const interval = setInterval(() => {
      fetchUpdates(false, selectedCategory);
    }, 120000);

    return () => clearInterval(interval);
  }, []);

  // Category switch handler
  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    fetchUpdates(false, cat);
  };

  const handleManualRefresh = () => {
    fetchUpdates(true, selectedCategory);
    fetchWeather(weatherCityInput);
    fetchFinance();
  };

  const handleGeolocate = () => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocationPermitted(true);
          fetchWeather(undefined, pos.coords.latitude, pos.coords.longitude);
        },
        (err) => {
          console.warn("Geolocation permission error:", err);
          setErrorNotice("Location permission was not granted. Using default city.");
          setTimeout(() => setErrorNotice(null), 4000);
        }
      );
    }
  };

  const handleWeatherSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (weatherCityInput.trim()) {
      fetchWeather(weatherCityInput.trim());
    }
  };

  const handleCopyLink = async (url: string, id: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleBookmarkToggle = (item: WorldNewsItem) => {
    const isSaved = bookmarkedIds.has(item.id);
    const newSet = new Set(bookmarkedIds);
    if (isSaved) {
      newSet.delete(item.id);
    } else {
      newSet.add(item.id);
    }
    setBookmarkedIds(newSet);
    if (onBookmark) {
      onBookmark({
        id: item.id,
        title: item.title,
        url: item.url,
        type: "news",
        query: item.source,
        snippet: item.summary,
      });
    }
  };

  // Filter updates by region and search query
  const filteredUpdates = updates.filter((item) => {
    const matchesRegion =
      selectedRegion === "all" ||
      item.region === selectedRegion ||
      item.country === selectedRegion;

    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.source.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.country && item.country.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesRegion && matchesSearch;
  });

  const categories = [
    { id: "all", label: "All Updates", icon: Globe, count: updates.length },
    { id: "weather", label: "Live Weather", icon: CloudSun },
    { id: "news", label: "World News", icon: Flame },
    { id: "education", label: "Education & Exams", icon: GraduationCap },
    { id: "science-tech", label: "Science & Space", icon: Rocket },
    { id: "sports", label: "Sports Live", icon: Trophy },
    { id: "finance", label: "Finance & Rates", icon: DollarSign },
    { id: "upcoming", label: "Upcoming Events", icon: Calendar },
  ];

  const regions = [
    { id: "all", label: "Worldwide" },
    { id: "Asia", label: "Asia & India" },
    { id: "Americas", label: "Americas" },
    { id: "Europe", label: "Europe" },
    { id: "Middle East", label: "Middle East" },
    { id: "Oceania", label: "Oceania" },
  ];

  // Currency conversion calculation
  const calculateConversion = () => {
    if (!financeData || !financeData.rates) return "0.00";
    const fromRate = financeData.rates[convertFrom] || 1;
    const toRate = financeData.rates[convertTo] || 1;
    const inUsd = convertAmount / fromRate;
    const result = inUsd * toRate;
    return result.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  return (
    <div
      className={`min-h-[calc(100vh-3.5rem)] px-4 sm:px-6 lg:px-8 py-5 select-none ${
        isDark ? "text-light-on-surface dark:text-dark-on-surface" : "text-light-on-surface dark:text-dark-on-surface"
      }`}
      id="omni-world-updates-view"
    >
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* ================= 1. LIVE PRECISION CLOCK WIDGET ================= */}
        {/* Displays Date (DD/MM/YYYY), Day (e.g. Monday), Time (12H/24H), Timezone with active updates */}
        <LiveClock theme={theme} selectedTimezone="Asia/Kolkata" />

        {/* ================= 2. HEADER & REFRESH BAR ================= */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-1.5">
              <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" />
              <span>Real-Time Live Information Network</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-light-on-surface dark:text-dark-on-surface flex items-center gap-2">
              <span>Live Worldwide Information</span>
            </h1>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-2xl leading-relaxed">
              Verified global intelligence across weather, international developments, education notifications, science breakthroughs, and currency streams.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <button
              onClick={handleManualRefresh}
              disabled={refreshing}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                isDark
                  ? "bg-white dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:border-[var(--omni-accent)]/35 hover:text-light-on-surface dark:hover:text-dark-on-surface"
                  : "bg-white text-light-on-surface dark:text-dark-on-surface border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
              }`}
              title="Refresh live feeds"
            >
              <RefreshCw className={`w-3.5 h-3.5 omni-accent-text ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Refreshing..." : "Refresh Feed"}</span>
            </button>
          </div>
        </div>

        {/* Notice Banner if offline or cached */}
        {errorNotice && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}

        {/* ================= 3. CATEGORY SELECTOR TABS ================= */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleSelectCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-gradient-to-r from-[var(--omni-accent)] to-[var(--omni-accent-hover)] text-white "
                    : isDark
                    ? "bg-white dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high border border-[var(--omni-accent)]/35"
                    : "bg-white dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:text-light-on-surface dark:hover:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* ================= 4. INTERACTIVE LIVE WEATHER MODULE ================= */}
        {selectedCategory === "weather" && (
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35 backdrop-blur-xl space-y-5 animate-in fade-in duration-200">
            {/* Search and Geolocation Header */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <form onSubmit={handleWeatherSearch} className="flex-1 flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={weatherCityInput}
                    onChange={(e) => setWeatherCityInput(e.target.value)}
                    placeholder="Enter city (e.g. Hyderabad, London, Tokyo, New York)..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-white placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant outline-none focus:border-[var(--omni-accent)]/35 transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl omni-accent-bg hover:opacity-90 font-bold text-xs transition-colors cursor-pointer"
                >
                  Lookup Weather
                </button>
              </form>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGeolocate}
                  className="px-3.5 py-2 rounded-xl bg-light-surface-container dark:bg-dark-surface-container-high hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface hover:text-light-on-surface dark:hover:text-dark-on-surface text-xs font-semibold flex items-center gap-1.5 border border-light-outline-variant dark:border-dark-outline-variant cursor-pointer"
                  title="Detect local coordinates with your permission"
                >
                  <MapPin className="w-3.5 h-3.5 omni-accent-text" />
                  <span>Detect My Location</span>
                </button>

                <div className="flex items-center rounded-xl bg-white dark:bg-dark-surface-container p-0.5 border border-light-outline-variant dark:border-dark-outline-variant">
                  <button
                    type="button"
                    onClick={() => setTempUnit("C")}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      tempUnit === "C" ? "omni-accent-bg" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    }`}
                  >
                    °C
                  </button>
                  <button
                    type="button"
                    onClick={() => setTempUnit("F")}
                    className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      tempUnit === "F" ? "omni-accent-bg" : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    }`}
                  >
                    °F
                  </button>
                </div>
              </div>
            </div>

            {weatherLoading ? (
              <div className="py-12 flex justify-center">
                <OmniSpiralLoader />
              </div>
            ) : weatherData ? (
              <div className="space-y-6">
                {/* Current Conditions Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-light-surface-container-low dark:from-dark-surface-container via-light-surface-container-low dark:via-dark-surface-container to-[#0A1028] border border-[var(--omni-accent)]/35 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-2 omni-accent-text text-xs font-bold uppercase tracking-wider">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{weatherData.city}, {weatherData.country}</span>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono text-[10px]">({weatherData.timezone})</span>
                    </div>
                    <div className="text-4xl sm:text-5xl font-black text-light-on-surface dark:text-dark-on-surface mt-1">
                      {tempUnit === "C" ? `${weatherData.currentTempC}°C` : `${weatherData.currentTempF}°F`}
                    </div>
                    <div className="text-sm font-semibold omni-accent-text mt-1 flex items-center gap-2">
                      <span>{weatherData.condition}</span>
                      <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">•</span>
                      <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Feels like {tempUnit === "C" ? `${weatherData.apparentTempC}°C` : `${Math.round(weatherData.apparentTempC * 9 / 5 + 32)}°F`}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 w-full md:w-auto text-left">
                    <div className="p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant text-[10px] font-bold uppercase">
                        <Droplets className="w-3 h-3 omni-accent-text" />
                        <span>Humidity</span>
                      </div>
                      <div className="text-base font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">{weatherData.humidity}%</div>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant text-[10px] font-bold uppercase">
                        <Wind className="w-3 h-3 omni-accent-text" />
                        <span>Wind</span>
                      </div>
                      <div className="text-base font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">{weatherData.windSpeedKmh} km/h</div>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                      <div className="flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant text-[10px] font-bold uppercase">
                        <CloudRain className="w-3 h-3 omni-accent-text" />
                        <span>Rain</span>
                      </div>
                      <div className="text-base font-bold text-light-on-surface dark:text-dark-on-surface mt-0.5">{weatherData.rainMm} mm</div>
                    </div>
                  </div>
                </div>

                {/* 24-Hour Hourly Forecast Strip */}
                <div>
                  <div className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>24-Hour Hourly Weather Forecast</span>
                    <span className="text-[10px] font-mono omni-accent-text">Rain & Temp Probability</span>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                    {weatherData.hourly.map((h, i) => (
                      <div
                        key={i}
                        className="flex flex-col items-center p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant shrink-0 min-w-[5rem] text-center"
                      >
                        <span className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">{h.hourLabel}</span>
                        <span className="text-sm font-bold text-light-on-surface dark:text-dark-on-surface my-1">
                          {tempUnit === "C" ? `${h.tempC}°` : `${h.tempF}°`}
                        </span>
                        <span className="text-[10px] omni-accent-text font-medium truncate max-w-[4.5rem]">
                          {h.condition}
                        </span>
                        {h.rainProbability > 0 && (
                          <span className="text-[9px] omni-accent-text font-mono mt-0.5 flex items-center gap-0.5">
                            <Droplets className="w-2.5 h-2.5" /> {h.rainProbability}%
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 7-Day Weekly Forecast */}
                <div>
                  <div className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mb-2">
                    7-Day Weekly Forecast
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                    {weatherData.daily.map((d, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-center flex flex-col justify-between"
                      >
                        <span className="text-xs font-bold omni-accent-text">{d.dayLabel}</span>
                        <div className="text-sm font-black text-light-on-surface dark:text-dark-on-surface my-1">
                          {tempUnit === "C" ? `${d.maxTempC}°` : `${d.maxTempF}°`}
                          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant text-xs font-normal ml-1">
                            {tempUnit === "C" ? `${d.minTempC}°` : `${d.minTempF}°`}
                          </span>
                        </div>
                        <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">{d.condition}</span>
                        <span className="text-[9px] omni-accent-text font-mono mt-1">
                          Rain: {d.rainProbabilityMax}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* ================= 5. INTERACTIVE LIVE FINANCE & CURRENCY MODULE ================= */}
        {selectedCategory === "finance" && (
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-dark-surface-container border border-emerald-500/30 backdrop-blur-xl space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4" />
                  <span>Real-Time Global Currency Exchange Rates</span>
                </div>
                <h3 className="text-xl font-bold text-light-on-surface dark:text-dark-on-surface mt-1">Live Financial Matrix & Converter</h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                  Verified exchange rates for international currencies, markets, and student conversions.
                </p>
              </div>

              {financeData && (
                <div className="text-[11px] font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Last Updated: {financeData.lastUpdatedUtc}
                </div>
              )}
            </div>

            {/* Instant Currency Converter Calculator */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
              <div className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mb-3">
                Instant Currency Converter
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-center">
                <div>
                  <label className="text-[10px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase block mb-1">Amount</label>
                  <input
                    type="number"
                    value={convertAmount}
                    onChange={(e) => setConvertAmount(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-white text-sm font-mono outline-none focus:border-[var(--omni-accent)]/35"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase block mb-1">From</label>
                  <select
                    value={convertFrom}
                    onChange={(e) => setConvertFrom(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-bold outline-none cursor-pointer"
                  >
                    {financeData?.rates && Object.keys(financeData.rates).slice(0, 15).map((cur) => (
                      <option key={cur} value={cur}>{cur}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase block mb-1">To</label>
                  <select
                    value={convertTo}
                    onChange={(e) => setConvertTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-xs font-bold outline-none cursor-pointer"
                  >
                    {financeData?.rates && Object.keys(financeData.rates).slice(0, 15).map((cur) => (
                      <option key={cur} value={cur}>{cur}</option>
                    ))}
                  </select>
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase">Converted Value</div>
                  <div className="text-lg font-black text-light-on-surface dark:text-dark-on-surface font-mono mt-0.5">
                    {calculateConversion()} {convertTo}
                  </div>
                </div>
              </div>
            </div>

            {/* Exchange Rates Grid */}
            {financeData?.rates && (
              <div>
                <div className="text-xs font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant uppercase tracking-wider mb-2.5">
                  Popular Benchmark Exchange Rates (Base USD)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {[
                    { code: "INR", label: "Indian Rupee" },
                    { code: "EUR", label: "Euro" },
                    { code: "GBP", label: "British Pound" },
                    { code: "JPY", label: "Japanese Yen" },
                    { code: "AED", label: "UAE Dirham" },
                    { code: "CAD", label: "Canadian Dollar" },
                  ].map((cur) => {
                    const rate = financeData.rates[cur.code];
                    return (
                      <div key={cur.code} className="p-3 rounded-xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-light-on-surface dark:text-dark-on-surface">{cur.code}</span>
                          <span className="text-[10px] text-emerald-400 font-mono">1 USD</span>
                        </div>
                        <div className="text-base font-mono font-bold omni-accent-text mt-1">
                          {rate ? rate.toFixed(2) : "—"}
                        </div>
                        <div className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 truncate">{cur.label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= 6. SEARCH & REGION CONTROLS FOR NEWS/UPDATES ================= */}
        {selectedCategory !== "weather" && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-dark-surface-container border border-[var(--omni-accent)]/35">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics, events, exams, countries, sources..."
                className="w-full pl-9 pr-4 py-2 rounded-xl text-xs bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-white placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant outline-none focus:border-[var(--omni-accent)]/35 transition-colors"
              />
            </div>

            {/* Region Filter Buttons */}
            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
              {regions.map((reg) => (
                <button
                  key={reg.id}
                  onClick={() => setSelectedRegion(reg.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedRegion === reg.id
                      ? "bg-[var(--omni-accent-soft)] omni-accent-text font-bold border border-[var(--omni-accent)]/35"
                      : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                  }`}
                >
                  {reg.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= 7. NEWS & UPDATES FEED ================= */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center">
            <OmniSpiralLoader />
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-3 font-medium">Synchronizing live worldwide updates...</p>
          </div>
        ) : filteredUpdates.length === 0 && selectedCategory !== "weather" ? (
          <div className="py-16 text-center rounded-2xl bg-white dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-6">
            <Globe className="w-10 h-10 text-light-on-surface-variant dark:text-dark-on-surface-variant mx-auto mb-3" />
            <h3 className="text-base font-bold text-light-on-surface dark:text-dark-on-surface">No matching updates found</h3>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 max-w-sm mx-auto">
              Try adjusting your search terms, switching categories, or refreshing the live stream.
            </p>
          </div>
        ) : selectedCategory !== "weather" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredUpdates.map((item) => {
              const isSaved = bookmarkedIds.has(item.id);
              const isBreaking = item.category === "breaking";
              const isUpcoming = item.category === "upcoming";
              const isEducation = item.category === "education";

              return (
                <div
                  key={item.id}
                  className={`relative p-5 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between ${
                    isBreaking
                      ? "bg-rose-950/20 border-rose-500/40 "
                      : isEducation
                      ? "bg-[var(--omni-accent-soft)] border-[var(--omni-accent)]/35 "
                      : isUpcoming
                      ? "bg-amber-950/20 border-amber-500/30"
                      : "bg-white dark:bg-dark-surface-container border-[var(--omni-accent)]/35 hover:border-[var(--omni-accent)]/35"
                  }`}
                >
                  <div>
                    {/* Meta Row: Category Badge, Status, Country, Timestamp */}
                    <div className="flex items-center justify-between gap-2 text-xs mb-2.5 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isBreaking
                              ? "bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse"
                              : isEducation
                              ? "bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35"
                              : isUpcoming
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : "bg-[var(--omni-accent-soft)] omni-accent-text border border-[var(--omni-accent)]/35"
                          }`}
                        >
                          {item.category}
                        </span>

                        {item.country && (
                          <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                            {item.country}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant font-mono">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                          {item.timeAgo}
                        </span>
                        {item.relatedSourcesCount && item.relatedSourcesCount > 1 && (
                          <span className="text-emerald-400 text-[10px] font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">
                            {item.relatedSourcesCount} sources
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Headline */}
                    <h3 className="text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface group-hover:omni-accent-text transition-colors leading-snug">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:underline flex items-baseline gap-1"
                      >
                        <span>{item.title}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0 inline-block" />
                      </a>
                    </h3>

                    {/* Summary */}
                    <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-2 leading-relaxed">
                      {item.summary}
                    </p>

                    {item.eventTime && (
                      <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold">
                        <Calendar className="w-3 h-3" />
                        <span>Event: {item.eventTime}</span>
                      </div>
                    )}
                  </div>

                  {/* Footer Row: Source Name, Bookmark, Share */}
                  <div className="mt-4 pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{item.source}</span>
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleBookmarkToggle(item)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          isSaved
                            ? "omni-accent-text bg-[var(--omni-accent-soft)]"
                            : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high"
                        }`}
                        title={isSaved ? "Saved" : "Save article"}
                      >
                        <Bookmark className="w-3.5 h-3.5" fill={isSaved ? "currentColor" : "none"} />
                      </button>

                      <button
                        onClick={() => handleCopyLink(item.url, item.id)}
                        className="p-1.5 rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
                        title="Copy article link"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg omni-accent-text hover:omni-accent-text hover:bg-[var(--omni-accent-soft)] transition-colors font-bold flex items-center gap-1 ml-1"
                      >
                        <span>Read</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

      </div>
    </div>
  );
}
