import React from "react";
import OmniSpiralLoader from "./OmniSpiralLoader";

interface ThreeDotLoaderProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  theme?: "light" | "dark" | "auto";
}

/**
 * Legacy loader wrapper now routed directly to transparent OmniSpiralLoader:
 * "The loading indicator must sit directly on the page's existing background.
 * In dark mode, the white logo should remain visible. If light mode is supported,
 * use a black version of the same logo with exactly the same shape."
 */
export default function ThreeDotLoader({ 
  className = "", 
  size = "md",
  theme = "auto"
}: ThreeDotLoaderProps) {
  const spiralSize = size === "sm" ? "compact" : size === "lg" ? "lg" : "md";
  return (
    <OmniSpiralLoader 
      className={className} 
      inline={size === "sm"} 
      size={spiralSize} 
      theme={theme}
    />
  );
}
