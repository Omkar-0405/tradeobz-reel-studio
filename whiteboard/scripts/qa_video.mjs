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
  ".svg": "image/svg+xml",
  ".png": "image/png",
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
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const slug = args.project || "nifty-50-trap-or-breakout";
  const root = path.resolve(process.cwd());
  const distDir = path.join(root, "dist-whiteboard");
  const cfgPath = path.join(root, "whiteboard", "projects", slug, "config.json");

  if (!fs.existsSync(distDir)) {
    throw new Error(`Missing ${distDir}. Run: npx vite build --config whiteboard/vite.config.js`);
  }
  const config = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
  const width = config.width || 1080;
  const height = config.height || 1920;

  const qaOut = `C:\\Users\\omkar\\.gemini\\antigravity\\brain\\c514ef53-8109-423f-8b4d-bca1e51d849c\\scratch\\wb_qa_${slug}`;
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
  const overlaps = [];

  try {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => Boolean(window.__WHITEBOARD__) || Boolean(window.__WHITEBOARD_ERROR__));

    const initErr = await page.evaluate(() => window.__WHITEBOARD_ERROR__ || null);
    if (initErr) throw new Error(initErr);

    const meta = await page.evaluate(() => ({
      duration: window.__WHITEBOARD__.duration,
      beats: window.__WHITEBOARD__.beats,
      contactIntervals: window.__WHITEBOARD__.getContactIntervals
        ? window.__WHITEBOARD__.getContactIntervals()
        : [],
    }));

    const contactOut = path.join(root, "whiteboard", "projects", slug, "audio", "contact_intervals.json");
    if (meta.contactIntervals.length > 0 && fs.existsSync(path.dirname(contactOut))) {
      fs.writeFileSync(contactOut, JSON.stringify(meta.contactIntervals, null, 2));
      console.log(`Saved ${meta.contactIntervals.length} pen-contact intervals -> ${contactOut}`);
    }

    console.log(`QA checking ${meta.beats.length} beats for '${slug}' (${width}x${height}, ${meta.duration.toFixed(2)}s)`);

    for (let i = 0; i < meta.beats.length; i++) {
      const b = meta.beats[i];
      const mid = (b.start + Math.min(b.speechEnd || b.end, b.end)) * 0.5;
      const report = await page.evaluate((t) => {
        window.__WHITEBOARD__.renderFrame(t);
        return window.__WHITEBOARD__.getLayoutReport(t);
      }, mid);

      const safeName = `${String(i).padStart(2, "0")}_${b.id}.png`;
      await page.screenshot({ path: path.join(qaOut, safeName), type: "png" });

      if (report.captionStickmanOverlap) {
        overlaps.push(`${safeName} (${mid.toFixed(2)}s)`);
      }
      if (report.stickmanBounds && report.stickmanBounds.right > width * 0.88) {
        console.warn(`Safe-margin warning: Stickman enters right 12% zone at ${safeName}`);
      }
      const stickInfo = report.stickmanState
        ? `pose=${report.stickmanState.pose}(mouth=${report.stickmanState.mouth})`
        : "none";
      const camInfo = report.camera ? `zoom=${report.camera.zoom.toFixed(2)}x` : "zoom=1.00x";
      const brandInfo = report.brandLoaded ? "brand=OK" : "brand=MISSING";
      console.log(
        `Beat ${String(i).padStart(2, "0")} (${b.id}) @ ${mid.toFixed(2)}s -> overlap=${report.captionStickmanOverlap}, ${camInfo}, pen=${report.penPhase}, stick=${stickInfo}, ${brandInfo}`
      );
      if (config.brandLogo !== false && !report.brandLoaded) {
        errors.push(`TRADEOBZ brand assets failed to load at ${safeName}`);
      }
    }

    // Cover PNG QA
    const customCoverPath = path.join(root, "whiteboard", "projects", slug, "cover_custom.png");
    if (fs.existsSync(customCoverPath)) {
      fs.copyFileSync(customCoverPath, path.join(qaOut, "cover_preview.png"));
      console.log("Captured cover_preview.png (custom override)");
    } else {
      await page.evaluate(() => window.__WHITEBOARD__.renderCover());
      await page.screenshot({ path: path.join(qaOut, "cover_preview.png"), type: "png" });
      console.log("Captured cover_preview.png");
    }

    // Full-frame multi-region determinism audit (checks active strokes, Stickman poses, pen, and captions on forward & reverse seeks)
    const sampleFrameHash = async (t) => {
      const payload = await page.evaluate((timeVal) => {
        window.__WHITEBOARD__.renderFrame(timeVal);
        const bytes = window.__WHITEBOARD__.getRgbaBytes();
        const stride = 64;
        const sampled = new Uint8Array(Math.ceil(bytes.length / stride));
        for (let i = 0, j = 0; i < bytes.length; i += stride, j++) {
          sampled[j] = bytes[i];
        }
        return {
          samples: Array.from(sampled),
          report: window.__WHITEBOARD__.getLayoutReport(timeVal),
        };
      }, t);
      return (
        crypto.createHash("sha256").update(Uint8Array.from(payload.samples)).digest("hex") +
        "|" +
        JSON.stringify(payload.report)
      );
    };

    const probeA = Math.min(meta.duration * 0.35, 19.3);
    const probeB = Math.min(meta.duration * 0.72, 65.5);
    const probeC = Math.min(meta.duration * 0.90, 91.2);

    const directA = await sampleFrameHash(probeA);
    const directB = await sampleFrameHash(probeB);
    const directC = await sampleFrameHash(probeC);

    // Reverse seek from end -> 0.2s -> probeA/probeC, and forward jump 0.1s -> probeB
    await page.evaluate((d) => window.__WHITEBOARD__.setTime(d), meta.duration);
    await page.evaluate(() => window.__WHITEBOARD__.setTime(0.2));
    const reverseA = await sampleFrameHash(probeA);
    const reverseC = await sampleFrameHash(probeC);

    await page.evaluate(() => window.__WHITEBOARD__.setTime(0.1));
    const forwardB = await sampleFrameHash(probeB);

    const deterministic = directA === reverseA && directB === forwardB && directC === reverseC;
    console.log(
      `Forward & reverse-seek determinism (@ ${probeA.toFixed(2)}s, ${probeB.toFixed(2)}s & ${probeC.toFixed(2)}s): ${
        deterministic ? "PASS" : "FAIL"
      }`
    );
    console.log(`Caption/Stickman overlaps: ${overlaps.length ? overlaps.join(", ") : "0"}`);
    console.log(`Total browser errors: ${errors.length}`);
    console.log(`QA frames dir: ${qaOut}`);

    if (!deterministic || errors.length > 0) {
      throw new Error(`QA failed: deterministic=${deterministic}, errors=${errors.join("; ")}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
