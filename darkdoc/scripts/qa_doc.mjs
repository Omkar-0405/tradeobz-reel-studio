import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { chromium } from "playwright";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      args[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    }
  }
  return args;
}

function findChrome() {
  for (const p of [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ]) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function startDistServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || "/").split("?")[0];
      const rel = path.normalize(reqPath === "/" ? "index.html" : reqPath.replace(/^\/+/, ""));
      let filePath = path.join(distDir, rel);
      if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(distDir, "index.html");
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const slug = args.project || "ep01-sebi-ipo-reality";
  const root = path.resolve(process.cwd());
  const distDir = path.join(root, "dist-darkdoc");
  const cfgPath = path.join(root, "darkdoc", "projects", slug, "config.json");

  if (!fs.existsSync(distDir)) {
    throw new Error(`Missing ${distDir}. Run: npx vite build --config darkdoc/vite.config.js`);
  }
  const config = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
  const width = config.width || 1080;
  const height = config.height || 1920;

  const qaOut = `C:\\Users\\omkar\\.gemini\\antigravity\\brain\\c514ef53-8109-423f-8b4d-bca1e51d849c\\scratch\\dd_qa_${slug}`;
  fs.rmSync(qaOut, { recursive: true, force: true });
  fs.mkdirSync(qaOut, { recursive: true });

  const { server, port } = await startDistServer(distDir);
  const url = `http://127.0.0.1:${port}/?project=${encodeURIComponent(slug)}&render=1`;

  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });

  const errors = [];
  const safeFailures = [];

  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => Boolean(window.__DARKDOC__) || Boolean(window.__DARKDOC_ERROR__));

    const initErr = await page.evaluate(() => window.__DARKDOC_ERROR__ || null);
    if (initErr) throw new Error(initErr);

    const meta = await page.evaluate(() => ({
      duration: window.__DARKDOC__.duration,
      beats: window.__DARKDOC__.beats,
    }));

    console.log(`QA checking ${meta.beats.length} beats for '${slug}' (${width}x${height}, ${meta.duration.toFixed(2)}s)`);

    for (let i = 0; i < meta.beats.length; i++) {
      const b = meta.beats[i];
      const mid = (b.start + Math.min(b.speechEnd || b.end, b.end)) * 0.5;
      const report = await page.evaluate((t) => {
        window.__DARKDOC__.renderFrame(t);
        return window.__DARKDOC__.getLayoutReport(t);
      }, mid);

      const safeName = `${String(i).padStart(2, "0")}_${b.id}.png`;
      await page.screenshot({ path: path.join(qaOut, safeName), type: "png" });

      if (!report.captionsInsideSafeZone) {
        safeFailures.push(`${safeName} (${mid.toFixed(2)}s)`);
      }
      console.log(
        `Beat ${String(i).padStart(2, "0")} (${b.id}) @ ${mid.toFixed(2)}s -> safe=${report.captionsInsideSafeZone}, zoom=${(report.camera?.zoom ?? 1).toFixed(2)}x, plates=${report.platesLoaded}`
      );
    }

    await page.evaluate(() => window.__DARKDOC__.renderCover());
    await page.screenshot({ path: path.join(qaOut, "cover_preview.png"), type: "png" });
    console.log("Captured cover_preview.png");

    // Forward & reverse seek determinism check
    const checkTimes = [meta.duration * 0.35, meta.duration * 0.72, 0.25];
    const grabHashes = async () => {
      const hashes = [];
      for (const ct of checkTimes) {
        await page.evaluate((t) => window.__DARKDOC__.renderFrame(t), ct);
        const png = await page.screenshot({ type: "png" });
        hashes.push(crypto.createHash("md5").update(png).digest("hex").slice(0, 12));
      }
      return hashes;
    };
    const fwd = await grabHashes();
    checkTimes.reverse();
    const rev = (await grabHashes()).reverse();
    const deterministic = fwd.every((h, i) => h === rev[i]);
    console.log(`Determinism forward/reverse: ${deterministic ? "PASS" : "FAIL"} (${fwd.join(", ")})`);
    if (!deterministic) errors.push("Determinism failed on reverse seek.");

    if (safeFailures.length > 0) errors.push(`Caption safe-zone violations: ${safeFailures.join(", ")}`);
    console.log(`Total browser errors: ${errors.length}`);
    console.log(`QA frames dir: ${qaOut}`);
    if (errors.length > 0) throw new Error(errors.join("\n"));
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
