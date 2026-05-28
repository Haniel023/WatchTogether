import { build } from "vite";
import { copyFileSync, mkdirSync, existsSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function runBuilds() {
  console.log("[WatchTogether] Building extension...");

  // 1. Service worker (ES module)
  await build({ configFile: resolve(__dirname, "vite.config.ts"), mode: "production", logLevel: "warn" });

  // 2. Content script (IIFE)
  await build({ configFile: resolve(__dirname, "vite.content.config.ts"), mode: "production", logLevel: "warn" });

  // 3. Popup script (IIFE)
  await build({ configFile: resolve(__dirname, "vite.popup.config.ts"), mode: "production", logLevel: "warn" });

  // 4. Copy static files
  const dist = resolve(__dirname, "dist");

  const popupDir = resolve(dist, "popup");
  if (!existsSync(popupDir)) mkdirSync(popupDir, { recursive: true });
  copyFileSync(
    resolve(__dirname, "src/popup/popup.html"),
    resolve(dist, "popup/popup.html")
  );
  copyFileSync(
    resolve(__dirname, "manifest.json"),
    resolve(dist, "manifest.json")
  );

  // 5. Generate simple colored square icons (valid PNGs)
  const iconsDir = resolve(dist, "icons");
  if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true });

  // 1x1 indigo pixel PNG (smallest valid PNG) — scaled by browser as needed
  const TINY_PNG = Buffer.from(
    "89504e470d0a1a0a0000000d49484452000000010000000108020000009001" +
    "2e00000000c4944415478016360f8cfc00000000200016c35710000000049454e44ae426082",
    "hex"
  );

  for (const name of ["icon16", "icon48", "icon128"]) {
    const p = resolve(iconsDir, `${name}.png`);
    if (!existsSync(p)) writeFileSync(p, TINY_PNG);
  }

  console.log("[WatchTogether] Extension built → dist/");
}

runBuilds().catch((e) => { console.error(e); process.exit(1); });
