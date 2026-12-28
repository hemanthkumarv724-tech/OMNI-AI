import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Clock, Calendar, Cloud, Sun, CloudRain, CloudLightning,
  CloudSnow, CloudFog, Droplets, Wind, RefreshCw, MapPin, Thermometer
} from "lucide-react";

interface LiveDateWeatherCardProps {
  query: string;
}

interface WeatherData {
  city: string;
  country: string;
  timezone?: string;
  currentTempC: number;
  currentTempF: number;
  apparentTempC: number;
  humidity: number;
  windSpeedKmh: number;
  rainMm: number;
  weatherCode: number;
  condition: string;
  isDay: boolean;
  daily?: Array<{
    dayLabel: string;
    maxTempC: number;
    minTempC: number;
    rainProbabilityMax: number;
    condition: string;
  }>;
  lastUpdated?: string;
}

const CITY_TIMEZONES: Record<string, { tz: string; weatherCity: string; label: string }> = {
  tokyo: { tz: "Asia/Tokyo", weatherCity: "Tokyo", label: "Tokyo" },
  japan: { tz: "Asia/Tokyo", weatherCity: "Tokyo", label: "Tokyo" },
  london: { tz: "Europe/London", weatherCity: "London", label: "London" },
  uk: { tz: "Europe/London", weatherCity: "London", label: "London" },
  "new york": { tz: "America/New_York", weatherCity: "New York", label: "New York" },
  nyc: { tz: "America/New_York", weatherCity: "New York", label: "New York" },
  "san francisco": { tz: "America/Los_Angeles", weatherCity: "San Francisco", label: "San Francisco" },
  "los angeles": { tz: "America/Los_Angeles", weatherCity: "Los Angeles", label: "Los Angeles" },
  paris: { tz: "Europe/Paris", weatherCity: "Paris", label: "Paris" },
  berlin: { tz: "Europe/Berlin", weatherCity: "Berlin", label: "Berlin" },
  delhi: { tz: "Asia/Kolkata", weatherCity: "New Delhi", label: "New Delhi" },
  "new delhi": { tz: "Asia/Kolkata", weatherCity: "New Delhi", label: "New Delhi" },
  mumbai: { tz: "Asia/Kolkata", weatherCity: "Mumbai", label: "Mumbai" },
  kolkata: { tz: "Asia/Kolkata", weatherCity: "Kolkata", label: "Kolkata" },
  hyderabad: { tz: "Asia/Kolkata", weatherCity: "Hyderabad", label: "Hyderabad" },
  bangalore: { tz: "Asia/Kolkata", weatherCity: "Bengaluru", label: "Bengaluru" },
  bengaluru: { tz: "Asia/Kolkata", weatherCity: "Bengaluru", label: "Bengaluru" },
  chennai: { tz: "Asia/Kolkata", weatherCity: "Chennai", label: "Chennai" },
  pune: { tz: "Asia/Kolkata", weatherCity: "Pune", label: "Pune" },
  india: { tz: "Asia/Kolkata", weatherCity: "Hyderabad", label: "India" },
  sydney: { tz: "Australia/Sydney", weatherCity: "Sydney", label: "Sydney" },
  dubai: { tz: "Asia/Dubai", weatherCity: "Dubai", label: "Dubai" },
  singapore: { tz: "Asia/Singapore", weatherCity: "Singapore", label: "Singapore" },
  toronto: { tz: "America/Toronto", weatherCity: "Toronto", label: "Toronto" },
  chicago: { tz: "America/Chicago", weatherCity: "Chicago", label: "Chicago" },
};

