import React from "react";

export interface OmniSpiralLoaderProps {
  className?: string;
  fullScreen?: boolean;
  inline?: boolean;
  size?: "compact" | "md" | "lg" | number;
  theme?: "light" | "dark" | "auto";
  color?: string; // Optional direct stroke override
}

/**
 * Exact continuous Archimedean spiral vector path
 * ViewBox: 0 0 200 200 (Center: 100, 100)
 * 100% preservation of original curves, swirls, pointed end, proportions, angles, and orientation.
 */
const SPIRAL_PATH = `M 103.50 100.00 L 103.72 100.25 L 103.91 100.52 L 104.09 100.82 L 104.24 101.15 L 104.37 101.50 L 104.46 101.88 L 104.53 102.27 L 104.56 102.68 L 104.56 103.10 L 104.52 103.53 L 104.44 103.97 L 104.33 104.42 L 104.17 104.86 L 103.97 105.31 L 103.73 105.75 L 103.45 106.18 L 103.13 106.60 L 102.77 107.00 L 102.37 107.38 L 101.93 107.74 L 101.45 108.07 L 100.94 108.37 L 100.39 108.63 L 99.81 108.86 L 99.21 109.06 L 98.58 109.20 L 97.92 109.31 L 97.24 109.36 L 96.55 109.37 L 95.85 109.33 L 95.13 109.23 L 94.42 109.08 L 93.70 108.87 L 92.98 108.60 L 92.28 108.28 L 91.58 107.91 L 90.90 107.47 L 90.25 106.98 L 89.61 106.44 L 89.01 105.84 L 88.45 105.19 L 87.92 104.49 L 87.43 103.75 L 86.99 102.96 L 86.60 102.12 L 86.27 101.25 L 85.99 100.34 L 85.78 99.40 L 85.63 98.44 L 85.54 97.45 L 85.53 96.44 L 85.58 95.43 L 85.71 94.40 L 85.91 93.37 L 86.18 92.34 L 86.53 91.32 L 86.96 90.31 L 87.46 89.33 L 88.03 88.36 L 88.68 87.43 L 89.40 86.53 L 90.19 85.67 L 91.05 84.86 L 91.97 84.10 L 92.95 83.40 L 94.00 82.76 L 95.09 82.18 L 96.24 81.68 L 97.43 81.25 L 98.66 80.89 L 99.93 80.62 L 101.23 80.44 L 102.55 80.34 L 103.89 80.33 L 105.25 80.42 L 106.60 80.60 L 107.96 80.87 L 109.31 81.24 L 110.65 81.71 L 111.96 82.27 L 113.25 82.92 L 114.50 83.67 L 115.71 84.51 L 116.87 85.44 L 117.97 86.45 L 119.02 87.55 L 120.00 88.73 L 120.90 89.99 L 121.73 91.31 L 122.47 92.70 L 123.12 94.15 L 123.68 95.65 L 124.13 97.21 L 124.49 98.80 L 124.74 100.43 L 124.88 102.09 L 124.91 103.77 L 124.82 105.46 L 124.62 107.15 L 124.30 108.85 L 123.87 110.53 L 123.31 112.19 L 122.65 113.82 L 121.86 115.42 L 120.97 116.98 L 119.96 118.48 L 118.84 119.93 L 117.62 121.30 L 116.30 122.61 L 114.89 123.83 L 113.38 124.96 L 111.79 125.99 L 110.12 126.93 L 108.38 127.75 L 106.57 128.47 L 104.71 129.06 L 102.79 129.53 L 100.83 129.87 L 98.84 130.09 L 96.83 130.17 L 94.80 130.11 L 92.76 129.92 L 90.73 129.59 L 88.71 129.11 L 86.71 128.50 L 84.74 127.76 L 82.81 126.87 L 80.94 125.85 L 79.12 124.71 L 77.38 123.43 L 75.71 122.03 L 74.13 120.51 L 72.64 118.88 L 71.26 117.13 L 69.98 115.29 L 68.83 113.36 L 67.80 111.34 L 66.91 109.24 L 66.15 107.07 L 65.53 104.84 L 65.06 102.57 L 64.75 100.25 L 64.59 97.90 L 64.58 95.53 L 64.74 93.15 L 65.05 90.77 L 65.53 88.40 L 66.17 86.05 L 66.96 83.74 L 67.92 81.48 L 69.03 79.27 L 70.30 77.13 L 71.71 75.06 L 73.27 73.08 L 74.96 71.20 L 76.79 69.43 L 78.75 67.77 L 80.82 66.24 L 83.00 64.84 L 85.29 63.58 L 87.66 62.47 L 90.12 61.52 L 92.65 60.73 L 95.24 60.11 L 97.89 59.66 L 100.57 59.38 L 103.28 59.29 L 106.00 59.37 L 108.73 59.64 L 111.44 60.09 L 114.14 60.73 L 116.80 61.55 L 119.41 62.55 L 121.97 63.73 L 124.45 65.08 L 126.85 66.60 L 129.16 68.29 L 131.36 70.14 L 133.44 72.14 L 135.39 74.28 L 137.21 76.57 L 138.88 78.98 L 140.39 81.51 L 141.73 84.15 L 142.91 86.88 L 143.90 89.70 L 144.71 92.60 L 145.32 95.56 L 145.74 98.56 L 145.96 101.60 L 145.97 104.67 L 145.78 107.74 L 145.39 110.81 L 144.78 113.86 L 143.98 116.88 L 142.96 119.85 L 141.75 122.76 L 140.34 125.60 L 138.73 128.35 L 136.94 131.00 L 134.97 133.53 L 132.82 135.94 L 130.50 138.21 L 128.03 140.33 L 125.41 142.29 L 122.66 144.08 L 119.77 145.69 L 116.78 147.11 L 113.68 148.34 L 110.49 149.36 L 107.23 150.16 L 103.91 150.76 L 100.54 151.13 L 97.13 151.27 L 93.71 151.19 L 90.29 150.88 L 86.89 150.34 L 83.51 149.58 L 80.17 148.58 L 76.90 147.36 L 73.70 145.92 L 70.59 144.26 L 67.59 142.39 L 64.70 140.32 L 61.95 138.05 L 59.34 135.59 L 56.90 132.96 L 54.62 130.15 L 52.53 127.19 L 50.63 124.08 L 48.93 120.84 L 47.45 117.48 L 46.19 114.02 L 45.16 110.46 L 44.37 106.83 L 43.82 103.14 L 43.51 99.41 L 43.45 95.65 L 43.64 91.88 L 44.08 88.11 L 44.78 84.37 L 45.72 80.67 L 46.92 77.03 L 48.36 73.46 L 50.04 69.98 L 51.96 66.61 L 54.10 63.36 L 56.46 60.25 L 59.04 57.29 L 61.82 54.49 L 64.78 51.88 L 67.93 49.47 L 71.24 47.26 L 74.71 45.26 L 78.31 43.50 L 82.04 41.97 L 85.87 40.69 L 89.80 39.67 L 93.79 38.90 L 97.85 38.40 L 101.94 38.17 L 106.06 38.21 L 110.18 38.53 L 114.28 39.12 L 118.35 39.99 L 122.36 41.12 L 126.31 42.53 L 130.17 44.21 L 133.92 46.14 L 137.54 48.32 L 141.03 50.75 L 144.36 53.42 L 147.51 56.31 L 150.48 59.42 L 153.24 62.72 L 155.78 66.22 L 158.10 69.88 L 160.17 73.71 L 161.99 77.68 L 163.55 81.78 L 164.84 85.98 L 165.84 90.28 L 166.57 94.64 L 167.00 99.06 L 167.14 103.52 L 166.98 107.99 L 166.52 112.45 L 165.77 116.89 L 164.72 121.28 L 163.37 125.60 L 161.74 129.84 L 159.82 133.98 L 157.62 137.99 L 155.15 141.86 L 152.43 145.57 L 149.45 149.11 L 146.23 152.44 L 142.79 155.57 L 139.14 158.47 L 135.29 161.13 L 131.26 163.53 L 127.07 165.67 L 122.73 167.53 L 118.26 169.11 L 113.68 170.38 L 109.01 171.36 L 104.28 172.02 L 99.49 172.37 L 94.68 172.40 L 89.87 172.11 L 85.06 171.50 L 80.30 170.57 L 75.59 169.32 L 70.96 167.75 L 66.43 165.88 L 62.03 163.70 L 57.76 161.23 L 53.66 158.47 L 49.73 155.44 L 46.01 152.14 L 42.50 148.59 L 39.23 144.80 L 36.20 140.80 L 33.44 136.59 L 30.96 132.19 L 28.77 127.63 L 26.89 122.91 L 25.31 118.07 L 24.06 113.12 L 23.13 108.08 L 22.54 102.98 L 22.29 97.83 L 22.38 92.66 L 22.82 87.50 L 23.60 82.36 L 24.72 77.27 L 26.19 72.25 L 27.98 67.33 L 30.11 62.52 L 32.56 57.86 L 35.32 53.35 L 38.38 49.02 L 41.73 44.90 L 45.36 40.99 L 49.25 37.33 L 53.38 33.92 L 57.75 30.78 L 62.33 27.94 L 67.09 25.39 L 72.04 23.17 L 77.13 21.27 L 82.35 19.71 L 87.67 18.49 L 93.08 17.63 L 98.55 17.13 L 104.06 16.99 L 109.58 17.22 L 115.08 17.82 L 120.55 18.78 L 125.96 20.11`;

