import { PALETTE } from "../../RoughPrimitives.js";

/**
 * Locked TRADEOBZ V2 Cover Identity Palette combining brand continuity
 * with vibrant hand-drawn whiteboard felt-tip accents.
 */
export const COVER_PALETTE = {
  ink: "#171717",
  inkSoft: "#262626",
  paper: "#FAF6E9",
  paperBright: "#FFF9E9",
  paperLegacy: PALETTE.paper,
  yellow: "#F8BD42",
  yellowSoft: "#FDE68A",
  highlight: PALETTE.highlight,
  green: "#159447",
  greenDeep: "#15803D",
  greenSoft: "#DDF3C7",
  red: "#E83B36",
  redDeep: "#C82828",
  redSoft: "#FAD4CE",
  blue: "#347CCB",
  blueDeep: "#1D5BA6",
  blueSoft: "#D4E8FA",
  grid: "rgba(38, 35, 30, 0.068)",
  gridStrong: "rgba(38, 35, 30, 0.11)",
};

export const COVER_FONTS = {
  display: '"Oswald", "Kalam", sans-serif',
  marker: '"Kalam", "Patrick Hand", sans-serif',
  hand: '"Patrick Hand", "Kalam", sans-serif',
  script: '"Caveat", "Kalam", sans-serif',
};

export const DEFAULT_OUTPUT = {
  width: 1080,
  height: 1920,
  format: "png",
};

/**
 * Compute resolution-independent safe zones & protected brand geometry.
 */
export function getSafeZones(width = 1080, height = 1920) {
  const isVert = height > width;
  const isSquare = Math.abs(height - width) < 40;
  const marginX = Math.round(width * (isVert ? 0.045 : 0.042));
  const marginTop = Math.round(height * (isVert ? 0.048 : 0.055));
  const marginBot = Math.round(height * (isVert ? 0.052 : 0.06));

  // Protected top-left TRADEOBZ horizontal bug bounds matching BrandWatermark.drawHeaderBug
  const logoW = width === 1080 && height === 1920 ? 180 : Math.round(Math.min(width, height) * 0.165);
  const logoH = Math.round(logoW * 0.34);
  const logoX = width >= 1080 ? 54 : 36;
  const logoY = height >= 1200 ? 110 : 54;

  const logoRect = {
    left: logoX - 16,
    top: logoY - 22,
    right: logoX + logoW + 26,
    bottom: logoY + logoH + 22,
  };

  // Instagram profile grid shows center 4:5 crop (y: 285..1635 on 1080x1920); keep hero focal elements inside
  const gridCrop4x5 = isVert
    ? {
        left: marginX,
        top: Math.round(height * 0.105),
        right: width - marginX,
        bottom: Math.round(height * 0.865),
      }
    : {
        left: marginX,
        top: marginTop,
        right: width - marginX,
        bottom: height - marginBot,
      };

  const contentBox = {
    left: marginX,
    top: isVert ? 92 : isSquare ? 52 : 48,
    right: width - marginX,
    bottom: height - (isVert ? 120 : 58),
  };

  return {
    width,
    height,
    isVert,
    isSquare,
    marginX,
    marginTop,
    marginBot,
    logoRect,
    gridCrop4x5,
    contentBox,
  };
}