export function isLiveDateOrWeatherQuery(query: string): boolean {
  const lowerQ = query.toLowerCase().trim();
  if (!lowerQ) return false;
  const isDateOrTime =
    /\b(tomorrow'?s?\s+date|date\s+tomorrow|what\s+is\s+tomorrow|what\s+day\s+is\s+tomorrow|yesterday'?s?\s+date|date\s+yesterday|what\s+was\s+yesterday|what\s+day\s+was\s+yesterday|what\s+is\s+(?:the\s+)?date|what'?s\s+(?:the\s+)?date|today'?s?\s+date|date\s+today|current\s+date|what\s+date\s+(?:is\s+it|today)|what\s+is\s+today|what\s+day\s+is\s+(?:it|today)|what'?s\s+today|day\s+today|which\s+day\s+is\s+today|day\s+and\s+date|date\s+and\s+time|date\s+now|what\s+time\s+is\s+it|current\s+time|what\s+is\s+(?:the\s+)?time|what'?s\s+the\s+time|time\s+now|time\s+right\s+now|time\s+in\s+[a-z\s]+)\b/i.test(
      lowerQ
    );
  const isWeather = /\b(weather|wheather|temperature|forecast|rain|humidity)\b/i.test(lowerQ);
  return isDateOrTime || isWeather;
}

