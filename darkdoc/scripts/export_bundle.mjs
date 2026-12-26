import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";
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

const WINGET_FFMPEG =
  "C:\\Users\\omkar\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe";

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

function findFfmpeg() {
  if (fs.existsSync(WINGET_FFMPEG)) return WINGET_FFMPEG;
  return "ffmpeg";
}

function runFfmpeg(ffmpegExe, ffArgs) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegExe, ffArgs, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let stderr = "";
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(`ffmpeg exited ${code}:\n${stderr.slice(-2000)}`));
    });
  });
}

function runCaptionAndHumanChecks(root, captionPath, youtubePath, keywords = "") {
  const pyExe = path.join(root, ".venv", "Scripts", "python.exe");
  if (!fs.existsSync(pyExe)) return {};

  const captionScript = path.join(root, ".agents", "skills", "ig-caption", "caption.py");
  const detectScript = path.join(root, ".agents", "skills", "ig-human", "detect.py");
  const out = {};

  if (fs.existsSync(captionPath) && fs.existsSync(captionScript)) {
    const cArgs = [captionScript, captionPath];
    if (keywords) cArgs.push("--keywords", keywords);
    const r = spawnSync(pyExe, cArgs, { encoding: "utf-8" });
    out.captionLint = (r.stdout || r.stderr || "").trim();
  }
  if (fs.existsSync(captionPath) && fs.existsSync(detectScript)) {
    const r = spawnSync(pyExe, [detectScript, captionPath], { encoding: "utf-8" });
    out.humanScore = (r.stdout || r.stderr || "").trim();
  }
  if (youtubePath && fs.existsSync(youtubePath) && fs.existsSync(detectScript)) {
    const r = spawnSync(pyExe, [detectScript, youtubePath], { encoding: "utf-8" });
    out.youtubeHumanScore = (r.stdout || r.stderr || "").trim();
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const slug = args.project || "ep01-sebi-ipo-reality";
  const workersCount = Math.max(1, Number(args.workers || 2));
  const textOnly = Boolean(args["text-only"]);

  const root = path.resolve(process.cwd());
  const distDir = path.join(root, "dist-darkdoc");
  const projDir = path.join(root, "darkdoc", "projects", slug);
  const cfgPath = path.join(projDir, "config.json");
  const scriptPath = path.join(projDir, "script.json");
  const bundleSrcPath = path.join(projDir, "bundle.json");
  const timingsPath = path.join(projDir, "audio", "timings.json");
  const audioPath = path.join(projDir, "audio", "master.m4a");

  // Self-contained per-video output bundle directory
  const bundleDir = path.join(root, "output", "darkdoc", slug);
  const outputMp4 = path.join(bundleDir, "video.mp4");
  const outputCover = path.join(bundleDir, "cover.png");
  const tmpDir = `C:\\Users\\omkar\\.gemini\\antigravity\\brain\\c514ef53-8109-423f-8b4d-bca1e51d849c\\scratch\\dd_enc_${slug}`;

  if (!textOnly) {
    if (!fs.existsSync(distDir)) {
      throw new Error(`Missing ${distDir}. Run 'npx vite build --config darkdoc/vite.config.js' first.`);
    }
    if (!fs.existsSync(audioPath) || !fs.existsSync(timingsPath)) {
      throw new Error(`Missing audio/master.m4a or audio/timings.json inside ${projDir}`);
    }
  }

  fs.mkdirSync(bundleDir, { recursive: true });
  fs.rmSync(tmpDir, { recursive: true, force: true });

  const config = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
  const timings = fs.existsSync(timingsPath)
    ? JSON.parse(fs.readFileSync(timingsPath, "utf-8"))
    : { duration: 0, beats: [] };
  const scriptJson = fs.existsSync(scriptPath) ? JSON.parse(fs.readFileSync(scriptPath, "utf-8")) : {};
  const bundleJson = fs.existsSync(bundleSrcPath) ? JSON.parse(fs.readFileSync(bundleSrcPath, "utf-8")) : {};

  const width = config.width || 1080;
  const height = config.height || 1920;
  const fps = config.fps || 30;
  const duration = Number(timings.duration);
  const totalFrames = Math.ceil(duration * fps);
  const bitrate = Number(config.bitrate || 11_000_000);

  if (!textOnly) {
    fs.mkdirSync(tmpDir, { recursive: true });
    const ffmpegExe = findFfmpeg();
    const startWall = Date.now();

    console.log(`Rendering bundle '${slug}' -> ${bundleDir} (${totalFrames} frames @ ${fps}fps)`);

    const chunkSize = Math.ceil(totalFrames / workersCount);
    const ranges = [];
    for (let w = 0; w < workersCount; w++) {
      const startFrame = w * chunkSize;
      const endFrame = Math.min(totalFrames, (w + 1) * chunkSize);
      if (startFrame < endFrame) {
      ranges.push({ workerId: w, startFrame, endFrame, segPath: path.join(tmpDir, `seg_${w}.h264`) });
    }
  }

  let completedFrames = 0;
  const segStreams = ranges.map((r) => fs.createWriteStream(r.segPath));

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
    if (req.method === "POST" && reqUrl.pathname === "/upload-h264") {
      const workerId = Number(reqUrl.searchParams.get("worker") || 0);
      const framesDelta = Number(reqUrl.searchParams.get("frames") || 0);
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        const buf = Buffer.concat(chunks);
        segStreams[workerId].write(buf, () => {
          completedFrames += framesDelta;
          const elapsed = (Date.now() - startWall) / 1000;
          const speedFps = completedFrames / Math.max(0.05, elapsed);
          console.log(
            `Encoded ${completedFrames}/${totalFrames} (${((completedFrames / totalFrames) * 100).toFixed(1)}%) | ${speedFps.toFixed(1)} fps`
          );
          res.writeHead(204);
          res.end();
        });
      });
      return;
    }

    const rel = path.normalize(reqUrl.pathname === "/" ? "index.html" : reqUrl.pathname.replace(/^\/+/, ""));
    let filePath = path.join(distDir, rel);
    if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distDir, "index.html");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address();
  const baseOrigin = `http://127.0.0.1:${port}`;
  const pageUrl = `${baseOrigin}/?project=${encodeURIComponent(slug)}&render=1`;

  const browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ["--disable-dev-shm-usage"],
  });

  const errors = [];

  try {
    const coverPage = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    coverPage.on("pageerror", (e) => errors.push(`cover pageerror: ${e.message}`));
    await coverPage.goto(pageUrl, { waitUntil: "networkidle" });
    await coverPage.waitForFunction(() => Boolean(window.__DARKDOC__) || Boolean(window.__DARKDOC_ERROR__));
    await coverPage.evaluate(() => window.__DARKDOC__.renderCover());
    await coverPage.screenshot({ path: outputCover, type: "png" });
    await coverPage.close();

    await Promise.all(
      ranges.map(async (range) => {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
        page.on("pageerror", (e) => errors.push(`worker ${range.workerId} pageerror: ${e.message}`));
        page.on("console", (m) => {
          if (m.type() === "error") errors.push(`worker ${range.workerId} console.error: ${m.text()}`);
        });

        await page.goto(pageUrl, { waitUntil: "networkidle" });
        await page.waitForFunction(() => Boolean(window.__DARKDOC__) || Boolean(window.__DARKDOC_ERROR__));

        await page.evaluate(
          async ({ origin, workerId, startFrame, endFrame, width: w, height: h, fps: rate, bitrate: br, dur }) => {
            const canvas = document.getElementById("stage");
            const ctx = canvas.getContext("2d", { willReadFrequently: true, alpha: false });
            let bufferedChunks = [];
            let bufferedBytes = 0;
            let emittedSinceUpload = 0;
            let encError = null;

            const uploadBatch = async () => {
              if (bufferedBytes === 0 && emittedSinceUpload === 0) return;
              const joined = new Uint8Array(bufferedBytes);
              const frameCount = emittedSinceUpload;
              let off = 0;
              for (const c of bufferedChunks) {
                joined.set(c, off);
                off += c.byteLength;
              }
              bufferedChunks = [];
              bufferedBytes = 0;
              emittedSinceUpload = 0;
              const res = await fetch(`${origin}/upload-h264?worker=${workerId}&frames=${frameCount}`, {
                method: "POST",
                body: joined,
                headers: { "Content-Type": "application/octet-stream" },
              });
              if (!res.ok) throw new Error(`upload-h264 failed (${res.status})`);
            };

            const encoder = new VideoEncoder({
              output: (chunk) => {
                const arr = new Uint8Array(chunk.byteLength);
                chunk.copyTo(arr);
                bufferedChunks.push(arr);
                bufferedBytes += arr.byteLength;
                emittedSinceUpload += 1;
              },
              error: (err) => {
                encError = String(err?.message || err);
              },
            });

            const baseCfg = {
              width: w,
              height: h,
              bitrate: br,
              framerate: rate,
              latencyMode: "quality",
              avc: { format: "annexb" },
            };
            const candidates = [
              { ...baseCfg, codec: "avc1.64002a", hardwareAcceleration: "prefer-software" },
              { ...baseCfg, codec: "avc1.4d402a", hardwareAcceleration: "prefer-software" },
              { ...baseCfg, codec: "avc1.64002a" },
            ];
            let chosenCfg = candidates[candidates.length - 1];
            for (const cand of candidates) {
              try {
                const sup = await VideoEncoder.isConfigSupported(cand);
                if (sup.supported) {
                  chosenCfg = sup.config || cand;
                  break;
                }
              } catch (_) {}
            }
            encoder.configure(chosenCfg);

            for (let frameIdx = startFrame; frameIdx < endFrame; frameIdx++) {
              if (encError) throw new Error(encError);
              const localIdx = frameIdx - startFrame;
              const t = Math.min(dur, frameIdx / rate);
              window.__DARKDOC__.renderFrame(t);

              const imgData = ctx.getImageData(0, 0, w, h);
              const vf = new VideoFrame(imgData.data, {
                format: "RGBA",
                codedWidth: w,
                codedHeight: h,
                timestamp: Math.round((localIdx * 1_000_000) / rate),
                duration: Math.round(1_000_000 / rate),
              });
              encoder.encode(vf, { keyFrame: localIdx % rate === 0 });
              vf.close();

              if (encoder.encodeQueueSize > 8) {
                await new Promise((r) => setTimeout(r, 2));
              }
              if (emittedSinceUpload >= 120 || bufferedBytes >= 1_500_000) {
                await uploadBatch();
              }
            }

            await encoder.flush();
            if (encError) throw new Error(encError);
            await uploadBatch();
            encoder.close();
          },
          {
            origin: baseOrigin,
            workerId: range.workerId,
            startFrame: range.startFrame,
            endFrame: range.endFrame,
            width,
            height,
            fps,
            bitrate,
            dur: duration,
          }
        );

        await page.close();
      })
    );

    await Promise.all(segStreams.map((ws) => new Promise((res) => ws.end(res))));
  } finally {
    await browser.close();
    server.close();
  }

  if (errors.length > 0) throw new Error(`WebCodecs render errors:\n${errors.join("\n")}`);

  const combinedH264 = path.join(tmpDir, "combined.h264");
  const outFd = fs.openSync(combinedH264, "w");
  try {
    for (const r of ranges) fs.writeSync(outFd, fs.readFileSync(r.segPath));
  } finally {
    fs.closeSync(outFd);
  }

    await runFfmpeg(ffmpegExe, [
      "-y", "-r", String(fps), "-f", "h264", "-i", combinedH264,
      "-i", audioPath, "-c:v", "copy", "-c:a", "copy", "-movflags", "+faststart", outputMp4,
    ]);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Export clean upload & social package files alongside video.mp4 and cover.png
  const captionPath = path.join(bundleDir, "caption.txt");
  if (bundleJson.captionText) {
    fs.writeFileSync(captionPath, bundleJson.captionText.trim() + "\n", "utf-8");
  }

  const youtubePath = path.join(bundleDir, "youtube.txt");
  const ytTitle = (bundleJson.youtubeTitle || config.title || slug).trim();
  const ytDesc = (bundleJson.youtubeDescription || bundleJson.captionText || "").trim();
  if (ytTitle || ytDesc) {
    const ytContent = [`TITLE (${ytTitle.length}/100 chars):`, ytTitle, "", "DESCRIPTION:", ytDesc, ""].join("\n");
    fs.writeFileSync(youtubePath, ytContent, "utf-8");
  }

  const lintResults = runCaptionAndHumanChecks(root, captionPath, youtubePath, bundleJson.keywords || "");

  const scriptLines = [
    `# ${config.title || slug}`,
    "",
    `- **Brand:** ${config.brandName || "BLACKLEDGER"} (${config.brandHandle || "@blackledger.in"})`,
    `- **Format:** Dark Documentary + 2.5D Motion Graphics (${width}x${height} @ ${fps}fps, ${duration.toFixed(2)}s)`,
    `- **Hook Formula:** ${bundleJson.hookFormula || "N/A"} (score: ${bundleJson.hookScore ?? "N/A"})`,
    "",
    "## Verified Sources",
    ...(bundleJson.sources || []).map((s) => `- ${s}`),
    "",
    "## Beat Sheet & Hinglish Voiceover",
    ...(timings.beats || []).map(
      (b, idx) =>
        `### Beat ${idx + 1}: ${b.id} (${b.start.toFixed(2)}s -> ${b.end.toFixed(2)}s)\n- **Visual / Caption Card:** ${b.caption}\n- **Spoken VO:** ${scriptJson.beats?.[idx]?.tts || b.caption}\n`
    ),
  ];
  fs.writeFileSync(path.join(bundleDir, "script_and_beats.md"), scriptLines.join("\n"), "utf-8");

  const engageLines = [
    `# Engagement & Upload Kit — ${slug}`,
    "",
    "## First Pinned Comment (`ig-comment`)",
    bundleJson.pinnedComment || "Drop your view in the comments.",
    "",
    "## Daily Companion IG Stories (`ig-story`, 4 frames)",
    ...(bundleJson.stories || []).map((st, idx) => `${idx + 1}. ${st}`),
    "",
    "## Keyword DM Auto-Reply (`ig-dm`)",
    bundleJson.dmReply || "Use keyword trigger only when viewers comment first.",
    "",
    "## Lint & Humanizer Output",
    "```text",
    lintResults.captionLint || "(not run)",
    "",
    lintResults.humanScore || "(not run)",
    "",
    "--- YouTube Description Detect ---",
    lintResults.youtubeHumanScore || "(not run)",
    "```",
  ];
  fs.writeFileSync(path.join(bundleDir, "engagement_kit.md"), engageLines.join("\n"), "utf-8");

  const metaOut = {
    slug,
    brand: config.brandName || "TRADEOBZ",
    handle: config.brandHandle || "@tradeobz",
    title: config.title,
    youtubeTitle: ytTitle,
    duration,
    fps,
    resolution: `${width}x${height}`,
    provider: timings.provider,
    voice: timings.voice,
    hookFormula: bundleJson.hookFormula || null,
    hookScore: bundleJson.hookScore || null,
    sources: bundleJson.sources || [],
    videoBytes: fs.existsSync(outputMp4) ? fs.statSync(outputMp4).size : 0,
    coverBytes: fs.existsSync(outputCover) ? fs.statSync(outputCover).size : 0,
    exportedAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(bundleDir, "metadata.json"), JSON.stringify(metaOut, null, 2), "utf-8");

  const mp4Mb = (metaOut.videoBytes / (1024 * 1024)).toFixed(2);
  console.log(`BUNDLE READY -> ${bundleDir} (video.mp4 ${mp4Mb} MB + cover.png + caption.txt + youtube.txt + script_and_beats.md + engagement_kit.md + metadata.json)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
