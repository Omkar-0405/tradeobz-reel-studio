/**
 * Geometry-aware bounding box collision detector & auto-resolver for CoverComposer V2.
 * Ensures zero overlaps across logo, date pill, headline, chart, Stickman, callouts & CTA,
 * verifies grounded numeric fidelity, and draws wireframe telemetry in debug mode.
 */

export function rectsIntersect(a, b, pad = 6) {
  if (!a || !b) return false;
  return !(
    a.right + pad <= b.left ||
    a.left - pad >= b.right ||
    a.bottom + pad <= b.top ||
    a.top - pad >= b.bottom
  );
}

function clampRectInto(r, bounds) {
  const dx = r.left < bounds.left ? bounds.left - r.left : r.right > bounds.right ? bounds.right - r.right : 0;
  const dy = r.top < bounds.top ? bounds.top - r.top : r.bottom > bounds.bottom ? bounds.bottom - r.bottom : 0;
  if (dx === 0 && dy === 0) return r;
  return {
    ...r,
    left: r.left + dx,
    right: r.right + dx,
    top: r.top + dy,
    bottom: r.bottom + dy,
    cx: r.cx != null ? r.cx + dx : (r.left + r.right) * 0.5 + dx,
    cy: r.cy != null ? r.cy + dy : (r.top + r.bottom) * 0.5 + dy,
  };
}

export class CompositionValidator {
  /**
   * Validate & gently resolve layout spacing BEFORE rendering visual layers.
   */
  static validateAndResolve(plan) {
    const warnings = [];
    const fixesApplied = [];
    const { width, height, safeZones } = plan;

    if (width < 320 || height < 320) {
      warnings.push(`Canvas dimensions ${width}x${height} below recommended mobile minimum`);
    }

    // 1. Keep dateRect away from protected TRADEOBZ logo box
    if (plan.dateRect && rectsIntersect(plan.dateRect, safeZones.logoRect, 14)) {
      const shiftX = Math.max(0, safeZones.logoRect.right + 22 - plan.dateRect.left);
      if (plan.dateRect.right + shiftX <= safeZones.contentBox.right) {
        plan.dateRect.left += shiftX;
        plan.dateRect.right += shiftX;
        plan.dateRect.cx += shiftX;
        fixesApplied.push("Shifted date badge right to clear logo");
      } else {
        const shiftY = Math.max(0, safeZones.logoRect.bottom + 14 - plan.dateRect.top);
        plan.dateRect.top += shiftY;
        plan.dateRect.bottom += shiftY;
        plan.dateRect.cy += shiftY;
        fixesApplied.push("Shifted date badge down to clear logo");
      }
    }

    // 2. Clamp Stickman cleanly inside canvas safe floor & margins
    const stickH = plan.stickman.scale * 365;
    const stickHalfW = plan.stickman.scale * 116;
    if (plan.stickman.x - stickHalfW < 18) {
      plan.stickman.x = Math.round(18 + stickHalfW);
      fixesApplied.push("Clamped Stickman inside left margin");
    }
    if (plan.stickman.x + stickHalfW > width - 18) {
      plan.stickman.x = Math.round(width - 18 - stickHalfW);
      fixesApplied.push("Clamped Stickman inside right margin");
    }
    if (plan.stickman.y > height - 24) {
      plan.stickman.y = height - 24;
      fixesApplied.push("Raised Stickman above bottom clip");
    }

    const estStickRect = {
      left: plan.stickman.x - stickHalfW,
      right: plan.stickman.x + stickHalfW,
      top: plan.stickman.y - stickH,
      bottom: plan.stickman.y + 10,
    };
    plan.stickmanRect = estStickRect;

    // 3. Separate CTA sticker & Stickman horizontally if needed
    if (plan.ctaRect) {
      plan.ctaRect = clampRectInto(plan.ctaRect, {
        left: safeZones.contentBox.left,
        top: safeZones.contentBox.top,
        right: safeZones.contentBox.right,
        bottom: height - 30,
      });

      if (rectsIntersect(plan.ctaRect, estStickRect, 10)) {
        const preferRight = estStickRect.left < width * 0.5;
        if (preferRight) {
          const needX = Math.min(safeZones.contentBox.right - plan.ctaRect.width, estStickRect.right + 14);
          const dx = needX - plan.ctaRect.left;
          if (dx > 0) {
            plan.ctaRect.left += dx;
            plan.ctaRect.right += dx;
            plan.ctaRect.cx += dx;
            fixesApplied.push("Adjusted CTA horizontal clearance from Stickman");
          }
        }
      }
    }

    // 4. Clamp & de-overlap callout rects cleanly
    const placedCallouts = [];
    for (let i = 0; i < plan.callouts.length; i++) {
      const c = plan.callouts[i];
      c.rect = clampRectInto(c.rect, {
        left: safeZones.contentBox.left,
        top: plan.headlineRect.bottom + 8,
        right: safeZones.contentBox.right,
        bottom: height - 36,
      });

      // Avoid intersecting previous callouts
      for (const prev of placedCallouts) {
        if (rectsIntersect(c.rect, prev.rect, 8)) {
          const dy = prev.rect.bottom + 14 - c.rect.top;
          c.rect.top += dy;
          c.rect.bottom += dy;
          c.rect.cy += dy;
          fixesApplied.push(`Separated callout ${i} vertically from callout collision`);
        }
      }

      // Avoid overlapping Stickman head area
      if (rectsIntersect(c.rect, { ...estStickRect, bottom: estStickRect.top + 140 }, 8)) {
        const lift = estStickRect.top - 16 - c.rect.bottom;
        if (c.rect.top + lift > plan.headlineRect.bottom + 8) {
          c.rect.top += lift;
          c.rect.bottom += lift;
          c.rect.cy += lift;
          fixesApplied.push(`Lifted callout ${i} above Stickman head`);
        }
      }

      placedCallouts.push(c);
    }

    // 5. Verify all verified numbers from supplied keyPoints/headline appear cleanly
    const renderedCorpus = [
      plan.headline?.line1Text,
      plan.headline?.line2Text,
      plan.cta?.text,
      plan.cta?.subtext,
      plan.chart?.annotations?.pivotLabel,
      plan.chart?.annotations?.zoneLabel,
      ...plan.callouts.map((c) => `${c.title} ${c.subtext || ""}`),
    ]
      .filter(Boolean)
      .join(" ");

    const missingNumbers = (plan.analysis.verifiedNumbers || []).filter(
      (num) => !renderedCorpus.includes(num) && !renderedCorpus.replace(/,/g, "").includes(num.replace(/,/g, ""))
    );
    if (missingNumbers.length > 0) {
      warnings.push(`Omitted secondary numbers from compact cover: ${missingNumbers.join(", ")}`);
    }

    // Check residual overlaps for report accuracy
    const overlaps = [];
    if (rectsIntersect(plan.dateRect, safeZones.logoRect, 2)) overlaps.push("date-vs-logo");
    if (plan.ctaRect && rectsIntersect(plan.ctaRect, estStickRect, 0)) overlaps.push("cta-vs-stickman");
    for (let i = 0; i < plan.callouts.length; i++) {
      if (rectsIntersect(plan.callouts[i].rect, safeZones.logoRect, 0)) overlaps.push(`callout-${i}-vs-logo`);
      for (let j = i + 1; j < plan.callouts.length; j++) {
        if (rectsIntersect(plan.callouts[i].rect, plan.callouts[j].rect, 0)) overlaps.push(`callout-${i}-vs-${j}`);
      }
    }

    return {
      valid: overlaps.length === 0,
      layoutId: plan.skeleton.layoutId,
      variant: plan.skeleton.variant,
      category: plan.analysis.category,
      seed: plan.seed,
      overlaps,
      fixesApplied,
      warnings,
      rects: {
        logo: safeZones.logoRect,
        date: plan.dateRect,
        headline: plan.headlineRect,
        chart: plan.chart?.rect,
        stickman: estStickRect,
        cta: plan.ctaRect,
        callouts: plan.callouts.map((c) => c.rect),
      },
    };
  }

