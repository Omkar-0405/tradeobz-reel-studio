import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const ROOT = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT, "dist");
const TIMINGS_PATH = path.join(ROOT, "audio", "timings.json");
const AUDIO_PATH = path.join(ROOT, "audio", "master.m4a");
const OUTPUT_DIR = path.join(ROOT, "output");
const OUTPUT_MP4 = path.join(OUTPUT_DIR, "nifty_50_17dec_whiteboard3d.mp4");
const OUTPUT_COVER = path.join(OUTPUT_DIR, "nifty_50_17dec_whiteboard3d_cover.png");
const TMP_ENC_DIR =
  "C:\\Users\\omkar\\.gemini\\antigravity\\brain\\c514ef53-8109-423f-8b4d-bca1e51d849c\\scratch\\three_enc_dec17";

const FPS = 30;
const WIDTH = 1080;
const HEIGHT = 1920;
const BITRATE = 10_000_000;
const WORKERS = 3;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function findChromeExecutable() {
  for (const p of [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ]) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function findFfmpegExecutable() {
  const wingetFfmpeg =
    "C:\\Users\\omkar\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.1-full_build\\bin\\ffmpeg.exe";
  if (fs.existsSync(wingetFfmpeg)) return wingetFfmpeg;
  return "ffmpeg";
}

function runFfmpeg(ffmpegExe, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegExe, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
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
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error(`Missing build directory ${DIST_DIR}; run 'npx vite build' first.`);
  }
  if (!fs.existsSync(TIMINGS_PATH) || !fs.existsSync(AUDIO_PATH)) {
    throw new Error("Missing audio/timings.json or audio/master.m4a.");
  }

  const timings = JSON.parse(fs.readFileSync(TIMINGS_PATH, "utf-8"));
  const duration = Number(timings.duration);
  const totalFrames = Math.ceil(duration * FPS);

  fs.rmSync(TMP_ENC_DIR, { recursive: true, force: true });
  fs.mkdirSync(TMP_ENC_DIR, { recursive: true });
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const ffmpegExe = findFfmpegExecutable();
  const startWall = Date.now();

  console.log(
    `Encoding ${totalFrames} frames (${duration.toFixed(2)}s @ ${FPS}fps, ${WIDTH}x${HEIGHT}) via ${WORKERS} WebCodecs H.264 workers`
  );

  const chunkSize = Math.ceil(totalFrames / WORKERS);
  const ranges = [];
  for (let w = 0; w < WORKERS; w++) {
    const startFrame = w * chunkSize;
    const endFrame = Math.min(totalFrames, (w + 1) * chunkSize);
    if (startFrame < endFrame) {
      ranges.push({ workerId: w, startFrame, endFrame, segPath: path.join(TMP_ENC_DIR, `seg_${w}.h264`) });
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

    const safeRel = path.normalize(reqUrl.pathname === "/" ? "index.html" : reqUrl.pathname.replace(/^\/+/, ""));
    let filePath = path.join(DIST_DIR, safeRel);
    if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, "index.html");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const { port } = server.address();
  const baseOrigin = `http://127.0.0.1:${port}`;
  const pageUrl = `${baseOrigin}/?render=1`;

  const browser = await chromium.launch({
    executablePath: findChromeExecutable(),
    headless: true,
    args: ["--enable-webgl", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"],
  });

  const errors = [];

  try {
    // 1. Capture caption-free Hero Cover PNG
    const coverPage = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
    coverPage.on("pageerror", (e) => errors.push(`cover pageerror: ${e.message}`));
    await coverPage.goto(pageUrl, { waitUntil: "networkidle" });
    await coverPage.waitForFunction(() => Boolean(window.__REEL__));
    await coverPage.evaluate(() => document.fonts.ready);
    await coverPage.evaluate(() => window.__REEL__.renderCover());
    await coverPage.screenshot({ path: OUTPUT_COVER, type: "png" });
    await coverPage.close();
    console.log(`Saved hero cover -> ${OUTPUT_COVER}`);

    // 2. Encode parallel H.264 Annex B segments via WebCodecs
    await Promise.all(
      ranges.map(async (range) => {
        const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
        page.on("pageerror", (e) => errors.push(`worker ${range.workerId} pageerror: ${e.message}`));
        page.on("console", (m) => {
          if (m.type() === "error") errors.push(`worker ${range.workerId} console.error: ${m.text()}`);
        });

        await page.goto(pageUrl, { waitUntil: "networkidle" });
        await page.waitForFunction(() => Boolean(window.__REEL__));
        await page.evaluate(() => document.fonts.ready);

        await page.evaluate(
          async ({ origin, workerId, startFrame, endFrame, width: w, height: h, fps: rate, bitrate: br, dur }) => {
            const canvas = window.__REEL__.canvas;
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
              hardwareAcceleration: "prefer-software",
              latencyMode: "quality",
              avc: { format: "annexb" },
            });

            for (let frameIdx = startFrame; frameIdx < endFrame; frameIdx++) {
              if (encError) throw new Error(encError);
              const localIdx = frameIdx - startFrame;
              const t = Math.min(dur, frameIdx / rate);
              window.__REEL__.setTime(t);

              const vf = new VideoFrame(canvas, {
                timestamp: Math.round((localIdx * 1_000_000) / rate),
                duration: Math.round(1_000_000 / rate),
              });
              encoder.encode(vf, { keyFrame: localIdx % rate === 0 });
              vf.close();

              if (encoder.encodeQueueSize > 8) {
                await new Promise((r) => setTimeout(r, 2));
              }

              if (emittedSinceUpload >= 60 || bufferedBytes >= 1_500_000) {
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
            width: WIDTH,
            height: HEIGHT,
            fps: FPS,
            bitrate: BITRATE,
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

  const combinedH264 = path.join(TMP_ENC_DIR, "combined.h264");
  const outFd = fs.openSync(combinedH264, "w");
  try {
    for (const r of ranges) {
      fs.writeSync(outFd, fs.readFileSync(r.segPath));
    }
  } finally {
    fs.closeSync(outFd);
  }

  console.log(`Muxing H.264 + AAC -> ${OUTPUT_MP4}...`);
  await runFfmpeg(ffmpegExe, [
    "-y",
    "-r",
    String(FPS),
    "-f",
    "h264",
    "-i",
    combinedH264,
    "-i",
    AUDIO_PATH,
    "-c:v",
    "copy",
    "-c:a",
    "copy",
    "-movflags",
    "+faststart",
    OUTPUT_MP4,
  ]);

  fs.rmSync(TMP_ENC_DIR, { recursive: true, force: true });

  const totalSec = ((Date.now() - startWall) / 1000).toFixed(2);
  const mp4Mb = (fs.statSync(OUTPUT_MP4).size / (1024 * 1024)).toFixed(2);
  const coverKb = (fs.statSync(OUTPUT_COVER).size / 1024).toFixed(1);
  console.log(`DONE in ${totalSec}s! Video: ${OUTPUT_MP4} (${mp4Mb} MB) | Cover: ${OUTPUT_COVER} (${coverKb} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
