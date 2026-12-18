/**
 * Seeded warm matte archival cream paper (#F6F2E4, subtle #F5F1E3-#F7F3E6 grain) & soft vignette.
 */
export class SketchPaper {
  constructor(options = {}) {
    this.baseColor = options.baseColor || "#F6F2E4";
    this.notebookLines = Boolean(options.notebookLines);
    this.pattern = null;
  }

  #ensurePattern(ctx) {
    if (this.pattern) return this.pattern;
    const tile = document.createElement("canvas");
    tile.width = 256;
    tile.height = 256;
    const pctx = tile.getContext("2d");

    pctx.fillStyle = this.baseColor;
    pctx.fillRect(0, 0, 256, 256);

    // Deterministic LCG PRNG for crisp flicker-free matte grain (#F5F1E3 - #F7F3E6)
    let seed = 48271;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 2000; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 0.45 + rand() * 1.15;
      const pick = rand();
      pctx.fillStyle =
        pick > 0.62
          ? "rgba(247, 243, 230, 0.55)"
          : pick > 0.28
          ? "rgba(245, 241, 227, 0.65)"
          : "rgba(138, 122, 95, 0.042)";
      pctx.beginPath();
      pctx.arc(x, y, r, 0, Math.PI * 2);
      pctx.fill();
    }

    // Tiny organic matte paper fibers
    pctx.lineWidth = 0.6;
    for (let i = 0; i < 95; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const ang = rand() * Math.PI * 2;
      const len = 3 + rand() * 7;
      pctx.strokeStyle = "rgba(150, 134, 106, 0.048)";
      pctx.beginPath();
      pctx.moveTo(x, y);
      pctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      pctx.stroke();
    }

    this.pattern = ctx.createPattern(tile, "repeat");
    return this.pattern;
  }

  drawBackground(ctx, width, height) {
    const pat = this.#ensurePattern(ctx);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = pat || this.baseColor;
    ctx.fillRect(0, 0, width, height);

    if (this.notebookLines) {
      ctx.strokeStyle = "rgba(110, 130, 165, 0.11)";
      ctx.lineWidth = 1.5;
      const spacing = 54;
      for (let y = 140; y < height - 80; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(201, 59, 59, 0.14)";
      ctx.beginPath();
      ctx.moveTo(92, 0);
      ctx.lineTo(92, height);
      ctx.stroke();
    }

    // Soft perimeter vignette matched cleanly to cream paper vs crisp whiteboard
    const isCrispWhite = this.baseColor.toUpperCase() === "#FAFAF5" || this.baseColor.toUpperCase() === "#F4F8F7";
    const cx = width * 0.5;
    const cy = height * 0.48;
    const grad = ctx.createRadialGradient(
      cx,
      cy,
      Math.min(width, height) * 0.36,
      cx,
      cy,
      Math.max(width, height) * 0.80
    );
    grad.addColorStop(0, "rgba(255, 255, 255, 0)");
    grad.addColorStop(
      1,
      isCrispWhite ? "rgba(180, 184, 178, 0.14)" : "rgba(186, 170, 142, 0.19)"
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
