import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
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

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const slug = args.project || "nifty-50-trap-or-breakout";
  const workersCount = Math.max(1, Number(args.workers || 3));

  const root = path.resolve(process.cwd());
  const distDir = path.join(root, "dist-whiteboard");
  const projDir = path.join(root, "whiteboard", "projects", slug);
  const cfgPath = path.join(projDir, "config.json");
  const timingsPath = path.join(projDir, "audio", "timings.json");
  const audioPath = path.join(projDir, "audio", "master.m4a");
  const outputDir = path.join(root, "output");
  const outputMp4 = path.join(outputDir, `${slug}.mp4`);
  const outputCover = path.join(outputDir, `${slug}_cover.png`);
  const tmpDir = `C:\\Users\\omkar\\.gemini\\antigravity\\brain\\c514ef53-8109-423f-8b4d-bca1e51d849c\\scratch\\wb_enc_${slug}`;

  if (!fs.existsSync(distDir)) {
    throw new Error(`Missing ${distDir}. Run 'npx vite build --config whiteboard/vite.config.js' first.`);
  }
  if (!fs.existsSync(audioPath) || !fs.existsSync(timingsPath)) {
    throw new Error(`Missing audio/master.m4a or audio/timings.json inside ${projDir}`);
  }

  fs.mkdirSync(outputDir, { recursive: true });
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const config = JSON.parse(fs.readFileSync(cfgPath, "utf-8"));
  const timings = JSON.parse(fs.readFileSync(timingsPath, "utf-8"));
  const width = config.width || 1080;
  const height = config.height || 1920;
  const fps = config.fps || 30;
  const duration = Number(timings.duration);
  const totalFrames = Math.ceil(duration * fps);
  const bitrate = Number(config.bitrate || 10_000_000);

  const ffmpegExe = findFfmpeg();
  const startWall = Date.now();

  console.log(
    `Encoding ${totalFrames} frames (${duration.toFixed(2)}s @ ${fps}fps, ${width}x${height}) via ${workersCount} WebCodecs H.264 workers`
  );

  // Split total frames into GOP-aligned worker segments (every segment starts with an IDR keyframe!)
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
          const eta = Math.max(0, (totalFrames - completedFrames) / Math.max(0.01, speedFps));
          console.log(
            `Encoded ${completedFrames}/${totalFrames} frames (${((completedFrames / totalFrames) * 100).toFixed(
              1
            )}%) | ${speedFps.toFixed(1)} fps | ETA ${eta.toFixed(0)}s`
          );
          res.writeHead(204);
          res.end();
        });
      });
      return;
    }

    const rel = path.normalize(
      reqUrl.pathname === "/" ? "index.html" : reqUrl.pathname.replace(/^\/+/, "")
    );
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
    // 1. Preserve custom cover override (`cover_custom.png`) or capture caption-free Hero Cover PNG
    const customCoverPath = path.join(projDir, "cover_custom.png");
    if (fs.existsSync(customCoverPath)) {
      fs.copyFileSync(customCoverPath, outputCover);
      console.log(`Preserved custom hero cover -> ${outputCover}`);
    } else {
      const coverPage = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: 1,
      });
      coverPage.on("pageerror", (e) => errors.push(`cover pageerror: ${e.message}`));
      await coverPage.goto(pageUrl, { waitUntil: "networkidle" });
      await coverPage.waitForFunction(() => Boolean(window.__WHITEBOARD__) || Boolean(window.__WHITEBOARD_ERROR__));
      await coverPage.evaluate(() => window.__WHITEBOARD__.renderCover());
      await coverPage.screenshot({ path: outputCover, type: "png" });
      await coverPage.close();
      console.log(`Saved hero cover -> ${outputCover}`);
    }

    // 2. Encode GOP-aligned H.264 Annex B segments across parallel WebCodecs workers
    await Promise.all(
      ranges.map(async (range) => {
        const page = await browser.newPage({
          viewport: { width, height },
          deviceScaleFactor: 1,
        });
        page.on("pageerror", (e) => errors.push(`worker ${range.workerId} pageerror: ${e.message}`));
        page.on("console", (m) => {
          if (m.type() === "error") errors.push(`worker ${range.workerId} console.error: ${m.text()}`);
        });

        await page.goto(pageUrl, { waitUntil: "networkidle" });
        await page.waitForFunction(() => Boolean(window.__WHITEBOARD__) || Boolean(window.__WHITEBOARD_ERROR__));

        await page.evaluate(
          async ({ origin, workerId, startFrame, endFrame, width: w, height: h, fps: rate, bitrate: br, dur }) => {
            const canvas = document.getElementById("stage");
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

            encoder.configure({
              codec: "avc1.64002a",
              width: w,
              height: h,
              bitrate: br,
              framerate: rate,
              latencyMode: "quality",
              avc: { format: "annexb" },
            });

            for (let frameIdx = startFrame; frameIdx < endFrame; frameIdx++) {
              if (encError) throw new Error(encError);
              const localIdx = frameIdx - startFrame;
              const t = Math.min(dur, frameIdx / rate);
              window.__WHITEBOARD__.renderFrame(t);

              const vf = new VideoFrame(canvas, {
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

  if (errors.length > 0) {
    throw new Error(`Errors during WebCodecs render:\n${errors.join("\n")}`);
  }

  // Merge Annex B segments + fast-copy mux with normalized -14 LUFS AAC audio (sub-second FFmpeg mux!)
  const combinedH264 = path.join(tmpDir, "combined.h264");
  const outFd = fs.openSync(combinedH264, "w");
  try {
    for (const r of ranges) {
      fs.writeSync(outFd, fs.readFileSync(r.segPath));
    }
  } finally {
    fs.closeSync(outFd);
  }

  console.log(`Muxing H.264 + AAC -> ${outputMp4}...`);
  await runFfmpeg(ffmpegExe, [
    "-y",
    "-r",
    String(fps),
    "-f",
    "h264",
    "-i",
    combinedH264,
    "-i",
    audioPath,
    "-c:v",
    "copy",
    "-c:a",
    "copy",
    "-movflags",
    "+faststart",
    outputMp4,
  ]);

  fs.rmSync(tmpDir, { recursive: true, force: true });

  const totalSec = ((Date.now() - startWall) / 1000).toFixed(2);
  const mp4Mb = (fs.statSync(outputMp4).size / (1024 * 1024)).toFixed(2);
  const coverKb = (fs.statSync(outputCover).size / 1024).toFixed(1);
  console.log(`DONE in ${totalSec}s! Video: ${outputMp4} (${mp4Mb} MB) | Cover: ${outputCover} (${coverKb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