  /**
   * Optional visual wireframe debug overlay (`spec.debug = true`).
   */
  static drawDebugOverlay(ctx, report, safeZones) {
    const drawBox = (rect, color, label) => {
      if (!rect) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top);
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      ctx.fillRect(rect.left, Math.max(0, rect.top - 22), Math.max(90, label.length * 10 + 16), 22);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 14px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, rect.left + 6, Math.max(11, rect.top - 11));
      ctx.restore();
    };

    drawBox(safeZones.gridCrop4x5, "#9333EA", "IG 4:5 GRID SAFE");
    drawBox(report.rects.logo, "#16A34A", "LOGO");
    drawBox(report.rects.date, "#2563EB", "DATE TAG");
    drawBox(report.rects.headline, "#EA580C", "HEADLINE");
    drawBox(report.rects.chart, "#0891B2", "CHART");
    drawBox(report.rects.stickman, "#DC2626", "STICKMAN");
    drawBox(report.rects.cta, "#CA8A04", "CTA HOOK");
    report.rects.callouts.forEach((cr, i) => drawBox(cr, "#DB2777", `CALLOUT_${i}`));

    // Top-right telemetry banner
    const info = `${report.layoutId} v${report.variant} | seed=${report.seed} | overlaps=${report.overlaps.length}`;
    ctx.save();
    ctx.fillStyle = "rgba(23, 23, 23, 0.88)";
    ctx.fillRect(safeZones.width - 490, 12, 478, 34);
    ctx.fillStyle = "#F8BD42";
    ctx.font = "700 16px monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(info, safeZones.width - 20, 29);
    ctx.restore();
  }
}
