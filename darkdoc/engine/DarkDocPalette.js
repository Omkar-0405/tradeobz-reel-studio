export const NOIR_PALETTE = {
  bg: "#060911",
  bgSoft: "#0B1120",
  card: "rgba(13, 20, 36, 0.88)",
  cardBorder: "rgba(148, 163, 184, 0.24)",
  gold: "#F59E0B",
  goldBright: "#FBBF24",
  crimson: "#EF4444",
  crimsonSoft: "rgba(239, 68, 68, 0.20)",
  emerald: "#10B981",
  emeraldSoft: "rgba(16, 185, 129, 0.18)",
  blue: "#38BDF8",
  text: "#F8FAFC",
  muted: "#94A3B8",
  dimText: "rgba(248, 250, 252, 0.62)",
};

export const IG_SAFE = {
  top: 230,
  bottom: 1440,
  left: 56,
  right: 850,
  captionY: 1360,
  captionCenterX: 468,
  captionMaxWidth: 740,
  grid45Top: 295,
  grid45Bottom: 1625,
};

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(a, b, x) {
  const t = clamp01((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
}

export function easeOutQuart(v) {
  const t = clamp01(v);
  return 1 - Math.pow(1 - t, 4);
}

export function easeOutCubic(v) {
  const t = clamp01(v);
  return 1 - Math.pow(1 - t, 3);
}
