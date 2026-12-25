import React, { useState, useEffect, useRef } from "react";
import { Clock, Globe, ChevronDown, Check, WifiOff, RefreshCw } from "lucide-react";

export interface LiveClockProps {
  className?: string;
  compact?: boolean;
  theme?: "light" | "dark";
  selectedTimezone?: string;
  onTimezoneChange?: (tz: string) => void;
  showFormatToggle?: boolean;
}

export interface TimezoneOption {
  code: string;
  label: string;
  city: string;
  region: string;
  utcOffset: string;
}

export const COMMON_TIMEZONES: TimezoneOption[] = [
  { code: "Asia/Kolkata", label: "India Standard Time (IST)", city: "New Delhi / Kolkata", region: "Asia", utcOffset: "UTC+05:30" },
  { code: "local", label: "Local Device Time", city: "Local System", region: "Device", utcOffset: "Auto" },
  { code: "UTC", label: "UTC (Universal Coordinated Time)", city: "UTC", region: "Global", utcOffset: "UTC+00:00" },
  { code: "America/New_York", label: "New York (EDT / EST)", city: "New York", region: "Americas", utcOffset: "UTC-04:00" },
  { code: "America/Los_Angeles", label: "San Francisco / LA (PDT / PST)", city: "Los Angeles", region: "Americas", utcOffset: "UTC-07:00" },
  { code: "Europe/London", label: "London (BST / GMT)", city: "London", region: "Europe", utcOffset: "UTC+01:00" },
  { code: "Europe/Paris", label: "Paris / Berlin (CEST / CET)", city: "Paris", region: "Europe", utcOffset: "UTC+02:00" },
  { code: "Asia/Tokyo", label: "Tokyo (JST)", city: "Tokyo", region: "Asia-Pacific", utcOffset: "UTC+09:00" },
  { code: "Asia/Dubai", label: "Dubai (GST)", city: "Dubai", region: "Middle East", utcOffset: "UTC+04:00" },
  { code: "Asia/Singapore", label: "Singapore (SGT)", city: "Singapore", region: "Asia", utcOffset: "UTC+08:00" },
  { code: "Australia/Sydney", label: "Sydney (AEST / AEDT)", city: "Sydney", region: "Oceania", utcOffset: "UTC+11:00" },
  { code: "America/Toronto", label: "Toronto (EDT / EST)", city: "Toronto", region: "Americas", utcOffset: "UTC-04:00" },
  { code: "America/Chicago", label: "Chicago (CDT / CST)", city: "Chicago", region: "Americas", utcOffset: "UTC-05:00" },
];

