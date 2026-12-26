import { COVER_PALETTE } from "../config/BrandConfig.js";
import { TypographyEngine } from "../typography/TypographyEngine.js";
import {
  drawSubtlePaperGrid,
  drawProtectedSpeedRays,
  drawScatteredSparkles,
} from "../visuals/DecorativeElements.js";
import { renderDateBadge, renderCuriosityBadge } from "../visuals/CalloutRenderer.js";
import { StickmanScenes } from "../visuals/StickmanScenes.js";
import { CompositionValidator } from "../planner/CompositionValidator.js";

/**
 * Shared non-duplicated canvas composition helpers parameterized by each layout template.
 */
export function renderPaperStageBackdrop(ctx, plan, env, extraProtected = []) {
  const { width, height, safeZones, seed } = plan;

  if (env.paper) {
    env.paper.drawBackground(ctx, width, height);
  } else {
    ctx.fillStyle = COVER_PALETTE.paper;
    ctx.fillRect(0, 0, width, height);
  }

  drawSubtlePaperGrid(ctx, width, height);

  const protectedRects = [
    safeZones.logoRect,
    plan.dateRect,
    plan.headlineRect,
    plan.ctaRect,
    ...extraProtected,
  ];
  drawProtectedSpeedRays(ctx, width, height, protectedRects, {
    mode: plan.rayMode,
    seed: seed + 17,
  });
}

export function renderHeaderSection(ctx, plan, opts = {}) {
  const { dateText, dateRect, dateBadgeStyle, headline, headlineRect, skeleton, seed } = plan;
  const dateBox = renderDateBadge(ctx, dateText, dateRect, dateBadgeStyle, seed + 3);
  if (dateBox) plan.validationReport.rects.date = dateBox;

  const lines = headline.lines || [];
  const lineBoxes = [];
  const anchorX =
    skeleton.headlineAlign === "left"
      ? headlineRect.left + 8
      : skeleton.headlineAlign === "right"
      ? headlineRect.right - 8
      : headlineRect.cx;

  if (lines.length === 1) {
    const b1 = TypographyEngine.renderRichHeadlineLine(ctx, lines[0], anchorX, headlineRect.cy, headlineRect.width, {
      align: skeleton.headlineAlign,
      angleDeg: opts.angleDeg ?? skeleton.headlineAngleDeg,
      seed: seed + 41,
    });
    lineBoxes.push(b1);
  } else if (lines.length >= 2) {
    const topY = headlineRect.top + headlineRect.height * 0.30;
    const botY = headlineRect.top + headlineRect.height * 0.78;
    const b1 = TypographyEngine.renderRichHeadlineLine(ctx, lines[0], anchorX, topY, headlineRect.width, {
      align: skeleton.headlineAlign,
      angleDeg: opts.angleDeg ?? skeleton.headlineAngleDeg,
      seed: seed + 41,
    });
    const b2 = TypographyEngine.renderRichHeadlineLine(
      ctx,
      lines[1],
      anchorX,
      Math.max(botY, b1.bottom + lines[1].fontSize * 0.46),
      headlineRect.width,
      {
        align: skeleton.headlineAlign,
        angleDeg: (opts.angleDeg ?? skeleton.headlineAngleDeg) * 0.65,
        seed: seed + 73,
      }
    );
    lineBoxes.push(b1, b2);
  }

  if (lineBoxes.length) {
    plan.validationReport.rects.headline = {
      left: Math.min(...lineBoxes.map((b) => b.left)),
      top: Math.min(...lineBoxes.map((b) => b.top)),
      right: Math.max(...lineBoxes.map((b) => b.right)),
      bottom: Math.max(...lineBoxes.map((b) => b.bottom)),
    };
  }
}

export function renderStickmanAndCtaFooter(ctx, plan, env, chartPointTarget = null) {
  const stickBounds = StickmanScenes.render(
    ctx,
    env.stickman,
    {
      ...plan.stickman,
      pointTarget: chartPointTarget || plan.stickman.pointTarget,
      seed: plan.seed + 211,
    },
    env
  );
  if (stickBounds) {
    plan.validationReport.rects.stickman = stickBounds;
  }

  if (plan.ctaRect && plan.cta?.text) {
    const renderedCta = renderCuriosityBadge(
      ctx,
      plan.cta.text,
      plan.cta.subtext,
      plan.ctaRect,
      plan.cta.style,
      plan.seed + 311
    );
    if (renderedCta) plan.validationReport.rects.cta = renderedCta;
  }
}

export function finishCoverBrandingAndDebug(ctx, plan, spec, env, sparklePts = []) {
  if (sparklePts.length) {
    drawScatteredSparkles(ctx, sparklePts, [plan.safeZones.logoRect, plan.headlineRect], plan.seed + 419);
  }

  // Persistent protected top-left TRADEOBZ asset bug
  if (env.brand) {
    env.brand.drawHeaderBug(ctx, plan.width, plan.height);
  }

  if (spec.debug) {
    CompositionValidator.drawDebugOverlay(ctx, plan.validationReport, plan.safeZones);
  }
}
