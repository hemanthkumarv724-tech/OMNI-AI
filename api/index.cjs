process.env.OMNI_SERVERLESS = "true";

const { createApp } = require("./_server.cjs");

let appPromise = null;

function restoreApiUrl(req) {
  const rawUrl = req.url || "/";
  const parsed = new URL(rawUrl, "http://localhost");
  const omniPath = parsed.searchParams.get("__omni_path");

  if (omniPath !== null) {
    parsed.searchParams.delete("__omni_path");
    const cleanPath = omniPath.replace(/^\/+/, "");
    const remainingSearch = parsed.searchParams.toString();
    req.url = `/api/${cleanPath}${remainingSearch ? `?${remainingSearch}` : ""}`;
    return;
  }

  // Fallback for proxies passing original URI header
  const originalHeader =
    req.headers["x-vercel-original-url"] ||
    req.headers["x-forwarded-uri"];
  if (typeof originalHeader === "string" && originalHeader.startsWith("/api/")) {
    req.url = originalHeader;
  }
}

module.exports = async function handler(req, res) {
  try {
    restoreApiUrl(req);
    if (!appPromise) {
      appPromise = createApp();
    }
    const app = await appPromise;
    return app(req, res);
  } catch (err) {
    console.error(JSON.stringify({
      level: "error",
      event: "serverless_init_failed",
      endpoint: req?.url || "/api",
      message: err?.message || "Unknown initialization error",
      timestamp: new Date().toISOString()
    }));
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({
        error: "Server initialization failed. Please try again.",
        category: "internal_error"
      }));
    }
  }
};
