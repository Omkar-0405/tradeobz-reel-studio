import { clamp01, easeOutCubic, easeOutQuart, smoothstep } from "../../engine/DarkDocPalette.js";

export function createScene({ timings, brand, HUD, PALETTE, SAFE, sampleShotCamera }) {
  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 6.5, end: (i + 1) * 6.5 };

  const b0 = beatAt(0); // Hook: Pre-market news entry — 5 key updates for 30 Dec
  const b1 = beatAt(1); // 29 Dec Close: Nifty -116 to 25,274.85, Sensex -337
  const b2 = beatAt(2); // Trigger 1A: Nifty Rebalancing Outflows (BSE, Hindalco, Adani Power)
  const b3 = beatAt(3); // Trigger 1B: Nifty Rebalancing Inflows (Phoenix Mills, Indian Hotels)
  const b4 = beatAt(4); // Trigger 2: 7 New F&O stocks from 30 Dec
  const b5 = beatAt(5); // Trigger 3: Crude Oil, US Yields, Rupee 93.50
  const b6 = beatAt(6); // Trigger 4: US-Cuba, Wall St weakness, Monthly Expiry volatility
  const b7 = beatAt(7); // Trigger 5: YES Bank 30 Dec Board + SMFG extra stake watch
  const b8 = beatAt(8); // Informational Outro: Watchlist prompt + TradeOBz (no Bull/Bear ask)

  const shots = [
    { t: 0, plateKey: "bg", vx: 0.5, vy: 0.48, zoom: 1.03, holdDrift: 0.025, pz: 0.14, overlayDim: 0.44, vignette: 0.46 },
    { t: b1.start, plateKey: "bg", vx: 0.53, vy: 0.46, zoom: 1.08, holdDrift: 0.022, pz: 0.16, transitionDur: 0.52, overlayDim: 0.48 },
    { t: b2.start, plateKey: "bg", vx: 0.48, vy: 0.46, zoom: 1.04, holdDrift: 0.022, pz: 0.16, transitionDur: 0.50, overlayDim: 0.50 },
    { t: b4.start, plateKey: "bg", vx: 0.5, vy: 0.50, zoom: 1.06, holdDrift: 0.022, pz: 0.18, transitionDur: 0.50, overlayDim: 0.52 },
    { t: b5.start, plateKey: "trap", vx: 0.5, vy: 0.50, zoom: 1.04, holdDrift: 0.024, pz: 0.18, transitionDur: 0.50, overlayDim: 0.48, shakeAmp: 0.7 },
    { t: b6.start, plateKey: "trap", vx: 0.54, vy: 0.52, zoom: 1.10, holdDrift: 0.022, pz: 0.22, transitionDur: 0.55, overlayDim: 0.52, shakeAmp: 1.0 },
    { t: b7.start, plateKey: "bg", vx: 0.5, vy: 0.48, zoom: 1.05, holdDrift: 0.020, pz: 0.15, transitionDur: 0.50, overlayDim: 0.50 },
    { t: b8.start, plateKey: "bg", vx: 0.5, vy: 0.50, zoom: 1.02, holdDrift: 0.014, pz: 0.12, transitionDur: 0.50, overlayDim: 0.54 },
  ];

  // Luxury dark glass card with top specular edge, corner brackets & sweep sheen
  const drawLuxuryPanel = (ctx, x, y, w, h, opts = {}) => {
    const {
      accent = PALETTE.gold,
      tag = "",
      title = "",
      sub = "",
      reveal = 1,
      sheenPhase = -1,
      meter = null,
      rightPill = "",
    } = opts;
    if (reveal <= 0.01) return;
    const r = easeOutQuart(reveal);
    ctx.save();
    ctx.globalAlpha *= r;
    ctx.translate(0, (1 - r) * 18);

    // Rich vertical slate gradient body
    const bgGrad = ctx.createLinearGradient(x, y, x, y + h);
    bgGrad.addColorStop(0, "rgba(20, 30, 52, 0.94)");
    bgGrad.addColorStop(1, "rgba(7, 11, 22, 0.97)");
    ctx.fillStyle = bgGrad;
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();

    // Specular 1px rim light along top edge
    const rimGrad = ctx.createLinearGradient(x, y, x + w, y);
    rimGrad.addColorStop(0, "rgba(255,255,255,0.03)");
    rimGrad.addColorStop(0.5, "rgba(255,255,255,0.22)");
    rimGrad.addColorStop(1, "rgba(255,255,255,0.03)");
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 1);
    ctx.lineTo(x + w - 18, y + 1);
    ctx.stroke();

    // Ambient left accent glow bar
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 16;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 16, 7, h - 32, 3.5);
    ctx.fill();
    ctx.restore();

    // Architectural corner tick accents
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.globalAlpha *= 0.65;
    const arm = 10;
    ctx.beginPath();
    ctx.moveTo(x + w - 16 - arm, y + 8);
    ctx.lineTo(x + w - 8, y + 8);
    ctx.lineTo(x + w - 8, y + 8 + arm);
    ctx.stroke();
    ctx.globalAlpha /= 0.65;

    // Optional clipped diagonal glass sheen
    if (sheenPhase >= 0 && sheenPhase <= 1) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.clip();
      const sx = x - 120 + (w + 240) * sheenPhase;
      const sGrad = ctx.createLinearGradient(sx - 60, y, sx + 60, y + h);
      sGrad.addColorStop(0, "rgba(255,255,255,0)");
      sGrad.addColorStop(0.5, "rgba(255,255,255,0.09)");
      sGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sGrad;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    if (tag) {
      ctx.font = `700 20px "Oswald", sans-serif`;
      ctx.fillStyle = accent;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, x + 32, y + 32);
    }

    if (rightPill) {
      ctx.font = `700 18px "Oswald", sans-serif`;
      const pw = ctx.measureText(rightPill).width + 20;
      ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(x + w - pw - 24, y + 18, pw, 28, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.textAlign = "center";
      ctx.fillText(rightPill, x + w - pw * 0.5 - 24, y + 32);
    }

    if (title) {
      ctx.font = `700 33px "Oswald", sans-serif`;
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const ty = tag ? (sub ? y + h * 0.52 : y + h * 0.62) : y + h * 0.5;
      ctx.fillText(title, x + 32, ty);
    }

    if (sub) {
      ctx.font = `400 23px "Kalam", sans-serif`;
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(sub, x + 32, y + h * 0.79);
    }

    if (meter !== null) {
      const mVal = clamp01(meter) * r;
      const mx = x + 32;
      const my = y + h - 18;
      const mw = w - 56;
      ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
      ctx.beginPath();
      ctx.roundRect(mx, my, mw, 6, 3);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(mx, my, Math.max(8, mw * mVal), 6, 3);
      ctx.fill();
    }

    ctx.restore();
  };

  // Inline glowing sparkline for NIFTY card
  const drawMiniDropTrace = (ctx, x, y, w, h, progress, t) => {
    const p = clamp01(progress);
    const pts = [
      [0.0, 0.18],
      [0.2, 0.34],
      [0.42, 0.28],
      [0.65, 0.62],
      [0.82, 0.54],
      [1.0, 0.88],
    ].map(([nx, ny]) => [x + nx * w, y + ny * h]);
    const total = pts.length - 1;
    const mf = p * total;
    const fi = Math.floor(mf);
    const fr = mf - fi;
    const drawn = pts.slice(0, fi + 1);
    if (fi < total) {
      drawn.push([
        pts[fi][0] + (pts[fi + 1][0] - pts[fi][0]) * fr,
        pts[fi][1] + (pts[fi + 1][1] - pts[fi][1]) * fr,
      ]);
    }
    if (drawn.length < 2) return;
    ctx.save();
    ctx.strokeStyle = "rgba(239, 68, 68, 0.22)";
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(x, y + 0.18 * h);
    ctx.lineTo(x + w, y + 0.18 * h);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.shadowColor = PALETTE.crimson;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = PALETTE.crimson;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(drawn[0][0], drawn[0][1]);
    for (let i = 1; i < drawn.length; i++) ctx.lineTo(drawn[i][0], drawn[i][1]);
    ctx.stroke();

    const tip = drawn[drawn.length - 1];
    ctx.fillStyle = PALETTE.text;
    ctx.beginPath();
    ctx.arc(tip[0], tip[1], 5.5 + Math.sin(t * 7) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const renderForeground = (ctx, t) => {
    const stageLeft = SAFE.left;
    const cardWidth = 780;
    const stageCenterX = stageLeft + cardWidth * 0.5; // 446

    // Ambient architectural dot matrix & header telemetry strip
    ctx.save();
    ctx.fillStyle = "rgba(148, 163, 184, 0.06)";
    for (let gx = stageLeft; gx <= stageLeft + cardWidth; gx += 46) {
      for (let gy = 290; gy <= 1190; gy += 46) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
    // Right-side "30 DEC BRIEFING" status badge aligned with chapter pill
    ctx.font = `700 20px "Oswald", sans-serif`;
    const deskTxt = "● 30 DEC DESK";
    const deskW = ctx.measureText(deskTxt).width + 26;
    ctx.fillStyle = "rgba(13, 20, 36, 0.88)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(stageLeft + cardWidth - deskW, SAFE.top, deskW, 38, 19);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.blue;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(deskTxt, stageLeft + cardWidth - deskW * 0.5, SAFE.top + 19);
    ctx.restore();

    let chapterIdx = 1;
    let chapterTitle = "29 DEC CLOSE";
    if (t >= b2.start && t < b4.start) {
      chapterIdx = 2;
      chapterTitle = "REBALANCING";
    } else if (t >= b4.start && t < b5.start) {
      chapterIdx = 3;
      chapterTitle = "NEW F&O STOCKS";
    } else if (t >= b5.start && t < b7.start) {
      chapterIdx = 4;
      chapterTitle = "GLOBAL & EXPIRY";
    } else if (t >= b7.start) {
      chapterIdx = 5;
      chapterTitle = "YES BANK & BRIEF";
    }
    HUD.drawChapterPill(ctx, chapterTitle, chapterIdx, 5);

    // ---- ACT 1 (0 -> b2.start): Premium Opening Entry + 29 Dec Close Terminal ----
    if (t < b2.start) {
      const exitFade = t > b2.start - 0.28 ? 1 - smoothstep(b2.start - 0.28, b2.start, t) : 1;
      ctx.save();
      ctx.globalAlpha *= exitFade;

      if (t < b1.start + 0.15) {
        const hkFade = t < b1.start - 0.1 ? 1 : 1 - smoothstep(b1.start - 0.1, b1.start + 0.15, t);
        const hookRev = t < 0.05 ? 1 : smoothstep(0, 0.35, t);
        ctx.save();
        ctx.globalAlpha *= hkFade;

        // Top live market tape ribbon
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
        ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(stageLeft, 290, cardWidth, 42, 8);
        ctx.fill();
        ctx.stroke();

        ctx.font = `700 20px "Oswald", sans-serif`;
        ctx.fillStyle = PALETTE.goldBright;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(
          "PRE-MARKET DESK  •  NIFTY 25,274.85 (-116)  •  SENSEX (-337)  •  7 NEW F&O",
          stageCenterX,
          311
        );
        ctx.restore();

        HUD.drawPlateHeadline(
          ctx,
          [
            { text: "BEFORE 30 DEC OPEN", color: PALETTE.text, size: 72 },
            { text: "5 BIG NEWS UPDATES!", color: PALETTE.bg, highlightColor: PALETTE.gold, size: 66 },
          ],
          stageCenterX,
          404,
          { lineGap: 88, maxWidth: 780 },
          hookRev
        );

        // Sleek 5-node Orbital Hub
        const hubY = 795;
        const rOrbit = t < 0.05 ? 1 : smoothstep(0, 0.65, t);
        const rot = t * 0.45;
        ctx.save();
        ctx.fillStyle = "rgba(10, 15, 29, 0.90)";
        ctx.beginPath();
        ctx.arc(stageCenterX, hubY, 134, 0, Math.PI * 2);
        ctx.fill();

        // Outer dashed gold orbit
        ctx.strokeStyle = "rgba(245, 158, 11, 0.38)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(stageCenterX, hubY, 178, rot, rot + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Glowing crimson inner sweep ring
        ctx.shadowColor = PALETTE.crimson;
        ctx.shadowBlur = 22;
        ctx.strokeStyle = PALETTE.crimson;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(stageCenterX, hubY, 128, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * easeOutQuart(rOrbit));
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.font = `700 108px "Oswald", sans-serif`;
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("5", stageCenterX, hubY - 12);
        ctx.font = `700 22px "Oswald", sans-serif`;
        ctx.fillStyle = PALETTE.gold;
        ctx.fillText("UPDATES TO TRACK", stageCenterX, hubY + 56);
        ctx.restore();

        // 5 surrounding crisp teaser pills in safe column
        const pills = [
          { x: stageLeft + 10, y: 580, t: "01  REBALANCING", c: PALETTE.crimson },
          { x: stageLeft + 548, y: 580, t: "02  7 NEW F&O", c: PALETTE.emerald },
          { x: stageLeft + 10, y: 970, t: "03  CRUDE & ₹93.50", c: PALETTE.gold },
          { x: stageLeft + 548, y: 970, t: "04  EXPIRY & GLOBAL", c: PALETTE.crimson },
        ];
        pills.forEach((p, idx) => {
          const pr = t < 0.05 ? 1 : smoothstep(0.15 + idx * 0.14, 0.45 + idx * 0.14, t);
          ctx.save();
          ctx.globalAlpha *= easeOutQuart(pr);
          ctx.fillStyle = "rgba(13, 20, 36, 0.92)";
          ctx.strokeStyle = p.c;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, 222, 46, 23);
          ctx.fill();
          ctx.stroke();
          ctx.font = `700 21px "Oswald", sans-serif`;
          ctx.fillStyle = PALETTE.text;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.t, p.x + 111, p.y + 23);
          ctx.restore();
        });

        // Bottom 5th pill centered
        const p5r = t < 0.05 ? 1 : smoothstep(0.55, 0.95, t);
        ctx.save();
        ctx.globalAlpha *= easeOutQuart(p5r);
        ctx.fillStyle = "rgba(13, 20, 36, 0.92)";
        ctx.strokeStyle = PALETTE.blue;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(stageCenterX - 135, 1068, 270, 46, 23);
        ctx.fill();
        ctx.stroke();
        ctx.font = `700 21px "Oswald", sans-serif`;
        ctx.fillStyle = PALETTE.blue;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("05  YES BANK + SMFG", stageCenterX, 1091);
        ctx.restore();

        ctx.restore();
      }

      if (t >= b1.start - 0.15) {
        const b1Enter = smoothstep(b1.start - 0.15, b1.start + 0.25, t);
        ctx.save();
        ctx.globalAlpha *= b1Enter;

        HUD.drawPlateHeadline(
          ctx,
          [
            { text: "29 DEC CLOSING CHECK", color: PALETTE.text, size: 68 },
            { text: "MARKETS CLOSED IN RED", color: PALETTE.goldBright, size: 44, underlineColor: PALETTE.crimson },
          ],
          stageCenterX,
          345,
          { lineGap: 78, maxWidth: 780 },
          b1Enter
        );

        HUD.drawStatCard(
          ctx,
          {
            x: stageLeft,
            y: 515,
            w: cardWidth,
            h: 248,
            tag: "NIFTY 50 • 29 DEC CLOSE",
            valueNum: 25274.85,
            valueSuffix: "",
            decimals: 2,
            headline: "Slipped -116 Points",
            subtext: "Closed near day's lower zone before 30 Dec",
            accent: PALETTE.crimson,
          },
          smoothstep(b1.start - 0.05, b1.start + 0.65, t)
        );
        drawMiniDropTrace(ctx, stageLeft + 505, 558, 235, 108, smoothstep(b1.start + 0.2, b1.start + 1.4, t), t);

        HUD.drawStatCard(
          ctx,
          {
            x: stageLeft,
            y: 794,
            w: cardWidth,
            h: 244,
            tag: "BSE SENSEX • 29 DEC SESSION",
            valuePrefix: "-",
            valueNum: 337,
            valueSuffix: " PTS",
            decimals: 0,
            headline: "Sensex Ended 337 Points Down",
            subtext: "Broad large-cap pressure sets the overnight tone",
            accent: PALETTE.gold,
          },
          smoothstep(b1.start + 0.55, b1.start + 1.25, t)
        );

        HUD.drawClassificationStamp(
          ctx,
          "29 DEC EOD DATA",
          stageLeft + 610,
          810,
          -3,
          PALETTE.crimson,
          smoothstep(b1.start + 1.1, b1.start + 1.6, t)
        );
        ctx.restore();
      }
      ctx.restore();
    }

    // ---- ACT 2 (b2.start -> b4.start): TRIGGER 1 - NIFTY REBALANCING SPLIT TERMINAL ----
    if (t >= b2.start - 0.15 && t < b4.start) {
      const enter = smoothstep(b2.start - 0.15, b2.start + 0.25, t);
      const exit = t > b4.start - 0.26 ? 1 - smoothstep(b4.start - 0.26, b4.start, t) : 1;
      ctx.save();
      ctx.globalAlpha *= enter * exit;

      HUD.drawPlateHeadline(
        ctx,
        [
          { text: "1. NIFTY REBALANCING", color: PALETTE.text, size: 68 },
          { text: "YEAR-END PASSIVE FLOW SHIFT", color: PALETTE.goldBright, size: 42, underlineColor: PALETTE.crimson },
        ],
        stageCenterX,
        342,
        { lineGap: 78, maxWidth: 780 },
        enter
      );

      // Left Outflows Panel
      const outRev = smoothstep(b2.start, b2.start + 0.45, t);
      ctx.save();
      ctx.globalAlpha *= outRev;
      const gOut = ctx.createLinearGradient(stageLeft, 495, stageLeft, 1085);
      gOut.addColorStop(0, "rgba(25, 16, 28, 0.94)");
      gOut.addColorStop(1, "rgba(9, 11, 20, 0.97)");
      ctx.fillStyle = gOut;
      ctx.strokeStyle = PALETTE.crimson;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(stageLeft, 495, 374, 585, 20);
      ctx.fill();
      ctx.stroke();

      ctx.font = `700 30px "Oswald", sans-serif`;
      ctx.fillStyle = PALETTE.crimson;
      ctx.textAlign = "center";
      ctx.fillText("OUTFLOWS EXPECTED ▼", stageLeft + 187, 544);

      drawLuxuryPanel(ctx, stageLeft + 20, 586, 334, 134, {
        accent: PALETTE.crimson,
        tag: "OUTFLOW WATCH",
        rightPill: "SELL ▼",
        title: "BSE",
        meter: 0.78,
        reveal: smoothstep(b2.start + 0.2, b2.start + 0.75, t),
        sheenPhase: clamp01((t - (b2.start + 0.4)) * 1.4),
      });
      drawLuxuryPanel(ctx, stageLeft + 20, 742, 334, 134, {
        accent: PALETTE.crimson,
        tag: "OUTFLOW WATCH",
        rightPill: "SELL ▼",
        title: "HINDALCO",
        meter: 0.72,
        reveal: smoothstep(b2.start + 0.45, b2.start + 1.0, t),
        sheenPhase: clamp01((t - (b2.start + 0.7)) * 1.4),
      });
      drawLuxuryPanel(ctx, stageLeft + 20, 898, 334, 134, {
        accent: PALETTE.crimson,
        tag: "OUTFLOW WATCH",
        rightPill: "SELL ▼",
        title: "ADANI POWER",
        meter: 0.68,
        reveal: smoothstep(b2.start + 0.7, b2.start + 1.25, t),
        sheenPhase: clamp01((t - (b2.start + 1.0)) * 1.4),
      });
      ctx.restore();

      // Right Inflows Panel
      if (t >= b3.start - 0.15) {
        const inRev = smoothstep(b3.start - 0.1, b3.start + 0.4, t);
        ctx.save();
        ctx.globalAlpha *= inRev;
        const gIn = ctx.createLinearGradient(stageLeft + 404, 495, stageLeft + 404, 1085);
        gIn.addColorStop(0, "rgba(12, 32, 34, 0.94)");
        gIn.addColorStop(1, "rgba(8, 12, 22, 0.97)");
        ctx.fillStyle = gIn;
        ctx.strokeStyle = PALETTE.emerald;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(stageLeft + 404, 495, 374, 585, 20);
        ctx.fill();
        ctx.stroke();

        ctx.font = `700 30px "Oswald", sans-serif`;
        ctx.fillStyle = PALETTE.emerald;
        ctx.textAlign = "center";
        ctx.fillText("INFLOWS EXPECTED ▲", stageLeft + 591, 544);

        drawLuxuryPanel(ctx, stageLeft + 424, 606, 334, 148, {
          accent: PALETTE.emerald,
          tag: "INFLOW WATCH",
          rightPill: "BUY ▲",
          title: "PHOENIX MILLS",
          meter: 0.85,
          reveal: smoothstep(b3.start + 0.1, b3.start + 0.65, t),
          sheenPhase: clamp01((t - (b3.start + 0.25)) * 1.4),
        });
        drawLuxuryPanel(ctx, stageLeft + 424, 782, 334, 148, {
          accent: PALETTE.emerald,
          tag: "INFLOW WATCH",
          rightPill: "BUY ▲",
          title: "INDIAN HOTELS",
          meter: 0.82,
          reveal: smoothstep(b3.start + 0.35, b3.start + 0.9, t),
          sheenPhase: clamp01((t - (b3.start + 0.55)) * 1.4),
        });

        HUD.drawClassificationStamp(
          ctx,
          "PASSIVE REBALANCE",
          stageLeft + 591,
          1004,
          -3,
          PALETTE.emerald,
          smoothstep(b3.start + 0.5, b3.start + 0.95, t)
        );
        ctx.restore();
      }
      ctx.restore();
    }

    // ---- ACT 3 (b4.start -> b5.start): TRIGGER 2 - 7 NEW F&O LAUNCH BOARD ----
    if (t >= b4.start - 0.15 && t < b5.start) {
      const enter = smoothstep(b4.start - 0.15, b4.start + 0.25, t);
      const exit = t > b5.start - 0.26 ? 1 - smoothstep(b5.start - 0.26, b5.start, t) : 1;
      ctx.save();
      ctx.globalAlpha *= enter * exit;

      HUD.drawPlateHeadline(
        ctx,
        [
          { text: "2. NSE F&O EXPANSION", color: PALETTE.text, size: 68 },
          { text: "7 NEW STOCKS LIVE FROM 30 DEC", color: PALETTE.bg, highlightColor: PALETTE.gold, size: 42 },
        ],
        stageCenterX,
        342,
        { lineGap: 82, maxWidth: 780 },
        enter
      );

      const stocks = [
        { name: "CUPID", tag: "STOCK #01", pill: "NEW F&O" },
        { name: "GROWW", tag: "STOCK #02", pill: "NEW F&O" },
        { name: "HBL ENGINEERING", tag: "STOCK #03", pill: "NEW F&O" },
        { name: "LENSKART", tag: "STOCK #04", pill: "NEW F&O" },
        { name: "LLOYDS METALS", tag: "STOCK #05", pill: "NEW F&O" },
        { name: "TD POWER SYSTEMS", tag: "STOCK #06", pill: "NEW F&O" },
      ];

      stocks.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = stageLeft + col * 398;
        const cy = 502 + row * 144;
        const tStart = b4.start + 0.2 + idx * 0.44;
        const rev = smoothstep(tStart, tStart + 0.5, t);
        drawLuxuryPanel(ctx, cx, cy, 380, 126, {
          accent: col === 0 ? PALETTE.blue : PALETTE.emerald,
          tag: st.tag,
          rightPill: st.pill,
          title: st.name,
          meter: 1,
          reveal: rev,
          sheenPhase: clamp01((t - (tStart + 0.15)) * 1.4),
        });
      });

      const wRev = smoothstep(b4.start + 3.1, b4.start + 3.7, t);
      drawLuxuryPanel(ctx, stageLeft, 936, cardWidth, 128, {
        accent: PALETTE.gold,
        tag: "STOCK #07 • LIVE EFFECTIVE 30 DEC",
        title: "WOCKHARDT",
        meter: 1,
        reveal: wRev,
        sheenPhase: clamp01((t - (b4.start + 3.3)) * 1.4),
      });

      HUD.drawClassificationStamp(
        ctx,
        "ALL 7 F&O LIVE",
        stageLeft + 610,
        1000,
        -3,
        PALETTE.emerald,
        smoothstep(b4.start + 3.4, b4.start + 4.0, t)
      );
      ctx.restore();
    }

    // ---- ACT 4 (b5.start -> b7.start): TRIGGERS 3 & 4 - MACRO PRESSURE & EXPIRY RADAR ----
    if (t >= b5.start - 0.15 && t < b7.start) {
      const enter = smoothstep(b5.start - 0.15, b5.start + 0.25, t);
      const exit = t > b7.start - 0.26 ? 1 - smoothstep(b7.start - 0.26, b7.start, t) : 1;
      ctx.save();
      ctx.globalAlpha *= enter * exit;

      HUD.drawPlateHeadline(
        ctx,
        [
          { text: "3 & 4. GLOBAL HEADWINDS", color: PALETTE.text, size: 64 },
          { text: "CRUDE • YIELDS • ₹93.50 • EXPIRY", color: PALETTE.crimson, size: 38, underlineColor: PALETTE.gold },
        ],
        stageCenterX,
        340,
        { lineGap: 76, maxWidth: 780 },
        enter
      );

      drawLuxuryPanel(ctx, stageLeft, 484, 378, 138, {
        accent: PALETTE.crimson,
        tag: "COMMODITY",
        rightPill: "UP ▲",
        title: "CRUDE OIL RISING",
        meter: 0.84,
        reveal: smoothstep(b5.start + 0.1, b5.start + 0.65, t),
        sheenPhase: clamp01((t - (b5.start + 0.2)) * 1.4),
      });
      drawLuxuryPanel(ctx, stageLeft + 400, 484, 378, 138, {
        accent: PALETTE.gold,
        tag: "BOND MARKET",
        rightPill: "HIGH ▲",
        title: "US TREASURY YIELDS",
        meter: 0.78,
        reveal: smoothstep(b5.start + 0.45, b5.start + 1.05, t),
        sheenPhase: clamp01((t - (b5.start + 0.6)) * 1.4),
      });
      drawLuxuryPanel(ctx, stageLeft, 642, cardWidth, 134, {
        accent: PALETTE.crimson,
        tag: "CURRENCY PRESSURE • USD/INR",
        rightPill: "WEAK ₹",
        title: "RUPEE NEAR ₹93.50 LEVEL",
        meter: 0.90,
        reveal: smoothstep(b5.start + 1.1, b5.start + 1.75, t),
        sheenPhase: clamp01((t - (b5.start + 1.3)) * 1.4),
      });

      if (t >= b6.start - 0.15) {
        drawLuxuryPanel(ctx, stageLeft, 796, cardWidth, 126, {
          accent: PALETTE.gold,
          tag: "GEOPOLITICAL + OVERNIGHT CUE",
          rightPill: "RISK ALERT",
          title: "US-CUBA TENSIONS + WALL ST WEAKNESS",
          meter: 0.76,
          reveal: smoothstep(b6.start, b6.start + 0.55, t),
          sheenPhase: clamp01((t - (b6.start + 0.2)) * 1.3),
        });

        HUD.drawDarkTrajectory(
          ctx,
          {
            x: stageLeft,
            y: 940,
            w: cardWidth,
            h: 248,
            points: [
              [0.03, 0.55],
              [0.18, 0.24],
              [0.34, 0.74],
              [0.50, 0.28],
              [0.68, 0.80],
              [0.84, 0.20],
              [0.97, 0.66],
            ],
            thresholdY: 0.50,
            thresholdLabel: "DEC MONTHLY EXPIRY ADJUSTMENTS",
            endLabel: "ELEVATED VOLATILITY",
          },
          smoothstep(b6.start + 0.4, b6.end - 0.2, t),
          t
        );
      }
      ctx.restore();
    }

    // ---- ACT 5 (b7.start -> end): YES BANK + SMFG + INFORMATIONAL MORNING SUMMARY CLOSER ----
    if (t >= b7.start - 0.15) {
      const enter = smoothstep(b7.start - 0.15, b7.start + 0.25, t);
      ctx.save();
      ctx.globalAlpha *= enter;

      if (t < b8.start + 0.15) {
        const b7Fade = t < b8.start - 0.12 ? 1 : 1 - smoothstep(b8.start - 0.12, b8.start + 0.15, t);
        ctx.save();
        ctx.globalAlpha *= b7Fade;

        HUD.drawPlateHeadline(
          ctx,
          [
            { text: "5. YES BANK IN FOCUS", color: PALETTE.text, size: 66 },
            { text: "30 DEC BOARD + SMFG STAKE", color: PALETTE.bg, highlightColor: PALETTE.gold, size: 42 },
          ],
          stageCenterX,
          345,
          { lineGap: 80, maxWidth: 780 },
          smoothstep(b7.start, b7.start + 0.35, t)
        );

        drawLuxuryPanel(ctx, stageLeft, 515, cardWidth, 210, {
          accent: PALETTE.gold,
          tag: "YES BANK • 30 DEC BOARD MEETING",
          rightPill: "TODAY",
          title: "BOARD FUNDRAISING TERMS",
          sub: "Key capital-raising discussion on market radar",
          meter: 0.88,
          reveal: smoothstep(b7.start + 0.15, b7.start + 0.75, t),
          sheenPhase: clamp01((t - (b7.start + 0.35)) * 1.3),
        });

        drawLuxuryPanel(ctx, stageLeft, 765, cardWidth, 210, {
          accent: PALETTE.emerald,
          tag: "STRATEGIC INVESTOR WATCH • JAPAN",
          rightPill: "STAKE NEWS",
          title: "SMFG ADDITIONAL STAKE EVALUATION",
          sub: "Keeps YES Bank in spotlight through the session",
          meter: 0.82,
          reveal: smoothstep(b7.start + 0.85, b7.start + 1.45, t),
          sheenPhase: clamp01((t - (b7.start + 1.05)) * 1.3),
        });

        HUD.drawClassificationStamp(
          ctx,
          "STOCK IN LIMELIGHT",
          stageLeft + 595,
          752,
          -3,
          PALETTE.gold,
          smoothstep(b7.start + 1.3, b7.start + 1.85, t)
        );
        ctx.restore();
      }

      if (t >= b8.start - 0.15) {
        const b8Enter = smoothstep(b8.start - 0.15, b8.start + 0.25, t);
        ctx.save();
        ctx.globalAlpha *= b8Enter;

        HUD.drawPlateHeadline(
          ctx,
          [
            { text: "30 DEC MORNING DESK", color: PALETTE.text, size: 68 },
            { text: "SAVE THIS BRIEFING", color: PALETTE.bg, highlightColor: PALETTE.gold, size: 46 },
          ],
          stageCenterX,
          345,
          { lineGap: 82, maxWidth: 780 },
          b8Enter
        );

        // Clean 5-point informational recap bar grid (zero Bullish/Bearish ask!)
        const summaryRev = smoothstep(b8.start + 0.05, b8.start + 0.55, t);
        drawLuxuryPanel(ctx, stageLeft, 502, cardWidth, 246, {
          accent: PALETTE.blue,
          tag: "TODAY'S 5-KEY WATCHLIST",
          rightPill: "30 DEC",
          title: "1. NIFTY 25,274.85  •  2. REBALANCING FLOWS",
          sub: "3. 7 New F&O  •  4. Crude / ₹93.50 / Expiry  •  5. YES Bank + SMFG",
          meter: 1,
          reveal: summaryRev,
          sheenPhase: clamp01((t - (b8.start + 0.25)) * 1.1),
        });

        const closerRev = smoothstep(b8.start + 0.30, b8.start + 0.95, t);
        ctx.save();
        const closeGrad = ctx.createLinearGradient(stageLeft, 782, stageLeft, 1152);
        closeGrad.addColorStop(0, "rgba(18, 28, 48, 0.95)");
        closeGrad.addColorStop(1, "rgba(7, 11, 22, 0.98)");
        ctx.fillStyle = closeGrad;
        ctx.strokeStyle = "rgba(245, 158, 11, 0.52)";
        ctx.lineWidth = 2.5;
        ctx.globalAlpha *= closerRev;
        ctx.beginPath();
        ctx.roundRect(stageLeft, 782, cardWidth, 370, 22);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        brand.drawClosingStamp(
          ctx,
          stageCenterX,
          944,
          closerRev,
          "FOLLOW @TRADEOBZ  •  COMMENT STOCK TO WATCH"
        );

        ctx.save();
        ctx.globalAlpha *= closerRev;
        ctx.font = `400 23px "Kalam", sans-serif`;
        ctx.fillStyle = PALETTE.muted;
        ctx.textAlign = "center";
        ctx.fillText(
          "29 Dec NSE News Briefing • Educational only",
          stageCenterX,
          1118
        );
        ctx.restore();

        ctx.restore();
      }

      ctx.restore();
    }
  };

  return {
    getCamera: (t) => sampleShotCamera(shots, t),
    renderForeground,
  };
}
