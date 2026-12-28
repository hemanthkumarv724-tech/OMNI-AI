import React, { useState, useEffect } from "react";

/**
 * Subtle Professional Galaxy Background
 * 
 * - Preserves OMNI's dark galaxy aesthetic and visual identity
 * - Subtle, deep space navy/midnight base (#020617, #050A24)
 * - Gentle, low-opacity indigo and violet nebula gradients
 * - Soft, non-distracting starry points
 * - Free of excessive glowing effects, neon lines, or floating particle clutter
 * - Ensures foreground content and search results are crystal clear and easy to read
 */
export default function FuturisticBackground() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    let rafId: number;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      targetX = ((e.clientX / window.innerWidth) - 0.5) * 8;
      targetY = ((e.clientY / window.innerHeight) - 0.5) * 8;
    };

    const updateLoop = () => {
      currentX += (targetX - currentX) * 0.03;
      currentY += (targetY - currentY) * 0.03;
      setOffset({ x: currentX, y: currentY });
      rafId = requestAnimationFrame(updateLoop);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    rafId = requestAnimationFrame(updateLoop);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div 
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none bg-light-surface dark:bg-dark-surface"
      aria-hidden="true"
    >
      {/* 1. Deep Space Midnight Navy Base */}
      <div 
        className="absolute inset-0"
        style={{
          background: "radial-gradient(ellipse 130% 100% at 50% 0%, #07133D 0%, #040920 40%, #020617 80%, #01040F 100%)"
        }}
      />

      {/* 2. Soft, low-contrast atmospheric nebulae */}
      <div 
        className="absolute inset-0 transition-transform duration-500 ease-out"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`
        }}
      >
        {/* Subtle Upper-Left Indigo Glow */}
        <div 
          className="absolute -top-[10%] left-[10%] w-[600px] h-[500px] rounded-full blur-[140px] opacity-20 pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(18,61,255,0.4) 0%, rgba(106,44,255,0.2) 50%, transparent 80%)"
          }}
        />

        {/* Subtle Center-Right Violet Glow */}
        <div 
          className="absolute top-[20%] -right-[5%] w-[650px] h-[600px] rounded-full blur-[150px] opacity-18 pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(124,60,255,0.3) 0%, rgba(14,24,64,0.4) 60%, transparent 85%)"
          }}
        />

        {/* Subtle Bottom Ambient Depth */}
        <div 
          className="absolute -bottom-[15%] left-[20%] right-[20%] h-[400px] rounded-full blur-[160px] opacity-15 pointer-events-none"
          style={{
            background: "radial-gradient(ellipse at center, rgba(0,200,255,0.25) 0%, rgba(18,61,255,0.15) 50%, transparent 80%)"
          }}
        />
      </div>

      {/* 3. Subtle Static Star Field (clean, non-flashing, non-distracting) */}
      <svg className="absolute inset-0 w-full h-full opacity-35" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="star-soft" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* Distributed quiet star points */}
        <circle cx="8%" cy="14%" r="1" fill="#ffffff" opacity="0.6" />
        <circle cx="15%" cy="28%" r="0.8" fill="#cbe5ff" opacity="0.4" />
        <circle cx="22%" cy="9%" r="1.2" fill="#ffffff" opacity="0.7" />
        <circle cx="34%" cy="22%" r="0.9" fill="#ffffff" opacity="0.5" />
        <circle cx="48%" cy="11%" r="1" fill="#cbe5ff" opacity="0.6" />
        <circle cx="62%" cy="18%" r="0.8" fill="#ffffff" opacity="0.4" />
        <circle cx="75%" cy="8%" r="1.2" fill="#ffffff" opacity="0.7" />
        <circle cx="88%" cy="25%" r="0.9" fill="#cbe5ff" opacity="0.5" />
        <circle cx="94%" cy="15%" r="1" fill="#ffffff" opacity="0.6" />
        <circle cx="5%" cy="55%" r="0.8" fill="#ffffff" opacity="0.4" />
        <circle cx="18%" cy="68%" r="1" fill="#cbe5ff" opacity="0.5" />
        <circle cx="28%" cy="82%" r="0.9" fill="#ffffff" opacity="0.4" />
        <circle cx="42%" cy="60%" r="1.1" fill="#ffffff" opacity="0.5" />
        <circle cx="55%" cy="75%" r="0.8" fill="#cbe5ff" opacity="0.4" />
        <circle cx="70%" cy="62%" r="1" fill="#ffffff" opacity="0.6" />
        <circle cx="82%" cy="85%" r="0.8" fill="#ffffff" opacity="0.4" />
        <circle cx="91%" cy="58%" r="1.2" fill="#cbe5ff" opacity="0.6" />
        <circle cx="80%" cy="40%" r="0.9" fill="#ffffff" opacity="0.5" />
        <circle cx="12%" cy="88%" r="0.8" fill="#ffffff" opacity="0.3" />
        <circle cx="68%" cy="92%" r="1" fill="#cbe5ff" opacity="0.5" />
      </svg>

      {/* 4. Soft Vignette to anchor content readability */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(circle at center, transparent 40%, rgba(2, 6, 23, 0.6) 100%)"
        }}
      />
    </div>
  );
}
