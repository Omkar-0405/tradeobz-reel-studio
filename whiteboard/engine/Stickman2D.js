import { clamp01, easeOutQuart } from "./RoughPrimitives.js";

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(a, b, x) {
  const t = clamp01((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const TEENS = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function _twoDigitsWords(n) {
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
}

function _expandWordForLipSync(raw) {
  const clean = String(raw || "").trim();
  if (!clean) return "";
  if (/^1h$/i.test(clean)) return "one hour";

  // Expand market levels (e.g., 25,666.70 -> "twenty five six sixty six point seven") for natural syllable lip movement
  const expanded = clean.replace(/\d+(?:,\d{3})*(?:\.\d+)?/g, (num) => {
    const parts = num.replace(/,/g, "").split(".");
    const out = [];
    const intStr = parts[0];
    if (intStr.length === 5) {
      out.push(_twoDigitsWords(Number(intStr.slice(0, 2))));
      out.push(ONES[Number(intStr[2])]);
      out.push(_twoDigitsWords(Number(intStr.slice(3))));
    } else if (intStr.length === 4) {
      out.push(_twoDigitsWords(Number(intStr.slice(0, 2))));
      out.push(_twoDigitsWords(Number(intStr.slice(2))));
    } else {
      for (const ch of intStr) out.push(ONES[Number(ch)]);
    }
    if (parts[1]) {
      out.push("point");
      for (const ch of parts[1].replace(/0+$/, "") || "0") out.push(ONES[Number(ch)]);
    }
    return out.join(" ");
  });

  return expanded.toLowerCase().replace(/[^a-z\u0900-\u097F\s+]/g, "").replace(/\+/g, " plus ").trim();
}

const ALERT_WORDS = /\b(trap|traps|trapped|weak|cracked|flush|crash|sweeps?|sweeping|warning|failed|stops?|hunting|chop|whipsaw)\b|(झटका|बढ़ा|नुकसान|खतरा|ट्रैप|कमज़ोर|गिर|टूट|स्टॉप|बदलाव)/i;

function _classifyCharToMouth(ch, isAlertWord) {
  if ("mbpfvपफबभमव".includes(ch)) return "closed";
  if ("ouwउऊओऔुूोौ".includes(ch)) return "round_O";
  if ("iyइईिीय".includes(ch)) return "smile";
  if ("aeअआएऐाेै".includes(ch)) return isAlertWord ? "alert_open" : "open_AE";
  if ("lrtdnszgkhjcxqकखगघङचछजझञटठडढणतथदधनरलशषसहड़ढ़ज़".includes(ch)) {
    return isAlertWord ? "alert_open" : "open_AE";
  }
  if (/[\u0900-\u097F]/.test(ch) && ch !== "्" && ch !== "़" && ch !== "।") {
    return isAlertWord ? "alert_open" : "open_AE";
  }
  return "closed";
}

function _buildWordMouthSequence(wordText, pose) {
  const spoken = _expandWordForLipSync(wordText);
  if (!spoken) return ["closed"];
  const isAlert = pose === "WARNING" || ALERT_WORDS.test(wordText);
  const noWideSmile = pose === "WARNING" || pose === "THINKING";
  const letters = spoken.replace(/[\s़्।]/g, "");
  if (!letters) return ["closed"];

  const seq = [];
  for (let i = 0; i < letters.length; i++) {
    const ch = letters[i];
    const next = letters[i + 1] || "";
    let shape = _classifyCharToMouth(ch, isAlert);
    if (ch === "e" && next === "e") {
      shape = noWideSmile ? "open_AE" : "smile";
      i++;
    } else if (ch === "o" && next === "o") {
      shape = "round_O";
      i++;
    } else if (ch === "o" && next === "u") {
      shape = "round_O";
      i++;
    }
    if (noWideSmile && shape === "smile") {
      shape = pose === "WARNING" ? "alert_open" : "open_AE";
    }
    if (seq[seq.length - 1] !== shape) seq.push(shape);
  }
  return seq.length ? seq : ["open_AE"];
}

/**
 * Resolve normalized canonical pose name from legacy or narrative pose labels.
 */
export function normalizeNarrativePose(pose) {
  if (!pose) return "EXPLAINING";
  const key = String(pose).trim();
  const upper = key.toUpperCase().replace(/[\s-]+/g, "_");
  if (upper === "EXPLAINING" || upper === "TEACHING" || upper === "DEFAULT") return "EXPLAINING";
  if (upper === "THINKING" || upper === "CURIOUS") return "THINKING";
  if (upper === "WARNING" || upper === "ALERT" || upper === "NERVOUS") return "WARNING";
  if (upper === "ASKING_VIEWER" || upper === "ASKING" || upper === "CTA" || upper === "QUESTION") return "ASKING_VIEWER";
  if (upper === "EXCITED") return "EXCITED";
  if (upper === "CONFUSED" || upper === "SCRATCHING" || upper === "PUZZLED") return "CONFUSED";
  if (upper === "PANIC" || upper === "PANICKING") return "PANIC";
  if (upper === "CELEBRATING" || upper === "CELEBRATE") return "CELEBRATING";
  if (upper === "POINTING") return "POINTING";
  if (upper === "RUNNING" || upper === "CHASING") return "RUNNING";
  if (upper === "SHOCKED" || upper === "SURPRISED") return "SHOCKED";
  return "EXPLAINING";
}

/**
 * Infer a fitting narrative pose from beat caption/id when explicit pose metadata isn't set.
 */
export function inferBeatPose(beat, idx = 0, total = 1) {
  if (!beat) return "EXPLAINING";
  if (beat.pose) return normalizeNarrativePose(beat.pose);
  const text = `${beat.id || ""} ${beat.caption || ""}`.toLowerCase();
  if (idx === total - 1 || /\b(which of the|one, two, or three|1, 2, or 3|what do you|comment|share it)\b/.test(text)) {
    return "ASKING_VIEWER";
  }
  if (/\b(trap|weak low|cracked|failed|magnet|flush|whipsaw|choppy|hunting|warning|panic|punish|wrong order)\b/.test(text)) {
    return "WARNING";
  }
  if (/\?|\b(tempting|looks like|look closely|why|wait|think|mystery|puzzle)\b/.test(text)) {
    return "THINKING";
  }
  return "EXPLAINING";
}

/**
 * Canonical joint definitions matching the 4-pose Stickman Narrator Reference Sheet.
 * Local coord system: (0, 0) = ground shadow center under shoes; head crown at ~ -350px (scale 1.0 = ~18.2% of 1920px).
 */
const POSE_RIGS = {
  EXPLAINING: {
    bodyLean: 0.06,
    headTilt: 0.06,
    headOffX: 5,
    headOffY: 0,
    facing: 0.24,
    eyeLookX: 2.6,
    eyeLookY: -0.6,
    eyeScaleY: 1.0,
    browMode: "friendly",
    restMouth: "smile",
    leftKnee: [-24, -66],
    leftFoot: [-30, 0],
    leftFootDir: -1,
    rightKnee: [14, -66],
    rightFoot: [26, 0],
    rightFootDir: 1,
    // Figure 1: near arm bends forward across chest holding black marker in clear silhouette; far arm presents open palm!
    leftArm: { sh: [-2, -224], el: [-36, -184], wr: [22, -168], hand: "holdMarker", handAngle: 0.45, mirror: false },
    rightArm: { sh: [4, -224], el: [54, -214], wr: [92, -242], hand: "openPalm", handAngle: -0.45, mirror: false },
    defaultThought: "",
    defaultSpeech: "",
  },
  THINKING: {
    bodyLean: -0.02,
    headTilt: -0.06,
    headOffX: -2,
    headOffY: 1,
    facing: -0.04,
    eyeLookX: 1.8,
    eyeLookY: -2.2,
    eyeScaleY: 0.88,
    browMode: "furrowed",
    restMouth: "closed",
    leftKnee: [-18, -66],
    leftFoot: [-22, 0],
    leftFootDir: -1,
    rightKnee: [14, -66],
    rightFoot: [18, 0],
    rightFootDir: 1,
    // Figure 2: one hand tucked onto chin, opposite hand resting firmly on hip
    leftArm: { sh: [-4, -224], el: [-48, -212], wr: [-12, -250], hand: "chin", handAngle: -0.42, mirror: false },
    rightArm: { sh: [4, -224], el: [44, -172], wr: [12, -134], hand: "hip", handAngle: 2.35, mirror: true },
    defaultThought: "?",
    defaultSpeech: "",
  },
  WARNING: {
    bodyLean: -0.12,
    headTilt: -0.08,
    headOffX: -4,
    headOffY: 2,
    facing: 0.28,
    eyeLookX: 3.0,
    eyeLookY: -1.4,
    eyeScaleY: 1.24,
    browMode: "shock",
    restMouth: "alert_open",
    leftKnee: [-24, -64],
    leftFoot: [-34, 0],
    leftFootDir: -1,
    rightKnee: [18, -66],
    rightFoot: [28, 0],
    rightFootDir: 1,
    // Figure 3: leaning back, rear hand spread low-left, front hand sharp index finger pointing at chart warning!
    leftArm: { sh: [-4, -224], el: [-48, -186], wr: [-72, -142], hand: "openPalmSpread", handAngle: 2.25, mirror: true },
    rightArm: { sh: [5, -224], el: [54, -248], wr: [104, -276], hand: "pointIndex", handAngle: -0.48, mirror: false },
    defaultThought: "!",
    defaultSpeech: "",
  },
  ASKING_VIEWER: {
    bodyLean: 0.0,
    headTilt: 0.0,
    headOffX: 0,
    headOffY: 0,
    facing: 0.0,
    eyeLookX: 0.0,
    eyeLookY: 0.0,
    eyeScaleY: 1.0,
    browMode: "warm",
    restMouth: "smile",
    leftKnee: [-18, -66],
    leftFoot: [-26, 0],
    leftFootDir: -1,
    rightKnee: [18, -66],
    rightFoot: [26, 0],
    rightFootDir: 1,
    // Figure 4: upright facing viewer directly with both palms open in an inviting gesture!
    leftArm: { sh: [-4, -224], el: [-52, -184], wr: [-86, -214], hand: "openPalm", handAngle: -2.42, mirror: true },
    rightArm: { sh: [4, -224], el: [52, -184], wr: [86, -214], hand: "openPalm", handAngle: -0.72, mirror: false },
    defaultThought: "",
    defaultSpeech: "",
  },
  EXCITED: {
    bodyLean: -0.05,
    headTilt: -0.05,
    headOffX: 3,
    headOffY: -2,
    facing: 0.25,
    eyeLookX: 2.8,
    eyeLookY: -1.6,
    eyeScaleY: 1.15,
    browMode: "warm",
    restMouth: "smile",
    leftKnee: [-24, -64],
    leftFoot: [-30, 0],
    leftFootDir: -1,
    rightKnee: [18, -64],
    rightFoot: [28, 0],
    rightFootDir: 1,
    leftArm: { sh: [-4, -224], el: [-46, -188], wr: [-64, -242], hand: "openPalmSpread", handAngle: -2.05, mirror: true },
    rightArm: { sh: [6, -224], el: [54, -248], wr: [96, -296], hand: "pointIndex", handAngle: -0.74, mirror: false },
    defaultThought: "!!",
    defaultSpeech: "",
  },
  CONFUSED: {
    bodyLean: 0.04,
    headTilt: -0.06,
    headOffX: 0,
    headOffY: 0,
    facing: 0.24,
    eyeLookX: 3.2,
    eyeLookY: -1.8,
    eyeScaleY: 1.06,
    browMode: "furrowed",
    restMouth: "dismay",
    leftKnee: [-20, -66],
    leftFoot: [-28, 0],
    leftFootDir: -1,
    rightKnee: [18, -66],
    rightFoot: [26, 0],
    rightFootDir: 1,
    // Arm reaches outside skull left and bends up cleanly onto crown temple to scratch head!
    leftArm: { sh: [-5, -224], el: [-86, -262], wr: [-48, -322], hand: "scratchHead", handAngle: 0.35, mirror: false },
    rightArm: { sh: [6, -224], el: [58, -242], wr: [112, -268], hand: "pointIndex", handAngle: -0.45, mirror: false },
    defaultThought: "???",
    defaultSpeech: "",
  },
  PANIC: {
    bodyLean: -0.15,
    headTilt: -0.1,
    headOffX: -6,
    headOffY: -2,
    facing: 0.16,
    eyeLookX: 2.4,
    eyeLookY: -1.0,
    eyeScaleY: 1.32,
    browMode: "shock",
    restMouth: "dismay",
    leftKnee: [-28, -62],
    leftFoot: [-40, 0],
    leftFootDir: -1,
    rightKnee: [22, -64],
    rightFoot: [36, 0],
    rightFootDir: 1,
    leftArm: { sh: [-5, -224], el: [-56, -258], wr: [-84, -302], hand: "openPalmSpread", handAngle: -2.05, mirror: true },
    rightArm: { sh: [5, -224], el: [56, -258], wr: [84, -302], hand: "openPalmSpread", handAngle: -1.1, mirror: false },
    defaultThought: "!!",
    defaultSpeech: "",
  },
  SHOCKED: {
    bodyLean: -0.08,
    headTilt: -0.04,
    headOffX: -2,
    headOffY: 0,
    facing: 0.12,
    eyeLookX: 2.2,
    eyeLookY: -1.2,
    eyeScaleY: 1.35,
    browMode: "shock",
    restMouth: "round_O",
    leftKnee: [-22, -64],
    leftFoot: [-30, 0],
    leftFootDir: -1,
    rightKnee: [20, -64],
    rightFoot: [28, 0],
    rightFootDir: 1,
    leftArm: { sh: [-5, -224], el: [-58, -238], wr: [-46, -264], hand: "openPalmSpread", handAngle: -1.8, mirror: true },
    rightArm: { sh: [5, -224], el: [58, -238], wr: [46, -264], hand: "openPalmSpread", handAngle: -1.35, mirror: false },
    defaultThought: "!!",
    defaultSpeech: "",
  },
  CELEBRATING: {
    bodyLean: 0.03,
    headTilt: -0.04,
    headOffX: 2,
    headOffY: -3,
    facing: 0.12,
    eyeLookX: 1.5,
    eyeLookY: -1.5,
    eyeScaleY: 1.12,
    browMode: "warm",
    restMouth: "smile",
    leftKnee: [-26, -70],
    leftFoot: [-32, -8],
    leftFootDir: -1,
    rightKnee: [24, -70],
    rightFoot: [32, -8],
    rightFootDir: 1,
    leftArm: { sh: [-4, -224], el: [-52, -260], wr: [-78, -310], hand: "openPalmSpread", handAngle: -2.05, mirror: true },
    rightArm: { sh: [4, -224], el: [54, -264], wr: [82, -314], hand: "openPalmSpread", handAngle: -1.05, mirror: false },
    defaultThought: "",
    defaultSpeech: "",
  },
  POINTING: {
    bodyLean: 0.08,
    headTilt: 0.03,
    headOffX: 4,
    headOffY: 0,
    facing: 0.28,
    eyeLookX: 3.0,
    eyeLookY: -0.8,
    eyeScaleY: 1.04,
    browMode: "friendly",
    restMouth: "smile",
    leftKnee: [-20, -66],
    leftFoot: [-28, 0],
    leftFootDir: -1,
    rightKnee: [16, -66],
    rightFoot: [26, 0],
    rightFootDir: 1,
    leftArm: { sh: [-4, -224], el: [-44, -172], wr: [-12, -134], hand: "hip", handAngle: 2.35, mirror: true },
    rightArm: { sh: [6, -224], el: [58, -242], wr: [110, -268], hand: "pointIndex", handAngle: -0.45, mirror: false },
    defaultThought: "",
    defaultSpeech: "",
  },
  RUNNING: {
    bodyLean: 0.24,
    headTilt: -0.08,
    headOffX: 10,
    headOffY: 4,
    facing: 0.3,
    eyeLookX: 3.4,
    eyeLookY: -1.2,
    eyeScaleY: 1.18,
    browMode: "shock",
    restMouth: "dismay",
    leftKnee: [-42, -52],
    leftFoot: [-66, -18],
    leftFootDir: 1,
    rightKnee: [36, -64],
    rightFoot: [54, -4],
    rightFootDir: 1,
    leftArm: { sh: [-4, -220], el: [-46, -188], wr: [-18, -158], hand: "hip", handAngle: 0.4, mirror: false },
    rightArm: { sh: [6, -220], el: [52, -206], wr: [96, -246], hand: "openPalmSpread", handAngle: -0.6, mirror: false },
    defaultThought: "!",
    defaultSpeech: "",
  },
};

function lerpVec2(a, b, u) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
}

function interpolateRigs(rigA, rigB, u, pointTargetLocal) {
  const m = clamp01(u);
  const lerpArm = (armA, armB) => ({
    sh: lerpVec2(armA.sh, armB.sh, m),
    el: lerpVec2(armA.el, armB.el, m),
    wr: lerpVec2(armA.wr, armB.wr, m),
    hand: m >= 0.45 ? armB.hand : armA.hand,
    handAngle: lerp(armA.handAngle, armB.handAngle, m),
    mirror: m >= 0.45 ? armB.mirror : armA.mirror,
  });

  const rig = {
    bodyLean: lerp(rigA.bodyLean, rigB.bodyLean, m),
    headTilt: lerp(rigA.headTilt, rigB.headTilt, m),
    headOffX: lerp(rigA.headOffX, rigB.headOffX, m),
    headOffY: lerp(rigA.headOffY, rigB.headOffY, m),
    facing: lerp(rigA.facing, rigB.facing, m),
    eyeLookX: lerp(rigA.eyeLookX, rigB.eyeLookX, m),
    eyeLookY: lerp(rigA.eyeLookY, rigB.eyeLookY, m),
    eyeScaleY: lerp(rigA.eyeScaleY, rigB.eyeScaleY, m),
    browMode: m >= 0.45 ? rigB.browMode : rigA.browMode,
    restMouth: m >= 0.45 ? rigB.restMouth : rigA.restMouth,
    leftKnee: lerpVec2(rigA.leftKnee, rigB.leftKnee, m),
    leftFoot: lerpVec2(rigA.leftFoot, rigB.leftFoot, m),
    leftFootDir: m >= 0.5 ? rigB.leftFootDir : rigA.leftFootDir,
    rightKnee: lerpVec2(rigA.rightKnee, rigB.rightKnee, m),
    rightFoot: lerpVec2(rigA.rightFoot, rigB.rightFoot, m),
    rightFootDir: m >= 0.5 ? rigB.rightFootDir : rigA.rightFootDir,
    leftArm: lerpArm(rigA.leftArm, rigB.leftArm),
    rightArm: lerpArm(rigA.rightArm, rigB.rightArm),
  };

  // Aim active pointing/presenting right arm subtly toward chart target if supplied
  if (pointTargetLocal && (rigB.rightArm.hand === "pointIndex" || rigB.rightArm.hand === "openPalm")) {
    const sh = rig.rightArm.sh;
    const dx = pointTargetLocal.x - sh[0];
    const dy = pointTargetLocal.y - sh[1];
    const ang = Math.atan2(dy, dx);
    const reach = rigB.rightArm.hand === "pointIndex" ? 116 : 98;
    const aimWr = [sh[0] + Math.cos(ang) * reach, sh[1] + Math.sin(ang) * reach];
    const aimEl = [sh[0] + Math.cos(ang) * (reach * 0.54), sh[1] + Math.sin(ang) * (reach * 0.54) + 12];
    const aimWeight = m * 0.55;
    rig.rightArm.wr = lerpVec2(rig.rightArm.wr, aimWr, aimWeight);
    rig.rightArm.el = lerpVec2(rig.rightArm.el, aimEl, aimWeight);
    rig.rightArm.handAngle = lerp(rig.rightArm.handAngle, ang, aimWeight);
  }

  return rig;
}

/**
 * Pure deterministic blink envelope every 2.5s - 3.9s (stateless across forward/reverse seeks).
 */
function deterministicBlinkAmount(t) {
  if (t <= 0.1) return 0;
  let cursor = 1.65;
  for (let k = 0; k < 200; k++) {
    const frac = Math.abs(Math.sin((k + 1) * 12.9898) * 43758.5453) % 1;
    const interval = 2.55 + frac * 1.35; // 2.55s .. 3.90s
    const blinkDur = 0.13;
    if (t >= cursor && t <= cursor + blinkDur) {
      const u = (t - cursor) / blinkDur;
      return Math.sin(u * Math.PI);
    }
    if (cursor > t) break;
    cursor += interval;
  }
  return 0;
}

/**
 * Expressive 2D Stickman Narrator Rig with 5-shape phoneme lip-sync, natural blinking,
 * noodle-ink curved limbs, 4-fingered cartoon hands, and beat-synced 4-pose library.
 */
export class Stickman2D {
  constructor(options = {}) {
    this.ink = options.ink || "#181818";
    this.paperFill = options.paperFill || "#F6F2E4";
  }

  /**
   * Compute canonical bottom-left safe placement at 18%-22% of frame height above bottom 24% captions.
   */
  static getSafeAnchor(config, boardIndex = 0, options = {}) {
    const width = config?.width || 1080;
    const height = config?.height || 1920;
    const targetHeightRatio = options.heightRatio ?? 0.195; // ~19.5% of frame height cleanly inside 18%-22%
    const scale = Number(((height * targetHeightRatio) / 350).toFixed(3));
    const offsetX = boardIndex * width;
    const xRatio = height > width ? 0.185 : 0.115;
    const yRatio = height > width ? 0.742 : 0.79; // strictly above bottom 24% (y <= 1459 on 1080x1920)
    return {
      x: Math.round(offsetX + width * xRatio) + (options.dx || 0),
      y: Math.round(height * yRatio) + (options.dy || 0),
      scale,
    };
  }

  /**
   * Deterministically sample voice-driven 5-shape phoneme lip-sync and beat pose at time `t`.
   */
  static sampleSpeechState(timings, t) {
    const words = timings?.words || [];
    const beats = timings?.beats || [];
    let activeBeat = null;
    let prevBeat = null;
    let beatIdx = 0;

    for (let i = 0; i < beats.length; i++) {
      const b = beats[i];
      if (t >= b.start && (t < b.end || i === beats.length - 1)) {
        activeBeat = b;
        prevBeat = i > 0 ? beats[i - 1] : null;
        beatIdx = i;
        break;
      }
    }

    const beatPose = activeBeat ? inferBeatPose(activeBeat, beatIdx, beats.length) : "EXPLAINING";
    const prevPose = prevBeat ? inferBeatPose(prevBeat, Math.max(0, beatIdx - 1), beats.length) : beatPose;
    const beatElapsed = activeBeat ? Math.max(0, t - activeBeat.start) : 1;
    const poseMix = easeOutQuart(clamp01(beatElapsed / 0.28));

    // Binary search / linear find active word at `t`
    let activeWord = null;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (t >= w.start && t <= w.end) {
        activeWord = w;
        break;
      }
      if (w.start > t) break;
    }

    if (!activeWord) {
      let restMouth = POSE_RIGS[beatPose]?.restMouth || "closed";
      if (beatPose === "WARNING" && beatElapsed > 0.55) {
        restMouth = "closed";
      }
      return {
        isSpeaking: false,
        mouth: restMouth,
        wordText: "",
        beatPose,
        prevPose,
        poseMix,
        beatId: activeBeat?.id || null,
      };
    }

    const dur = Math.max(0.06, activeWord.end - activeWord.start);
    const seq = _buildWordMouthSequence(activeWord.text, beatPose);
    // Hold each phoneme slightly (~75ms min step) for clear, smooth 30fps lip readability without buzz
    const stepSlots = Math.max(1, Math.min(seq.length, Math.floor(dur / 0.075) || 1));
    const u = clamp01((t - activeWord.start) / dur);
    const slotIdx = Math.min(stepSlots - 1, Math.floor(u * stepSlots));
    const seqIdx = Math.min(seq.length - 1, Math.floor((slotIdx / stepSlots) * seq.length));

    return {
      isSpeaking: true,
      mouth: seq[seqIdx],
      wordText: activeWord.text,
      beatPose,
      prevPose,
      poseMix,
      beatId: activeBeat?.id || null,
    };
  }

  /**
   * Deterministic pose keyframe evaluator with easeOutQuart blending (safe under forward & reverse seek).
   */
  static sampleKeyframes(keyframes, t, speechState = null) {
    if (!keyframes || keyframes.length === 0) return null;
    if (t <= keyframes[0].t) {
      const kf = keyframes[0];
      const pose = kf.pose === "auto" ? speechState?.beatPose || "EXPLAINING" : normalizeNarrativePose(kf.pose);
      return { ...kf, pose, prevPose: pose, poseMix: 1 };
    }
    const last = keyframes[keyframes.length - 1];
    if (t >= last.t) {
      const pose = last.pose === "auto" ? speechState?.beatPose || "EXPLAINING" : normalizeNarrativePose(last.pose);
      return { ...last, pose, prevPose: pose, poseMix: 1 };
    }

    for (let i = 0; i < keyframes.length - 1; i++) {
      const a = keyframes[i];
      const b = keyframes[i + 1];
      if (t >= a.t && t < b.t) {
        const poseA = a.pose === "auto" ? speechState?.prevPose || "EXPLAINING" : normalizeNarrativePose(a.pose);
        const poseB = b.pose === "auto" ? speechState?.beatPose || "EXPLAINING" : normalizeNarrativePose(b.pose);
        const moveDur = Math.min(0.42, (b.t - a.t) * 0.65);
        const moveStart = b.t - moveDur;
        if (t < moveStart) {
          const blendStart = a.t;
          const prevKf = i > 0 ? keyframes[i - 1] : a;
          const prevPose =
            prevKf.pose === "auto" ? speechState?.prevPose || poseA : normalizeNarrativePose(prevKf.pose);
          const enterU = easeOutQuart(clamp01((t - blendStart) / 0.28));
          return {
            ...a,
            prevPose,
            pose: poseA,
            poseMix: enterU,
          };
        }
        const u = smoothstep(moveStart, b.t, t);
        return {
          ...a,
          x: lerp(a.x, b.x, u),
          y: lerp(a.y, b.y, u),
          scale: lerp(a.scale ?? 1, b.scale ?? 1, u),
          prevPose: poseA,
          pose: poseB,
          poseMix: easeOutQuart(clamp01((t - moveStart) / Math.max(0.18, moveDur))),
          thought: u > 0.5 ? b.thought : a.thought,
          speech: u > 0.5 ? b.speech : a.speech,
          pointTarget: u > 0.5 ? b.pointTarget : a.pointTarget,
        };
      }
    }
    return { ...last, pose: normalizeNarrativePose(last.pose), prevPose: normalizeNarrativePose(last.pose), poseMix: 1 };
  }

  /**
   * Draw the Stickman Narrator Rig anchored cleanly at ground plane (x, y).
   */
  draw(ctx, opts = {}) {
    const {
      x = 200,
      y = 1425,
      scale = 1.05,
      pose: rawPose = "EXPLAINING",
      prevPose: rawPrevPose = null,
      poseMix = 1,
      mouth: mouthOverride = null,
      speechState = null,
      thought: thoughtOverride = undefined,
      speech = "",
      pointTarget = null,
      flipX = false,
      phase = 0,
      opacity = 1,
      drawProgress = 1,
    } = opts;

    if (opacity <= 0.01 || drawProgress <= 0.01) return;

    const targetPose =
      rawPose === "auto" ? speechState?.beatPose || "EXPLAINING" : normalizeNarrativePose(rawPose);
    const startPose =
      rawPrevPose === "auto"
        ? speechState?.prevPose || targetPose
        : rawPrevPose
        ? normalizeNarrativePose(rawPrevPose)
        : targetPose;

    const mix = rawPrevPose ? clamp01(poseMix) : speechState && rawPose === "auto" ? speechState.poseMix : 1;
    const isSpeaking = Boolean(speechState?.isSpeaking);

    const rigA = POSE_RIGS[startPose] || POSE_RIGS.EXPLAINING;
    const rigB = POSE_RIGS[targetPose] || POSE_RIGS.EXPLAINING;

    // Convert optional world pointTarget to local scaled rig coords (accounting for flipX mirror)
    const dirX = flipX ? -1 : 1;
    const targetLocal = pointTarget
      ? { x: ((pointTarget.x - x) / scale) * dirX, y: (pointTarget.y - y) / scale }
      : null;

    const rig = interpolateRigs(rigA, rigB, mix, targetLocal);

    // Subtle organic idle motion (breathing torso sway + conversational head nod, never jumpy)
    const breathe = Math.sin(phase * 2.35) * 1.9;
    const talkNod = isSpeaking ? Math.sin(phase * 8.2) * 0.032 : Math.sin(phase * 1.55) * 0.015;
    const gestureFloat = Math.sin(phase * 3.1) * 2.4;

    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.translate(x, y);
    ctx.scale(scale * dirX, scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Loose sketchy ground-shadow scribbles under shoes
    this.#drawGroundShadow(ctx);

    // 2. Curved noodle-ink legs & cartoon ink shoes planted on ground
    const hipX = Math.sin(rig.bodyLean) * -12;
    const hipY = -128 + breathe * 0.35;
    this.#drawNoodleLeg(ctx, hipX, hipY, rig.leftKnee[0], rig.leftKnee[1], rig.leftFoot[0], rig.leftFoot[1], rig.leftFootDir);
    this.#drawNoodleLeg(ctx, hipX, hipY, rig.rightKnee[0], rig.rightKnee[1], rig.rightFoot[0], rig.rightFoot[1], rig.rightFootDir);

    // 3. Fluid curved spine torso + upper-body lean
    const bodyRot = rig.bodyLean + talkNod * 0.25;
    ctx.save();
    ctx.translate(hipX, hipY);
    ctx.rotate(bodyRot);

    const relNeckY = -108 + breathe;
    const relHeadR = 52;
    const relHeadCx = rig.headOffX;
    const relHeadCy = relNeckY - relHeadR + 4 + rig.headOffY;

    // Back arm behind torso (far-side gesturing hand)
    this.#drawNoodleArm(
      ctx,
      rig.rightArm.sh[0],
      rig.rightArm.sh[1] - hipY + breathe,
      rig.rightArm.el[0],
      rig.rightArm.el[1] - hipY + breathe * 0.6 + gestureFloat * 0.45,
      rig.rightArm.wr[0],
      rig.rightArm.wr[1] - hipY + breathe * 0.35 + gestureFloat,
      rig.rightArm.hand,
      rig.rightArm.handAngle,
      rig.rightArm.mirror
    );

    // Curved spine stroke with delicate highlighter ink streak
    this.#drawInkSegment(ctx, 0, 2, -rig.bodyLean * 14, relNeckY * 0.52, 0, relNeckY, 7.6);

    // Oversized flat 2D archival cream head with charcoal ink contour
    ctx.save();
    ctx.translate(relHeadCx, relHeadCy);
    ctx.rotate(rig.headTilt + talkNod);

    ctx.fillStyle = this.paperFill;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, relHeadR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle secondary hand-drawn pen contour arc (archival sketchnote warmth, zero 3D shading)
    ctx.save();
    ctx.lineWidth = 1.65;
    ctx.globalAlpha *= 0.42;
    ctx.beginPath();
    ctx.arc(1.8, -1.2, relHeadR + 1.0, 0.18, Math.PI * 1.68);
    ctx.stroke();
    ctx.restore();

    // Blink & 5-shape phoneme lip-sync face
    const blink = deterministicBlinkAmount(phase);
    const activeMouth = mouthOverride || speechState?.mouth || rig.restMouth || "closed";
    this.#drawExpressiveFace(ctx, {
      facing: rig.facing,
      eyeLookX: rig.eyeLookX,
      eyeLookY: rig.eyeLookY,
      eyeScaleY: rig.eyeScaleY,
      browMode: rig.browMode,
      mouthShape: activeMouth,
      blink,
      r: relHeadR,
    });

    ctx.restore(); // end head rotation

    // Front arm over torso / chin / marker (keeps hand-on-chin cleanly over jaw/neck, marker in front!)
    this.#drawNoodleArm(
      ctx,
      rig.leftArm.sh[0],
      rig.leftArm.sh[1] - hipY + breathe,
      rig.leftArm.el[0],
      rig.leftArm.el[1] - hipY + breathe * 0.65 - gestureFloat * 0.3,
      rig.leftArm.wr[0],
      rig.leftArm.wr[1] - hipY + breathe * 0.4 - gestureFloat * 0.45,
      rig.leftArm.hand,
      rig.leftArm.handAngle,
      rig.leftArm.mirror
    );

    // Optional scalloped `?` thought bubble / `???` / `!` / `!!` warning callout / speech bubble
    const activeThought = thoughtOverride !== undefined ? thoughtOverride : rigB.defaultThought;
    if (activeThought === "?") {
      this.#drawThoughtBubble(ctx, relHeadCx + 76, relHeadCy - 72, "?", flipX);
    } else if (activeThought === "???" || activeThought === "??") {
      this.#drawQuestionCluster(ctx, relHeadCx - 12, relHeadCy - 72, activeThought, flipX);
    } else if (activeThought === "!!") {
      this.#drawExclamationCallout(ctx, relHeadCx + 62, relHeadCy - 46, -0.05);
      this.#drawExclamationCallout(ctx, relHeadCx + 83, relHeadCy - 52, 0.22);
    } else if (activeThought === "!") {
      this.#drawExclamationCallout(ctx, relHeadCx + 68, relHeadCy - 46);
    } else if (activeThought) {
      this.#drawThoughtBubble(ctx, relHeadCx + 76, relHeadCy - 72, activeThought, flipX);
    }

    if (speech) {
      this.#drawSpeechBubble(ctx, relHeadCx + 86, relHeadCy - 78, speech, flipX);
    }

    ctx.restore(); // end bodyLean
    ctx.restore(); // end world transform
  }

  /**
   * World bounding box aligned with 350px canonical narrator rig (safe-zone & overlap checks).
   */
  getBounds({ x = 200, y = 1425, scale = 1.05 }) {
    return {
      left: x - 98 * scale,
      right: x + 116 * scale,
      top: y - 365 * scale,
      bottom: y + 12 * scale,
    };
  }

  #drawInkSegment(ctx, x0, y0, cx, cy, x1, y1, width = 7.2) {
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();

    // Subtle crisp paper-glint line inside felt-tip ink stroke matching reference character sheet
    ctx.save();
    ctx.strokeStyle = "rgba(246, 242, 228, 0.28)";
    ctx.lineWidth = Math.max(1.2, width * 0.2);
    ctx.beginPath();
    ctx.moveTo(x0 - 1.3, y0);
    ctx.quadraticCurveTo(cx - 1.3, cy, x1 - 1.3, y1);
    ctx.stroke();
    ctx.restore();
  }

  #drawGroundShadow(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(24, 24, 24, 0.42)";
    ctx.lineWidth = 2.1;
    for (let i = -48; i <= 50; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i - 5, 3 + (i % 3));
      ctx.lineTo(i + 7, 6 - (i % 2));
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(24, 24, 24, 0.65)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-54, 4);
    ctx.quadraticCurveTo(0, 8, 56, 3);
    ctx.stroke();
    ctx.restore();
  }

  #drawNoodleLeg(ctx, hx, hy, kx, ky, fx, fy, dir) {
    this.#drawInkSegment(ctx, hx, hy, kx, ky, fx, fy - 4, 7.6);

    // Tapered 2D cartoon ink shoe with subtle sole edge
    ctx.save();
    ctx.translate(fx, fy - 2);
    ctx.fillStyle = this.ink;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(dir * 11, 0, 16, 5.8, dir * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp cartoon shoe cuff highlight
    ctx.strokeStyle = "rgba(246, 242, 228, 0.45)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(dir * 12, -1.6, 8, Math.PI * 1.15, Math.PI * 1.75);
    ctx.stroke();
    ctx.restore();
  }

  #drawNoodleArm(ctx, sx, sy, ex, ey, wx, wy, handType, handAngle, mirror) {
    this.#drawInkSegment(ctx, sx, sy, ex, ey, wx, wy, 6.8);
    this.#drawCartoonHand(ctx, wx, wy, handAngle, handType, mirror);
  }

  #drawCartoonHand(ctx, x, y, angle, handType, mirror = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (mirror) ctx.scale(1, -1);

    ctx.fillStyle = this.paperFill;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (handType === "pointIndex") {
      // Pointing 4-finger comic hand (extended index, thumb up, curled fingers tucked)
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.quadraticCurveTo(-5, -7, 3, -9); // wrist up to thumb base
      ctx.quadraticCurveTo(8, -17, 13, -15); // thumb tip
      ctx.quadraticCurveTo(14, -9, 10, -5); // thumb crease
      ctx.lineTo(29, -5); // top of index finger
      ctx.quadraticCurveTo(34, -2, 29, 2); // index fingertip
      ctx.lineTo(13, 3);
      ctx.quadraticCurveTo(16, 8, 10, 10); // curled middle knuckle
      ctx.quadraticCurveTo(11, 13, 4, 12); // ring/pinky tuck
      ctx.quadraticCurveTo(-2, 11, -4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (handType === "holdMarker") {
      // Draw tilted black dry-erase marker held firmly along natural forearm/wrist angle
      ctx.save();
      ctx.rotate(0.14);
      // Tapered ink nib + collar
      ctx.fillStyle = this.ink;
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(14, -3.8);
      ctx.lineTo(14, 3.8);
      ctx.closePath();
      ctx.fill();
      // Matte marker body
      ctx.beginPath();
      ctx.roundRect(-24, -5.2, 38, 10.4, 3.2);
      ctx.fill();
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      // Cream barrel cap collar & sheen streak
      ctx.strokeStyle = "rgba(246, 242, 228, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, -2.0);
      ctx.lineTo(7, -2.0);
      ctx.stroke();
      ctx.restore();

      // Gripping 4-finger cream mitten wrap
      ctx.fillStyle = this.paperFill;
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 3.1;
      ctx.beginPath();
      ctx.ellipse(2, 1, 10.5, 8.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Finger crease ticks
      ctx.beginPath();
      ctx.moveTo(2, -4);
      ctx.lineTo(8, -2);
      ctx.moveTo(2, 1);
      ctx.lineTo(9, 3);
      ctx.stroke();
    } else if (handType === "chin") {
      // Curled thinking fingers & resting thumb under chin
      ctx.beginPath();
      ctx.ellipse(2, 0, 9.5, 7.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, -6);
      ctx.quadraticCurveTo(10, -14, 15, -10);
      ctx.quadraticCurveTo(12, -3, 6, -2);
      ctx.stroke();
    } else if (handType === "hip") {
      // Compact closed hand on hip
      ctx.beginPath();
      ctx.ellipse(2, 0, 8.8, 7.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (handType === "scratchHead") {
      // Curled 4-finger cartoon glove gripping scalp (`???` scratching pose matching NIFTY 3-Paths reference)
      ctx.beginPath();
      ctx.ellipse(0, 0, 11.5, 9.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const fy of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.arc(7, fy, 4.2, -0.6, Math.PI * 0.85);
        ctx.stroke();
      }
    } else {
      // "openPalm" or "openPalmSpread": warm 4-fingered cartoon open palm
      const spread = handType === "openPalmSpread" ? 1.35 : 1.0;
      ctx.beginPath();
      ctx.moveTo(-4, 6);
      ctx.quadraticCurveTo(-5, -6, 3, -8);
      ctx.quadraticCurveTo(7, -19 * spread, 12, -16 * spread); // thumb
      ctx.quadraticCurveTo(12, -9, 10, -5);
      ctx.lineTo(24, -8 * spread); // index
      ctx.quadraticCurveTo(28, -5 * spread, 24, -2);
      ctx.lineTo(27, 0); // middle
      ctx.quadraticCurveTo(30, 3, 25, 5);
      ctx.lineTo(22, 7 * spread); // ring/pinky
      ctx.quadraticCurveTo(24, 11 * spread, 16, 10);
      ctx.quadraticCurveTo(6, 14, -4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  #drawExpressiveFace(ctx, { facing, eyeLookX, eyeLookY, eyeScaleY, browMode, mouthShape, blink, r }) {
    ctx.save();
    ctx.strokeStyle = this.ink;
    ctx.fillStyle = this.ink;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const fShift = facing * 13;
    const eyeY = -8 + eyeLookY * 0.5;
    const leftEyeX = -15 + fShift * 0.72 + eyeLookX;
    const rightEyeX = 15 + fShift * 0.58 + eyeLookX;

    // Eyebrows angled smoothly per mood
    ctx.lineWidth = 3.2;
    if (browMode === "furrowed") {
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 8, eyeY - 15);
      ctx.quadraticCurveTo(leftEyeX, eyeY - 19, leftEyeX + 7, eyeY - 14);
      ctx.moveTo(rightEyeX - 7, eyeY - 13);
      ctx.quadraticCurveTo(rightEyeX, eyeY - 18, rightEyeX + 8, eyeY - 15);
      ctx.stroke();
    } else if (browMode === "shock") {
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 8, eyeY - 16);
      ctx.quadraticCurveTo(leftEyeX, eyeY - 26, leftEyeX + 7, eyeY - 18);
      ctx.moveTo(rightEyeX - 7, eyeY - 18);
      ctx.quadraticCurveTo(rightEyeX, eyeY - 26, rightEyeX + 8, eyeY - 16);
      ctx.stroke();
    } else {
      // Friendly / warm raised arches
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 7, eyeY - 15);
      ctx.quadraticCurveTo(leftEyeX, eyeY - 20, leftEyeX + 6, eyeY - 15);
      ctx.moveTo(rightEyeX - 6, eyeY - 15);
      ctx.quadraticCurveTo(rightEyeX, eyeY - 20, rightEyeX + 7, eyeY - 15);
      ctx.stroke();
    }

    // Expressive tall dot eyes with periodic blinks
    if (blink > 0.45) {
      ctx.lineWidth = 3.2;
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.arc(ex, eyeY + 2, 6.2, 0.18, Math.PI - 0.18);
        ctx.stroke();
      }
    } else {
      const squeeze = 1 - blink * 0.7;
      const rx = browMode === "shock" ? 4.8 : 4.2;
      const ry = Math.max(2.2, 7.6 * eyeScaleY * squeeze);
      for (const ex of [leftEyeX, rightEyeX]) {
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle shock cheek parenthesis creases on WARNING matching reference fig 3!
      if (browMode === "shock") {
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(leftEyeX - 8, eyeY + 2, 9, Math.PI * 0.72, Math.PI * 1.25);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rightEyeX + 8, eyeY + 2, 9, -Math.PI * 0.25, Math.PI * 0.28);
        ctx.stroke();
      }
    }

    // 5-shape Phoneme Lip-Sync Mouth positioned cleanly with 3/4 facing shift
    const mx = fShift * 0.78;
    const my = 17;
    this.#drawPhonemeMouth(ctx, mx, my, mouthShape, r);

    ctx.restore();
  }

  #drawPhonemeMouth(ctx, mx, my, mouthShape) {
    ctx.save();
    ctx.translate(mx, my);
    ctx.strokeStyle = this.ink;
    ctx.fillStyle = this.ink;
    ctx.lineWidth = 3.2;

    if (mouthShape === "smile") {
      // Cheerful open comic grin with clean white upper teeth curve matching Figures 1 & 4
      ctx.beginPath();
      ctx.moveTo(-15, -3);
      ctx.quadraticCurveTo(0, -1, 15, -3);
      ctx.quadraticCurveTo(13, 13, 0, 14);
      ctx.quadraticCurveTo(-13, 13, -15, -3);
      ctx.closePath();
      ctx.fillStyle = this.ink;
      ctx.fill();
      ctx.stroke();

      // White upper teeth Crescent inside upper rim
      ctx.save();
      ctx.clip();
      ctx.fillStyle = this.paperFill;
      ctx.beginPath();
      ctx.ellipse(0, -1, 14, 5.2, 0, 0, Math.PI);
      ctx.fill();
      // Subtle muted warm tongue bump
      ctx.fillStyle = "rgba(200, 40, 40, 0.75)";
      ctx.beginPath();
      ctx.ellipse(0, 12.5, 7, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(-15, -3);
      ctx.quadraticCurveTo(0, -1, 15, -3);
      ctx.quadraticCurveTo(13, 13, 0, 14);
      ctx.quadraticCurveTo(-13, 13, -15, -3);
      ctx.stroke();
    } else if (mouthShape === "open_AE") {
      // Crisp active-speech D mouth with white teeth bar & dark cavity
      ctx.beginPath();
      ctx.moveTo(-13, -4);
      ctx.quadraticCurveTo(0, -3, 13, -4);
      ctx.quadraticCurveTo(11, 15, 0, 15);
      ctx.quadraticCurveTo(-11, 15, -13, -4);
      ctx.closePath();
      ctx.fillStyle = this.ink;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = this.paperFill;
      ctx.fillRect(-13, -5, 26, 6.2);
      ctx.fillStyle = "rgba(200, 40, 40, 0.78)";
      ctx.beginPath();
      ctx.ellipse(0, 14, 7.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.stroke();
    } else if (mouthShape === "round_O") {
      // Rounded O/U/W phoneme aperture
      ctx.beginPath();
      ctx.ellipse(0, 5, 7.2, 9.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = this.ink;
      ctx.fill();
      ctx.stroke();
    } else if (mouthShape === "alert_open") {
      // Wide shocked WARNING mouth matching Figure 3 (curved frown-open cavity + upper teeth row + tongue!)
      ctx.beginPath();
      ctx.moveTo(-15, 6);
      ctx.quadraticCurveTo(0, -7, 15, 6);
      ctx.quadraticCurveTo(14, 15, 0, 14);
      ctx.quadraticCurveTo(-14, 15, -15, 6);
      ctx.closePath();
      ctx.fillStyle = this.ink;
      ctx.fill();

      ctx.save();
      ctx.clip();
      ctx.fillStyle = this.paperFill;
      ctx.beginPath();
      ctx.ellipse(0, 1, 14, 5.0, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "rgba(200, 40, 40, 0.80)";
      ctx.beginPath();
      ctx.ellipse(0, 13, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.stroke();
    } else if (mouthShape === "dismay") {
      // Dramatic arched bean/dismay mouth matching CONFUSED / PANIC reference!
      ctx.beginPath();
      ctx.moveTo(-14, 10);
      ctx.quadraticCurveTo(0, -6, 15, 7);
      ctx.quadraticCurveTo(13, 15, 0, 10);
      ctx.quadraticCurveTo(-11, 15, -14, 10);
      ctx.closePath();
      ctx.fillStyle = this.ink;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "rgba(246, 242, 228, 0.92)";
      ctx.beginPath();
      ctx.ellipse(1, 14, 10, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.stroke();
    } else {
      // "closed": relaxed expressive ink line with tiny cheek tuck
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.quadraticCurveTo(0, 5, 11, 1);
      ctx.stroke();
    }

    ctx.restore();
  }

  #drawThoughtBubble(ctx, bx, by, symbol, flipX = false) {
    ctx.save();
    ctx.fillStyle = this.paperFill;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 3.2;

    // 2 trailing thought circles
    for (const [dx, dy, rad] of [
      [-32, 34, 4.2],
      [-20, 21, 6.4],
    ]) {
      ctx.beginPath();
      ctx.arc(bx + dx, by + dy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Multi-lobe scalloped comic cloud outline (matching Fig 2 of reference sheet)
    const puffs = [
      [-18, 2, 14],
      [-16, -12, 15],
      [0, -18, 17],
      [17, -12, 15],
      [21, 2, 14],
      [8, 13, 15],
      [-8, 13, 14],
    ];
    ctx.beginPath();
    ctx.ellipse(bx + 1, by - 1, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(bx + px, by + py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(bx - 18, by + 2, 14, Math.PI * 0.55, Math.PI * 1.45);
    ctx.arc(bx - 14, by - 11, 14, Math.PI * 0.9, Math.PI * 1.72);
    ctx.arc(bx + 1, by - 17, 16, Math.PI * 1.08, Math.PI * 1.92);
    ctx.arc(bx + 16, by - 11, 14, -Math.PI * 0.72, Math.PI * 0.12);
    ctx.arc(bx + 20, by + 2, 14, -Math.PI * 0.4, Math.PI * 0.48);
    ctx.arc(bx + 8, by + 12, 14, 0.05, Math.PI * 0.85);
    ctx.arc(bx - 8, by + 12, 14, Math.PI * 0.18, Math.PI * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(bx + 1, by - 1);
    if (flipX) ctx.scale(-1, 1);
    ctx.fillStyle = this.ink;
    ctx.font = '700 34px "Kalam", "Patrick Hand", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(symbol, 0, 0);
    ctx.restore();
    ctx.restore();
  }

  #drawQuestionCluster(ctx, bx, by, text = "???", flipX = false) {
    const chars = String(text).split("");
    const offsets = [
      { dx: -26, dy: 8, rot: -0.24, sz: 42 },
      { dx: 4, dy: -6, rot: 0.02, sz: 48 },
      { dx: 34, dy: 4, rot: 0.24, sz: 42 },
    ];
    ctx.save();
    ctx.lineJoin = "round";
    chars.slice(0, 3).forEach((ch, idx) => {
      const o = offsets[idx] || offsets[1];
      ctx.save();
      ctx.translate(bx + o.dx, by + o.dy);
      if (flipX) ctx.scale(-1, 1);
      ctx.rotate(o.rot);
      ctx.font = `700 ${o.sz}px "Kalam", "Patrick Hand", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = this.paperFill;
      ctx.lineWidth = 8;
      ctx.strokeText(ch, 0, 0);
      ctx.fillStyle = this.ink;
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }

  #drawExclamationCallout(ctx, bx, by, rot = 0.1) {
    // Crisp bold hand-drawn tapered `!` exclamation callout matching Figure 3 of reference sheet
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.fillStyle = this.ink;
    ctx.strokeStyle = this.paperFill;
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";

    // Subtle cream backing halo so `!` pops crisply against grid lines
    const drawExcl = (strokeHalo) => {
      ctx.beginPath();
      ctx.moveTo(-4.5, -34);
      ctx.quadraticCurveTo(0, -37, 4.5, -34);
      ctx.lineTo(2.4, -2);
      ctx.lineTo(-2.4, -2);
      ctx.closePath();
      if (strokeHalo) ctx.stroke();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 10, 4.4, 0, Math.PI * 2);
      if (strokeHalo) ctx.stroke();
      ctx.fill();
    };
    drawExcl(true);
    ctx.restore();
  }

  #drawSpeechBubble(ctx, bx, by, text, flipX = false) {
    ctx.save();
    ctx.font = '700 28px "Kalam", "Patrick Hand", sans-serif';
    const raw = String(text || "").trim();
    const lines = raw.includes("\n")
      ? raw.split("\n")
      : raw.length > 10 && raw.includes(",")
      ? raw.replace(/,\s*(?=(or|\d))/i, ",\n").split("\n")
      : [raw];
    const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const rx = Math.max(54, maxW * 0.5 + 24);
    const ry = lines.length > 1 ? 38 : 29;

    ctx.fillStyle = this.paperFill;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 3.2;

    // Bubble + smooth pointer tail
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(bx - rx * 0.52, by + ry * 0.72);
    ctx.quadraticCurveTo(bx - rx * 0.75, by + ry * 1.32, bx - rx * 0.96, by + ry * 1.48);
    ctx.quadraticCurveTo(bx - rx * 0.45, by + ry * 1.25, bx - rx * 0.24, by + ry * 0.85);
    ctx.fillStyle = this.paperFill;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(bx - rx * 0.54, by + ry * 0.74);
    ctx.quadraticCurveTo(bx - rx * 0.75, by + ry * 1.32, bx - rx * 0.96, by + ry * 1.48);
    ctx.quadraticCurveTo(bx - rx * 0.46, by + ry * 1.24, bx - rx * 0.22, by + ry * 0.88);
    ctx.stroke();

    ctx.save();
    ctx.translate(bx, by);
    if (flipX) ctx.scale(-1, 1);
    ctx.fillStyle = this.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lineH = 31;
    const startY = -((lines.length - 1) * lineH) * 0.5 + 1;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i].trim(), 0, startY + i * lineH);
    }
    ctx.restore();
    ctx.restore();
  }
}
