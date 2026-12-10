// =========================================================================
// Generator config.js berbasis Environment Variables (Twelve-Factor III: Config)
// Membaca file .env (jika ada) atau process.env lalu menulis config.js
// =========================================================================
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const apiBaseUrl = process.env.API_BASE_URL || "http://localhost:8000";
const appEnv = process.env.APP_ENV || "development";

const content = `// =========================================================================
// Konfigurasi Endpoint Backend CafeFlow (Generated from Environment Config)
// =========================================================================
const API_BASE_URL = ${JSON.stringify(apiBaseUrl)};
const APP_ENV = ${JSON.stringify(appEnv)};
`;

fs.writeFileSync(path.join(__dirname, "config.js"), content, "utf8");
console.log(`[CafeFlow Config] config.js diperbarui -> API_BASE_URL=${apiBaseUrl}, APP_ENV=${appEnv}`);