function getQueryContext(query: string) {
  const lowerQ = query.toLowerCase().trim();
  let tz = "Asia/Kolkata";
  let weatherCity = "Hyderabad";
  let locationLabel = "";

  for (const [key, info] of Object.entries(CITY_TIMEZONES)) {
    const regex = new RegExp(`\\b${key}\\b`, "i");
    if (regex.test(lowerQ)) {
      tz = info.tz;
      weatherCity = info.weatherCity;
      locationLabel = info.label;
      break;
    }
  }

  // Fallback city capture for explicit "weather/wheather in <city>"
  if (!locationLabel) {
    const m = lowerQ.match(/\b(?:weather|wheather|temperature|forecast|rain|humidity)\s+(?:in|for|at)\s+([a-z\s]{2,30})$/i);
    if (m?.[1]) {
      const cleaned = m[1].trim().replace(/[?.!,]+$/, "");
      if (cleaned) {
        weatherCity = cleaned;
        locationLabel = cleaned.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
    }
  }

  const isTomorrow = /\b(tomorrow'?s?\s+date|date\s+tomorrow|what\s+is\s+tomorrow|what\s+day\s+is\s+tomorrow)\b/i.test(lowerQ);
  const isYesterday = /\b(yesterday'?s?\s+date|date\s+yesterday|what\s+was\s+yesterday|what\s+day\s+was\s+yesterday)\b/i.test(lowerQ);

  return { tz, weatherCity, locationLabel, isTomorrow, isYesterday };
}

function WeatherIcon({ code, className }: { code: number; className?: string }) {
  if (code === 0 || code === 1) return <Sun className={className} aria-hidden="true" />;
  if (code === 45 || code === 48) return <CloudFog className={className} aria-hidden="true" />;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return <CloudRain className={className} aria-hidden="true" />;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return <CloudSnow className={className} aria-hidden="true" />;
  if (code >= 95) return <CloudLightning className={className} aria-hidden="true" />;
  return <Cloud className={className} aria-hidden="true" />;
}

export default function LiveDateWeatherCard({ query }: LiveDateWeatherCardProps) {
  const ctx = useMemo(() => getQueryContext(query), [query]);

  const [useLocalTz, setUseLocalTz] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [now, setNow] = useState<Date>(() => new Date());
  const [is24Hour, setIs24Hour] = useState(false);

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherRefreshedAt, setWeatherRefreshedAt] = useState<string>("");

  // Sync clock offset with server time API
  useEffect(() => {
    let active = true;
    const syncTime = async () => {
      try {
        const t0 = Date.now();
        const res = await fetch("/api/time");
        if (!res.ok) return;
        const text = await res.text();
        if (!text) return;
        const data = JSON.parse(text);
        if (active && typeof data.timestamp === "number") {
          const rtt = (Date.now() - t0) / 2;
          setClockOffsetMs(data.timestamp + rtt - Date.now());
        }
      } catch {
        // Fallback silently to device clock
      }
    };
    syncTime();
    const timer = setInterval(syncTime, 240000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Tick live every second (updates seconds, minutes, hours, and daily date rollover automatically)
  useEffect(() => {
    const tick = () => setNow(new Date(Date.now() + clockOffsetMs));
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [clockOffsetMs]);

  const activeTz = useLocalTz ? undefined : (weather?.timezone && ctx.locationLabel ? weather.timezone : ctx.tz);

  const fetchWeather = useCallback(async (signal?: AbortSignal) => {
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const res = await fetch(`/api/live/weather?q=${encodeURIComponent(ctx.weatherCity)}`, { signal });
      const text = await res.text();
      let data: any = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = {};
        }
      }
      if (!res.ok) {
        throw new Error(data.error || "Weather service unavailable");
      }
      setWeather(data);
      const stamp = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(new Date());
      setWeatherRefreshedAt(stamp);
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      setWeatherError(err?.message || "Unable to load live weather.");
    } finally {
      if (!signal?.aborted) setWeatherLoading(false);
    }
  }, [ctx.weatherCity]);

  // Fetch live weather immediately & auto-refresh every 5 minutes
  useEffect(() => {
    const controller = new AbortController();
    fetchWeather(controller.signal);
    const interval = setInterval(() => fetchWeather(), 300000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [fetchWeather]);

  const targetDate = useMemo(() => {
    if (ctx.isTomorrow) return new Date(now.getTime() + 86400000);
    if (ctx.isYesterday) return new Date(now.getTime() - 86400000);
    return now;
  }, [now, ctx.isTomorrow, ctx.isYesterday]);

  let timeStr = "";
  let dateLong = "";
  let dateNumeric = "";
  let dayName = "";
  let tzAbbrev = "";
  let currentDateNumeric = "";

  try {
    timeStr = new Intl.DateTimeFormat("en-US", {
      timeZone: activeTz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: !is24Hour,
    }).format(now);

    const dd = new Intl.DateTimeFormat("en-GB", { timeZone: activeTz, day: "2-digit" }).format(targetDate);
    const mm = new Intl.DateTimeFormat("en-GB", { timeZone: activeTz, month: "2-digit" }).format(targetDate);
    const yyyy = new Intl.DateTimeFormat("en-GB", { timeZone: activeTz, year: "numeric" }).format(targetDate);
    const monthName = new Intl.DateTimeFormat("en-US", { timeZone: activeTz, month: "long" }).format(targetDate);
    dayName = new Intl.DateTimeFormat("en-US", { timeZone: activeTz, weekday: "long" }).format(targetDate);
    dateNumeric = `${dd}/${mm}/${yyyy}`;
    dateLong = `${dayName}, ${Number(dd)} ${monthName} ${yyyy}`;

    const cdd = new Intl.DateTimeFormat("en-GB", { timeZone: activeTz, day: "2-digit" }).format(now);
    const cmm = new Intl.DateTimeFormat("en-GB", { timeZone: activeTz, month: "2-digit" }).format(now);
    const cyyyy = new Intl.DateTimeFormat("en-GB", { timeZone: activeTz, year: "numeric" }).format(now);
    currentDateNumeric = `${cdd}/${cmm}/${cyyyy}`;

    const parts = new Intl.DateTimeFormat("en-US", { timeZone: activeTz, timeZoneName: "short" }).formatToParts(now);
    tzAbbrev = parts.find((p) => p.type === "timeZoneName")?.value || (useLocalTz ? "Local" : "IST");
  } catch {
    timeStr = now.toLocaleTimeString();
    dateLong = targetDate.toDateString();
    dateNumeric = targetDate.toLocaleDateString();
    currentDateNumeric = now.toLocaleDateString();
    dayName = "";
    tzAbbrev = "Local";
  }

  const todayForecast = weather?.daily?.[0];
  const headingLabel = ctx.isTomorrow
    ? "Tomorrow's Date"
    : ctx.isYesterday
      ? "Yesterday's Date"
      : "Today's Date & Live Clock";

  return (
    <div
      id="live-date-weather-card"
      className="mb-5 grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      {/* Live Second-by-Second Date & Clock Panel */}
      <div className="p-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="inline-flex items-center gap-1.5 font-medium text-light-on-surface dark:text-dark-on-surface">
            <Calendar className="w-3.5 h-3.5 omni-accent-text" aria-hidden="true" />
            <span>{headingLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full omni-accent-bg animate-pulse" />
            <span>Live</span>
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="text-xl sm:text-2xl font-display font-medium tracking-tight text-light-on-surface dark:text-dark-on-surface">
            {dateLong}
          </div>
          <div className="text-xs font-mono text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {dateNumeric}
            {(ctx.isTomorrow || ctx.isYesterday) && ` (Today: ${currentDateNumeric})`}
          </div>
          <div className="pt-2 flex items-baseline gap-2">
            <Clock className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 self-center" aria-hidden="true" />
            <span
              id="live-answer-clock"
              className="text-2xl sm:text-3xl font-mono font-semibold tracking-tight tabular-nums text-light-on-surface dark:text-dark-on-surface"
            >
              {timeStr}
            </span>
            <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {tzAbbrev}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 text-xs">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {useLocalTz ? "Local device timezone" : activeTz || ctx.tz}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIs24Hour((v) => !v)}
              className="underline text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              {is24Hour ? "12h" : "24h"}
            </button>
            <button
              type="button"
              onClick={() => setUseLocalTz((v) => !v)}
              className="underline text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
            >
              {useLocalTz ? "Use IST" : "Use Local"}
            </button>
          </div>
        </div>
      </div>

      {/* Live Weather Panel */}
      <div className="p-5 rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-2 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span className="inline-flex items-center gap-1.5 font-medium text-light-on-surface dark:text-dark-on-surface truncate">
            <MapPin className="w-3.5 h-3.5 shrink-0 omni-accent-text" aria-hidden="true" />
            <span className="truncate">
              {weather ? `${weather.city}, ${weather.country}` : ctx.weatherCity}
            </span>
          </span>
          <button
            type="button"
            onClick={() => fetchWeather()}
            disabled={weatherLoading}
            title="Refresh live weather"
            className="inline-flex items-center gap-1 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${weatherLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>

        {weather ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-3xl font-mono font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {weather.currentTempC}°C
                </div>
                <div className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {weather.currentTempF}°F · {weather.condition}
                </div>
              </div>
              <WeatherIcon
                code={weather.weatherCode}
                className="w-10 h-10 text-light-on-surface dark:text-dark-on-surface shrink-0"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <div className="flex flex-col gap-0.5">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1">
                  <Thermometer className="w-3 h-3" aria-hidden="true" /> Feels
                </span>
                <span className="font-mono font-medium text-light-on-surface dark:text-dark-on-surface">
                  {weather.apparentTempC}°C
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1">
                  <Droplets className="w-3 h-3" aria-hidden="true" /> Humidity
                </span>
                <span className="font-mono font-medium text-light-on-surface dark:text-dark-on-surface">
                  {weather.humidity}%
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-1">
                  <Wind className="w-3 h-3" aria-hidden="true" /> Wind
                </span>
                <span className="font-mono font-medium text-light-on-surface dark:text-dark-on-surface">
                  {weather.windSpeedKmh} km/h
                </span>
              </div>
            </div>
          </div>
        ) : weatherError ? (
          <div className="py-4 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {weatherError}
          </div>
        ) : (
          <div className="py-4 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Loading live weather...
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>
            {todayForecast
              ? `Today: H ${todayForecast.maxTempC}°C / L ${todayForecast.minTempC}°C`
              : "Live conditions"}
          </span>
          <span>
            {weatherRefreshedAt ? `Updated ${weatherRefreshedAt}` : "Auto-updates every 5m"}
          </span>
        </div>
      </div>
    </div>
  );
}
