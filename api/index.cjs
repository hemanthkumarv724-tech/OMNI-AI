process.env.OMNI_SERVERLESS = "true";

const { createApp } = require("../dist/server.cjs");

let appPromise = null;

module.exports = async function handler(req, res) {
  try {
    if (!appPromise) {
      appPromise = createApp();
    }
    const app = await appPromise;
    return app(req, res);
  } catch (err) {
    console.error("Serverless handler error:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Server initialization failed. Please try again." }));
    }
  }
};
