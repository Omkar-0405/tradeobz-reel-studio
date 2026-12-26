import fs from "node:fs";
import path from "node:path";
import http from "node:http";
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

export const V2_TEST_CASES = [
  {
    id: "01_bse_fee_news",
    spec: {
      topic: "BSE Transaction Fee Update & Stock Rally",
      headline: "BSE +8%\nFEE SHOCK!",
      date: "JAN 1, 2027",
      keyPoints: [
        "CASH -20% | ₹375 → ₹300",
        "F&O +9.2% | ₹3,250 → ₹3,550",
      ],
      curiosityHook: "₹5,100 ↑ TARGET?",
      category: "news-impact",
      brand: "TRADEOBZ",
      variationSeed: 2027,
      layoutVariant: 0,
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "02_nifty_3_paths",
    spec: {
      topic: "NIFTY 50 Market Analysis",
      headline: "3 PATHS, 1 TRAP!",
      date: "17 DEC 2026",
      keyPoints: [
        "BULLISH TARGET → 26150+",
        "SIDEWAYS RANGE",
        "BEARISH MOVE → 25347",
      ],
      pivotLabel: "KEY LEVEL: 25547",
      marketContext: "Three possible market scenarios",
      curiosityHook: "WHICH PATH?",
      category: "market-analysis",
      brand: "TRADEOBZ",
      variationSeed: 1726,
      layoutVariant: 0,
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "03_liquidity_sweep",
    spec: {
      topic: "Liquidity Sweep Explained",
      headline: "LIQUIDITY SWEEP\nSTOP HUNT TRAP!",
      date: "SMART MONEY",
      keyPoints: [
        "Weak Low: Retail Stops Trapped",
        "Strong Support: Bedrock Reversal ↑",
      ],
      curiosityHook: "REAL OR FAKEOUT?",
      category: "trading-concept",
      brand: "TRADEOBZ",
      variationSeed: 3102,
      layoutVariant: 0,
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "04_psychology_fomo",
    spec: {
      topic: "Trading Psychology: FOMO Mistake",
      headline: "STOP CHASING\nFOMO CANDLES!",
      date: "TRADER MISTAKE",
      keyPoints: [
        "Buying Top = Trap Liquidity",
        "2 Losses = Close Terminal",
      ],
      curiosityHook: "DO YOU DO THIS?",
      category: "psychology",
      brand: "TRADEOBZ",
      variationSeed: 4099,
      layoutVariant: 0,
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "05_educational_breakout",
    spec: {
      topic: "Breakout Strategy Education",
      headline: "HOW TO TRADE\nBREAKOUTS!",
      date: "3 PRO RULES",
      keyPoints: [
        "Spot tight range box",
        "Confirm candle close above lid",
        "Enter on retest with tight SL",
      ],
      curiosityHook: "SAVE THIS RULEBOOK!",
      category: "educational",
      brand: "TRADEOBZ",
      variationSeed: 5501,
      layoutVariant: 0,
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "06_bull_vs_bear",
    spec: {
      topic: "NIFTY 50 Call vs Put",
      headline: "NIFTY 50\nCALL vs PUT!",
      date: "18 DEC 2026",
      pivotLabel: "25,706 PIVOT",
      keyPoints: [
        "CALL @ 25,726 | 25,785 → 25,820",
        "PUT < 25,706 | 25,547 → 25,467",
      ],
      ruleTag: "15m RULE!",
      curiosityHook: "CALL or PUT?",
      category: "bull-vs-bear",
      brand: "TRADEOBZ",
      variationSeed: 6818,
      layoutVariant: 0,
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "07_nifty_debug_wireframe",
    spec: {
      topic: "NIFTY 50 Market Analysis",
      headline: "3 PATHS, 1 TRAP!",
      date: "17 DEC 2026",
      keyPoints: [
        "Weak support: 25547",
        "Strong support: 25467-25347",
        "Bullish target: 26150",
      ],
      pivotLabel: "25547 LEVEL",
      category: "market-analysis",
      variationSeed: 1726,
      layoutVariant: 0,
      debug: true,
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "08_legacy_compat_rules_2027",
    spec: {
      tag: "7 DAYS LEFT IN 2026",
      headlineTop: "STOP BLOWING",
      headlineBottom: "YOUR ACCOUNT!",
      preset: "crash-to-breakout",
      crashLabel: "BLOWN SL! ✕",
      breakoutLabel: "3 RULES FOR 2027 ↑",
      badges: [
        { text: "1. SL HUNT FIRST", tone: "red-outline" },
        { text: "2. 2 LOSS = QUIT", tone: "red-solid" },
        { text: "3. WEEKEND SECRET ???", tone: "curiosity" },
      ],
      ctaSticker: "SAVE BEFORE MONDAY!",
      output: { width: 1080, height: 1920, format: "png" },
    },
  },
  {
    id: "09_aspect_16x9_landscape",
    spec: {
      topic: "NIFTY 50 Market Analysis",
      headline: "3 PATHS, 1 TRAP!",
      date: "17 DEC 2026",
      keyPoints: [
        "Bullish Target → 26150+",
        "Sideways Range",
        "Bearish Move → 25347",
      ],
      curiosityHook: "WHICH PATH?",
      category: "market-analysis",
      variationSeed: 1726,
      output: { width: 1920, height: 1080, format: "png" },
    },
  },
];

async function main() {
  const outArgIdx = process.argv.indexOf("--out-dir");
  const outDir =
    outArgIdx >= 0 && process.argv[outArgIdx + 1]
      ? path.resolve(process.argv[outArgIdx + 1])
      : `C:\\Users\\omkar\\.gemini\\antigravity\\brain\\c514ef53-8109-423f-8b4d-bca1e51d849c\\scratch\\covers_v2_qa`;

  const distDir = path.resolve(process.cwd(), "dist-whiteboard");
  if (!fs.existsSync(distDir)) {
    throw new Error(`Missing ${distDir}. Run 'npx vite build --config whiteboard/vite.config.js' first.`);
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const { server, port } = await startDistServer(distDir);
  const url = `http://127.0.0.1:${port}/?project=nifty-28dec-monday-alert&render=1`;

  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });

  const errors = [];
  const reports = [];

  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
    });

    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => Boolean(window.__WHITEBOARD__) || Boolean(window.__WHITEBOARD_ERROR__));

    for (const tc of V2_TEST_CASES) {
      const w = tc.spec.output?.width || 1080;
      const h = tc.spec.output?.height || 1920;
      await page.setViewportSize({ width: w, height: h });

      const report = await page.evaluate((spec) => window.__WHITEBOARD__.renderCover(spec), tc.spec);
      const pngPath = path.join(outDir, `${tc.id}.png`);
      await page.screenshot({ path: pngPath, type: "png" });

      reports.push({ id: tc.id, report });
      console.log(
        `${tc.id} -> layout=${report.layoutId}(v${report.variant}), chart=${report.chartKind}, pose=${report.stickmanPose}, valid=${report.valid}, overlaps=${report.overlaps.length}, nums=[${(report.verifiedNumbers || []).join(", ")}]`
      );
      if (!report.valid) {
        errors.push(`${tc.id} overlap detected: ${report.overlaps.join(", ")}`);
      }
    }

    fs.writeFileSync(path.join(outDir, "reports.json"), JSON.stringify(reports, null, 2));
    console.log(`Saved ${V2_TEST_CASES.length} covers + reports.json -> ${outDir}`);
    if (errors.length) {
      throw new Error(`Cover QA failed:\n${errors.join("\n")}`);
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
