import { DarkDocPlayer, loadImage } from "./engine/DarkDocPlayer.js";
import { DarkBrandWatermark } from "./engine/DarkBrandWatermark.js";

const configModules = import.meta.glob("./projects/*/config.json");
const timingModules = import.meta.glob("./projects/*/audio/timings.json");
const sceneModules = import.meta.glob("./projects/*/scene.js");
const assetModules = import.meta.glob("./projects/*/assets/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
});

async function init() {
  const params = new URLSearchParams(window.location.search);
  const slug = params.get("project") || "ep01-sebi-ipo-reality";
  const renderMode = params.get("render") === "1";

  const cfgKey = `./projects/${slug}/config.json`;
  const timingKey = `./projects/${slug}/audio/timings.json`;
  const sceneKey = `./projects/${slug}/scene.js`;

  if (!configModules[cfgKey] || !sceneModules[sceneKey]) {
    throw new Error(`Project '${slug}' not found under darkdoc/projects/`);
  }

  const configMod = await configModules[cfgKey]();
  const config = configMod.default || configMod;
  const timings = timingModules[timingKey]
    ? (await timingModules[timingKey]()).default || (await timingModules[timingKey]())
    : { duration: 15, beats: [], captions: [] };
  const sceneMod = await sceneModules[sceneKey]();
  const sceneFactory = sceneMod.createScene || sceneMod.default;

  const plates = {};
  const prefix = `./projects/${slug}/assets/`;
  const loadTasks = [];
  for (const [k, url] of Object.entries(assetModules)) {
    if (k.startsWith(prefix)) {
      const name = k.slice(prefix.length).replace(/\.[^.]+$/, "");
      loadTasks.push(
        loadImage(url).then((img) => {
          plates[name] = img;
        })
      );
    }
  }

  const canvas = document.getElementById("stage");
  if (renderMode) {
    document.body.classList.add("render-mode");
  }

  await Promise.all([
    document.fonts.ready,
    DarkBrandWatermark.loadAssets().catch((err) => console.warn(err.message)),
    ...loadTasks,
  ]);

  const player = new DarkDocPlayer({
    canvas,
    config,
    timings,
    plates,
    sceneFactory,
  });

  window.__DARKDOC__ = {
    slug,
    duration: player.duration,
    width: player.width,
    height: player.height,
    fps: player.fps,
    beats: timings.beats || [],
    captions: timings.captions || [],
    renderFrame: (t, opts) => player.renderFrame(t, opts),
    setTime: (t, opts) => player.renderFrame(t, opts),
    renderCover: () => player.renderCover(),
    getLayoutReport: (t) => player.getLayoutReport(t),
  };

  player.renderFrame(0);

  if (renderMode) return;

  const btnPlay = document.getElementById("btn-play");
  const btnCover = document.getElementById("btn-cover");
  const scrub = document.getElementById("scrub");
  const readout = document.getElementById("time-readout");
  scrub.max = String(player.duration);

  let playing = false;
  let coverShown = false;
  let currentTime = 0;
  let lastTs = 0;

  const syncUi = (t) => {
    scrub.value = t.toFixed(2);
    readout.textContent = `${t.toFixed(2)}s / ${player.duration.toFixed(2)}s`;
  };

  const tick = (ts) => {
    if (!playing) return;
    if (!lastTs) lastTs = ts;
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    currentTime = (currentTime + dt) % player.duration;
    player.renderFrame(currentTime);
    syncUi(currentTime);
    requestAnimationFrame(tick);
  };

  btnPlay.addEventListener("click", () => {
    coverShown = false;
    playing = !playing;
    btnPlay.textContent = playing ? "Pause" : "Play";
    lastTs = 0;
    if (playing) requestAnimationFrame(tick);
  });

  btnCover.addEventListener("click", () => {
    playing = false;
    btnPlay.textContent = "Play";
    coverShown = !coverShown;
    if (coverShown) {
      player.renderCover();
      readout.textContent = "COVER PREVIEW";
    } else {
      player.renderFrame(currentTime);
      syncUi(currentTime);
    }
  });

  scrub.addEventListener("input", () => {
    coverShown = false;
    playing = false;
    btnPlay.textContent = "Play";
    currentTime = Number(scrub.value);
    player.renderFrame(currentTime);
    syncUi(currentTime);
  });

  syncUi(0);
}

init().catch((err) => {
  console.error("DarkDoc init error:", err);
  window.__DARKDOC_ERROR__ = String(err?.stack || err);
});