export default function LiveClock({
  className = "",
  compact = false,
  selectedTimezone,
  onTimezoneChange,
  showFormatToggle = true,
}: LiveClockProps) {
  const [activeTz, setActiveTz] = useState<string>(selectedTimezone || "Asia/Kolkata");
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [is24Hour, setIs24Hour] = useState<boolean>(false);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [serverSynced, setServerSynced] = useState<boolean>(false);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);
  const [isOffline, setIsOffline] = useState<boolean>(typeof navigator !== "undefined" ? !navigator.onLine : false);

  const containerRef = useRef<HTMLDivElement>(null);

  const syncWithServer = async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setIsOffline(true);
      return;
    }
    try {
      const startMs = Date.now();
      const res = await fetch("/api/time");
      if (!res.ok) throw new Error("Time API unavailable");
      const data = await res.json();
      const endMs = Date.now();
      const roundTrip = (endMs - startMs) / 2;

      const serverNow = data.timestamp + roundTrip;
      const offset = serverNow - Date.now();
      setClockOffsetMs(offset);
      setServerSynced(true);
      setIsOffline(false);
    } catch {
      setServerSynced(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      syncWithServer();
    };
    const handleOffline = () => {
      setIsOffline(true);
      setServerSynced(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    syncWithServer();
    const syncInterval = setInterval(syncWithServer, 240000);
    return () => clearInterval(syncInterval);
  }, []);

  useEffect(() => {
    const tick = () => {
      setCurrentTime(new Date(Date.now() + clockOffsetMs));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [clockOffsetMs]);

  useEffect(() => {
    if (selectedTimezone && selectedTimezone !== activeTz) {
      setActiveTz(selectedTimezone);
    }
  }, [selectedTimezone]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectTimezone = (code: string) => {
    setActiveTz(code);
    if (onTimezoneChange) onTimezoneChange(code);
    setDropdownOpen(false);
  };

  const tzParam = activeTz === "local" ? undefined : activeTz;

  let timeString = "";
  let dateDDMMYYYY = "";
  let dayOfWeek = "";
  let tzAbbrev = "";

  try {
    timeString = new Intl.DateTimeFormat("en-US", {
      timeZone: tzParam,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: !is24Hour,
    }).format(currentTime);

    const dayNum = new Intl.DateTimeFormat("en-GB", { timeZone: tzParam, day: "2-digit" }).format(currentTime);
    const monthNum = new Intl.DateTimeFormat("en-GB", { timeZone: tzParam, month: "2-digit" }).format(currentTime);
    const yearNum = new Intl.DateTimeFormat("en-GB", { timeZone: tzParam, year: "numeric" }).format(currentTime);
    dateDDMMYYYY = `${dayNum}/${monthNum}/${yearNum}`;

    dayOfWeek = new Intl.DateTimeFormat("en-US", {
      timeZone: tzParam,
      weekday: "long",
    }).format(currentTime);

    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tzParam,
      timeZoneName: "short",
    }).formatToParts(currentTime);
    const tzPart = parts.find((p) => p.type === "timeZoneName");
    tzAbbrev = tzPart ? tzPart.value : activeTz === "local" ? "Local" : "IST";
  } catch {
    timeString = currentTime.toLocaleTimeString();
    dateDDMMYYYY = currentTime.toLocaleDateString();
    dayOfWeek = "Today";
    tzAbbrev = "UTC";
  }

  const activeOption = COMMON_TIMEZONES.find((t) => t.code === activeTz) || {
    code: activeTz,
    label: activeTz,
    city: activeTz.split("/").pop()?.replace("_", " ") || activeTz,
    region: "",
    utcOffset: "",
  };

  if (compact) {
    return (
      <div ref={containerRef} className={`relative inline-flex items-center ${className}`}>
        <button
          type="button"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer select-none whitespace-nowrap"
          title={`${dayOfWeek}, ${dateDDMMYYYY} · ${timeString} ${tzAbbrev} (${activeOption.label})`}
          aria-label="Real-Time Synchronized Clock"
        >
          {isOffline ? (
            <WifiOff className="w-3.5 h-3.5 text-warning shrink-0" />
          ) : (
            <Clock className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
          )}
          <span className="font-mono text-[13px] font-medium tabular-nums">{timeString}</span>
        </button>

        {dropdownOpen && (
          <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-3 w-72 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface shadow-lg p-3 z-50">
            <div className="pb-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant mb-2">
              <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">World Clock</span>
                <span>{isOffline ? "Offline" : serverSynced ? "Synced" : "Local time"}</span>
              </div>
              <div className="text-sm font-medium mt-1.5 flex items-baseline justify-between gap-2">
                <span className="tabular-nums">{dayOfWeek}, {dateDDMMYYYY}</span>
                <button
                  type="button"
                  onClick={() => setIs24Hour(!is24Hour)}
                  className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface underline cursor-pointer shrink-0"
                >
                  {is24Hour ? "12h" : "24h"}
                </button>
              </div>
              <div className="text-xs font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {timeString} {tzAbbrev} · {activeOption.utcOffset || activeOption.label}
              </div>
            </div>

            <div className="text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1 px-1">
              Timezone
            </div>

            <div className="max-h-56 overflow-y-auto space-y-0.5">
              {COMMON_TIMEZONES.map((tz) => {
                const isSelected = activeTz === tz.code;
                return (
                  <button
                    key={tz.code}
                    type="button"
                    onClick={() => handleSelectTimezone(tz.code)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-semibold"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    }`}
                  >
                    <div className="flex flex-col truncate pr-2">
                      <span className="truncate">{tz.city}</span>
                      <span className="text-[11px] opacity-75 truncate">{tz.label}</span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative p-4 sm:p-5 rounded-lg border bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface ${className}`}
      id="omni-live-clock-widget"
    >
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center shrink-0">
            {isOffline ? (
              <WifiOff className="w-5 h-5 text-warning" />
            ) : (
              <Clock className="w-5 h-5 text-light-on-surface dark:text-dark-on-surface" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span className="font-medium text-light-on-surface dark:text-dark-on-surface">Live clock</span>
              <span aria-hidden="true">·</span>
              <span>{isOffline ? "Offline device time" : serverSynced ? "Synchronized" : "Local device time"}</span>
              {showFormatToggle && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setIs24Hour(!is24Hour)}
                    className="underline hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
                  >
                    {is24Hour ? "Switch to 12h" : "Switch to 24h"}
                  </button>
                </>
              )}
            </div>

            <div className="text-2xl sm:text-3xl font-mono font-semibold tracking-tight tabular-nums flex items-baseline gap-2 mt-0.5">
              <span>{timeString}</span>
              <span className="text-xs font-sans font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {tzAbbrev}
              </span>
            </div>

            <div className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 flex items-center gap-2 tabular-nums">
              <span className="font-medium text-light-on-surface dark:text-dark-on-surface">{dayOfWeek}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{dateDDMMYYYY}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">{activeOption.label}</span>
            </div>
          </div>
        </div>

        <div className="relative w-full md:w-auto">
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="w-full md:w-auto flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-full text-xs font-medium border bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 truncate">
              <Globe className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
              <div className="flex flex-col text-left truncate">
                <span className="font-semibold truncate">{activeOption.city}</span>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">{activeOption.utcOffset || activeOption.label}</span>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 ml-1" />
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-72 rounded-lg bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant shadow-lg p-2 z-50">
              <div className="px-2 py-1.5 text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant border-b border-light-outline-variant dark:border-dark-outline-variant mb-1 flex items-center justify-between">
                <span>Select Timezone</span>
                <button
                  type="button"
                  onClick={syncWithServer}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Sync
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-0.5">
                {COMMON_TIMEZONES.map((tz) => {
                  const isSelected = activeTz === tz.code;
                  return (
                    <button
                      key={tz.code}
                      type="button"
                      onClick={() => handleSelectTimezone(tz.code)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-semibold"
                          : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container hover:text-light-on-surface dark:hover:text-dark-on-surface"
                      }`}
                    >
                      <div className="flex flex-col truncate pr-2">
                        <span>{tz.city}</span>
                        <span className="text-[11px] opacity-75 truncate">{tz.label} ({tz.utcOffset})</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
