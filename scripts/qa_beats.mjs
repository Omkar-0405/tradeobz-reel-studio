import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const CHROME_EXE = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const DIST_DIR = path.resolve("dist");
const AUDIO_DIR = path.resolve("audio");
const QA_DIR =
  process.argv[2] ||
  "C:\\Users\\omkar\\.gemini\\antigravity\\brain\\c514ef53-8109-423f-8b4d-bca1e51d849c\\scratch\\qa_frames_dec17";

fs.mkdirSync(QA_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function startDistServer() {
  const server = http.createServer((req, res) => {
    const cleanPath = (req.url || "/").split("?")[0];
    const rel = cleanPath === "/" ? "index.html" : cleanPath.replace(/^\/+/, "");
    const filePath = path.join(DIST_DIR, rel);
    if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/?render=1` });
    });
  });
}

async function main() {
  const { server, url } = await startDistServer();
  const errors = [];
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: CHROME_EXE,
      headless: true,
      args: ["--enable-webgl", "--ignore-gpu-blocklist", "--no-sandbox"],
    });
    const page = await browser.newPage({
      viewport: { width: 1080, height: 1920 },
      deviceScaleFactor: 1,
    });

    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });
    page.on("response", (res) => {
      if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => Boolean(window.__REEL__));
    await page.evaluate(() => document.fonts.ready);

    // Export exact rapid-hand stroke intervals from DirectorTimeline -> audio/stroke_intervals.json
    const strokeIntervals = await page.evaluate(() => window.__REEL__.getStrokeIntervals());
    fs.writeFileSync(path.join(AUDIO_DIR, "stroke_intervals.json"), JSON.stringify(strokeIntervals, null, 2));
    console.log(`Saved ${strokeIntervals.length} active stroke intervals -> audio/stroke_intervals.json`);

    // 1. Capture High-Density Frame 1 @ t = 0.00s
    await page.evaluate(() => window.__REEL__.setTime(0.0));
    await page.screenshot({ path: path.join(QA_DIR, "00_frame1_t0.png") });
    console.log("Captured 00_frame1_t0.png @ t=0.00s");

    // 2. Capture all 12 beats + active hand mid-stroke sample + hand-exit check
    const beats = await page.evaluate(() => window.__REEL__.beats);
    for (const b of beats) {
      // Sample mid-beat where key motion/labels are visible
      const tMid = b.start + Math.min(b.duration * 0.52, Math.max(0.45, b.duration - 0.55));
      await page.evaluate((t) => window.__REEL__.setTime(t), tMid);
      const outPath = path.join(QA_DIR, `${String(b.index + 1).padStart(2, "0")}_${b.id}.png`);
      await page.screenshot({ path: outPath });
      const state = await page.evaluate(() => window.__REEL__.getState());
      console.log(
        `Beat ${String(b.index).padStart(2, "0")} (${b.id}) @ ${tMid.toFixed(2)}s -> handVis=${state.handVisible} draw=${state.handDrawing} caption="${state.caption}"`
      );
    }

    // 3. Verify Fast Hand active stroke moment & clean post-exit unobscured check
    const sFirst = strokeIntervals[1]; // magnet pull
    await page.evaluate((t) => window.__REEL__.setTime(t), (sFirst.start + sFirst.end) * 0.5);
    const activeHandState = await page.evaluate(() => window.__REEL__.getState());
    await page.screenshot({ path: path.join(QA_DIR, "97_hand_mid_stroke.png") });

    await page.evaluate((t) => window.__REEL__.setTime(t), sFirst.end + 0.28);
    const exitHandState = await page.evaluate(() => window.__REEL__.getState());
    console.log(
      `Hand Stroke/Exit QA (${sFirst.id}): midDrawing=${activeHandState.handDrawing}, postExitVisible=${exitHandState.handVisible}`
    );
    if (!activeHandState.handDrawing || exitHandState.handVisible) {
      errors.push(`Hand rig exit check failed: midDrawing=${activeHandState.handDrawing}, postExitVisible=${exitHandState.handVisible}`);
    }

    // 4. Verify Hero Cover
    await page.evaluate(() => window.__REEL__.renderCover());
    await page.screenshot({ path: path.join(QA_DIR, "98_hero_cover.png") });

    // 5. Reverse-seek determinism @ t = 24.5s
    await page.evaluate(() => window.__REEL__.setTime(54.0));
    await page.evaluate(() => window.__REEL__.setTime(24.5));
    const stateA = await page.evaluate(() => window.__REEL__.getState());
    const bufA = await page.screenshot();

    await page.evaluate(() => window.__REEL__.setTime(4.0));
    await page.evaluate(() => window.__REEL__.setTime(24.5));
    const stateB = await page.evaluate(() => window.__REEL__.getState());
    const bufB = await page.screenshot();

    const seekOk = bufA.equals(bufB) && JSON.stringify(stateA) === JSON.stringify(stateB);
    console.log(`Reverse-seek determinism @ 24.50s: ${seekOk ? "PASS" : "FAIL"}`);
    if (!seekOk) errors.push("Reverse-seek determinism failed");

    console.log(`Total browser/WebGL errors: ${errors.length}`);
    if (errors.length > 0) {
      console.error(errors.join("\n"));
      process.exitCode = 1;
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