/**
 * OmniSpiralLoader: Genuinely Transparent Loading Indicator
 * 
 * Requirements:
 * - Genuine transparency: sits directly on the page's existing background (galaxy, black, white, gray, etc.)
 * - No black rectangle, no white rectangle, no solid background color behind the logo
 * - No background-colored boxes, borders, shadows, or extra decorations
 * - In dark mode / galaxy theme: uses pure white (#FFFFFF) spiral
 * - In light mode: uses pure black (#000000) spiral with the exact same shape
 * - Size: Compact, ~28–36 px on mobile and 36–44 px on desktop (default 32px mobile, 40px desktop)
 * - Centered horizontally and vertically within its loading area
 * - Smooth, continuous rotation around center at ~1.75s per rotation
 * - Respects prefers-reduced-motion accessibility preference
 * - Only displayed during real loading operations
 */
export default function OmniSpiralLoader({
  className = "",
  fullScreen = false,
  inline = false,
  size = "md",
  theme = "auto",
  color,
}: OmniSpiralLoaderProps) {
  // Determine stroke color strictly based on requirements:
  // - Direct color override if specified
  // - White (#FFFFFF) in dark mode / galaxy backdrop
  // - Black (#000000) in light mode
  // - "auto": dynamically reads document/parent theme or defaults to white for galaxy theme
  let strokeColor = "#FFFFFF";
  if (color) {
    strokeColor = color;
  } else if (theme === "light") {
    strokeColor = "#000000";
  } else if (theme === "dark") {
    strokeColor = "#FFFFFF";
  } else {
    // "auto" detection
    if (typeof document !== "undefined" && document.documentElement.classList.contains("light")) {
      strokeColor = "#000000";
    } else {
      strokeColor = "#FFFFFF";
    }
  }

  // Dimension scale:
  // Mobile ~28–36px, Desktop ~36–44px
  let sizeClass = "w-8 h-8 sm:w-10 sm:h-10"; // 32px mobile, 40px desktop
  let customStyleSize: React.CSSProperties = {};

  if (typeof size === "number") {
    customStyleSize = { width: `${size}px`, height: `${size}px` };
    sizeClass = "";
  } else if (size === "compact") {
    sizeClass = "w-7 h-7 sm:w-8 sm:h-8"; // 28px mobile, 32px desktop
  } else if (size === "lg") {
    sizeClass = "w-9 h-9 sm:w-11 sm:h-11"; // 36px mobile, 44px desktop
  }

  // Full-screen dedicated loading overlay (100% transparent container sitting directly over page)
  if (fullScreen) {
    return (
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center select-none bg-transparent pointer-events-none ${className}`}
        role="status"
        aria-label="Loading..."
        data-testid="omni-spiral-loader-fullscreen"
      >
        <div
          className={`${sizeClass} flex items-center justify-center shrink-0 pointer-events-auto`}
          style={customStyleSize}
        >
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full overflow-visible omni-spiral-loader-spinning"
            style={{
              transformOrigin: "center center",
            }}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={SPIRAL_PATH}
              fill="none"
              stroke={strokeColor}
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  // Compact inline loader (e.g., inside chat messages, buttons, narrow bars) - 100% transparent container
  if (inline) {
    return (
      <div
        className={`inline-flex items-center justify-center select-none bg-transparent ${className}`}
        role="status"
        aria-label="Loading..."
        data-testid="omni-spiral-loader-inline"
      >
        <div
          className={`${sizeClass} flex items-center justify-center shrink-0`}
          style={customStyleSize}
        >
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full overflow-visible omni-spiral-loader-spinning"
            style={{
              transformOrigin: "center center",
            }}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={SPIRAL_PATH}
              fill="none"
              stroke={strokeColor}
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    );
  }

  // Standard loading area for response cards, tools, search view - 100% transparent container sitting directly on page
  return (
    <div
      className={`w-full flex items-center justify-center select-none py-8 sm:py-12 px-4 bg-transparent ${className}`}
      role="status"
      aria-label="Loading..."
      data-testid="omni-spiral-loader-area"
    >
      <div
        className={`${sizeClass} flex items-center justify-center shrink-0`}
        style={customStyleSize}
      >
        <svg
          viewBox="0 0 200 200"
          className="w-full h-full overflow-visible omni-spiral-loader-spinning"
          style={{
            transformOrigin: "center center",
          }}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d={SPIRAL_PATH}
            fill="none"
            stroke={strokeColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
