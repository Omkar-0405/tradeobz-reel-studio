import * as THREE from "three";
import "@fontsource/caveat/700.css";
import "@fontsource/kalam/400.css";
import "@fontsource/kalam/700.css";
import "@fontsource/patrick-hand/400.css";
import timings from "../audio/timings.json";
import { ChartBoardWorld } from "./scene/ChartBoardWorld.js";
import { PostPipeline } from "./scene/PostPipeline.js";
import { WhiteboardHudOverlay } from "./scene/WhiteboardHudOverlay.js";
import { DirectorTimeline } from "./timeline/DirectorTimeline.js";

const TARGET_WIDTH = 1080;
const TARGET_HEIGHT = 1920;

const params = new URLSearchParams(window.location.search);
const isRenderMode = params.get("render") === "1";
if (isRenderMode) {
  document.body.classList.add("render-mode");
}

// Hidden WebGL render canvas -> composited cleanly onto single 2D export canvas with pinned Y-axis & captions!
const glCanvas = document.createElement("canvas");
glCanvas.width = TARGET_WIDTH;
glCanvas.height = TARGET_HEIGHT;

const displayCanvas = document.getElementById("export-canvas");
displayCanvas.width = TARGET_WIDTH;
displayCanvas.height = TARGET_HEIGHT;
const displayCtx = displayCanvas.getContext("2d", { alpha: false, willReadFrequently: true });

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(TARGET_WIDTH, TARGET_HEIGHT, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xfafaf5);

const camera = new THREE.PerspectiveCamera(38, TARGET_WIDTH / TARGET_HEIGHT, 0.1, 100);
const world = new ChartBoardWorld(scene);
const post = new PostPipeline(renderer, scene, camera, TARGET_WIDTH, TARGET_HEIGHT);
const hud = new WhiteboardHudOverlay(TARGET_WIDTH, TARGET_HEIGHT);

const timeline = new DirectorTimeline({
  scene,
  camera,
  world,
  post,
  hud,
  timings,
});

function setTime(t) {
  timeline.setTime(t);
  post.render();
  displayCtx.drawImage(glCanvas, 0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  hud.renderOverlay(displayCtx, {
    t: Math.max(0, Math.min(timings.duration, t)),
    camera,
    captions: timings.captions,
    activeBadge: timeline.activeBadge,
  });
}

function renderCover() {
  // Hero cover at clean overview state with captions suppressed
  timeline.setTime(Math.max(0, timings.duration - 0.5));
  post.render();
  displayCtx.drawImage(glCanvas, 0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  hud.renderOverlay(displayCtx, {
    t: timings.duration - 0.5,
    camera,
    captions: [],
    activeBadge: timeline.activeBadge,
  });
}

function getState() {
  const handPos = timeline.hand.root.position;
  return {
    caption: hud.lastCaptionText,
    banner: hud.lastBadgeText,
    handVisible: timeline.hand.root.visible,
    handDrawing: Boolean(timeline.lastHandState?.drawing),
    handStrokeId: timeline.lastHandState?.strokeId || null,
    handPos: [Number(handPos.x.toFixed(2)), Number(handPos.y.toFixed(2))],
    cameraPos: camera.position.toArray().map((n) => Number(n.toFixed(2))),
  };
}

function exportRgbaFrame() {
  const img = displayCtx.getImageData(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  return img.data;
}

window.__REEL__ = {
  setTime,
  renderCover,
  getState,
  getStrokeIntervals: () => timeline.getStrokeIntervals(),
  exportRgbaFrame,
  canvas: displayCanvas,
  duration: timings.duration,
  beats: timings.beats,
  captions: timings.captions,
  width: TARGET_WIDTH,
  height: TARGET_HEIGHT,
};

// Initial high-density Frame 1 render at t = 0
setTime(0);

if (!isRenderMode) {
  const timer = new THREE.Timer();
  timer.connect(document);
  let elapsed = 0;

  renderer.setAnimationLoop(() => {
    timer.update();
    elapsed = (elapsed + timer.getDelta()) % timings.duration;
    setTime(elapsed);
  });
}
