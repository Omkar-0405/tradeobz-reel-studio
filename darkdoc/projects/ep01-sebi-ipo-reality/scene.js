import { clamp01, smoothstep } from "../../engine/DarkDocPalette.js";

export function createScene({ timings, brand, HUD, PALETTE, SAFE, sampleShotCamera }) {
  const beats = timings.beats || [];
  const beatAt = (i) => beats[i] || { start: i * 3.0, end: (i + 1) * 3.0 };

  const b0 = beatAt(0);   // Hook: 54% IPOs dump in 7 days
  const b1 = beatAt(1);   // SEBI scanned 144 IPOs
  const b2 = beatAt(2);   // 54% sold in week 1
  const b3 = beatAt(3);   // Interactive question: who was selling?
  const b4 = beatAt(4);   // Banks sold 79.8%
  const b5 = beatAt(5);   // Mutual funds only 3.3%
  const b6 = beatAt(6);   // Interactive reflection: do you make this mistake?
  const b7 = beatAt(7);   // +20% gain = 67.6% sold
  const b8 = beatAt(8);   // Loss = 23.3% exited
  const b9 = beatAt(9);   // Hype exits. Retail holds.
  const b10 = beatAt(10); // Interactive dilemma: Flip or Hold? Comment below
  const b11 = beatAt(11); // Proper closer: Comment IPO + Follow TradeOBz

  const shots = [
    { t: 0, plateKey: "bg", vx: 0.5, vy: 0.48, zoom: 1.03, holdDrift: 0.024, pz: 0.14, overlayDim: 0.42, vignette: 0.42 },
    { t: b1.start, plateKey: "bg", vx: 0.5, vy: 0.45, zoom: 1.07, holdDrift: 0.024, pz: 0.16, transitionDur: 0.55, overlayDim: 0.46 },
    { t: b4.start, plateKey: "bg", vx: 0.54, vy: 0.46, zoom: 1.12, holdDrift: 0.022, pz: 0.18, transitionDur: 0.55, overlayDim: 0.52 },
    { t: b6.start, plateKey: "trap", vx: 0.5, vy: 0.52, zoom: 1.05, holdDrift: 0.024, pz: 0.18, transitionDur: 0.50, overlayDim: 0.44, shakeAmp: 0.9 },
    { t: b8.start, plateKey: "trap", vx: 0.53, vy: 0.54, zoom: 1.11, holdDrift: 0.022, pz: 0.22, transitionDur: 0.55, overlayDim: 0.48, shakeAmp: 1.2 },
    { t: b10.start, plateKey: "bg", vx: 0.5, vy: 0.50, zoom: 1.02, holdDrift: 0.014, pz: 0.12, transitionDur: 0.55, overlayDim: 0.52 },
  ];

  const renderForeground = (ctx, t) => {
    const stageLeft = SAFE.left;
    const stageCenterX = 480;
    const cardWidth = 780;

    let chapterIdx = 1;
    let chapterTitle = "THE HIDDEN FLIP";
    if (t >= b4.start && t < b6.start) {
      chapterIdx = 2;
      chapterTitle = "INSTITUTIONAL SPLIT";
    } else if (t >= b6.start && t < b10.start) {
      chapterIdx = 3;
      chapterTitle = "DISPOSITION TRAP";
    } else if (t >= b10.start) {
      chapterIdx = 4;
      chapterTitle = "YOUR MOVE";
    }
    HUD.drawChapterPill(ctx, chapterTitle, chapterIdx, 4);

    // ---- ACT 1 (0 -> b4.start): Hook + Gauge + SEBI Cards + Interactive Question ----
    if (t < b4.start) {
      const exitFade = t > b4.start - 0.32 ? 1 - smoothstep(b4.start - 0.32, b4.start, t) : 1;
      ctx.save();
      ctx.globalAlpha *= exitFade;

      const hookRev = t < 0.05 ? 1 : smoothstep(0, 0.35, t);
      HUD.drawPlateHeadline(
        ctx,
        [
          { text: "54% OF IPO SHARES", color: PALETTE.text, size: 74 },
          { text: "VANISH IN 7 DAYS!", color: PALETTE.bg, highlightColor: PALETTE.gold, size: 70 },
        ],
        stageCenterX,
        355,
        { lineGap: 92, maxWidth: 800 },
        hookRev
      );

      if (t < b1.start + 0.35) {
        const ringAlpha = t < b1.start - 0.1 ? 1 : 1 - smoothstep(b1.start - 0.1, b1.start + 0.35, t);
        const ringRev = t < 0.05 ? 1 : smoothstep(0, 0.75, t);
        ctx.save();
        ctx.globalAlpha *= ringAlpha;
        HUD.drawCircularGauge(ctx, stageCenterX, 820, 148, 54, "SOLD IN WEEK ONE", PALETTE.crimson, ringRev);
        ctx.restore();
      }

      if (t >= b1.start - 0.05) {
        HUD.drawStatCard(
          ctx,
          {
            x: stageLeft,
            y: 550,
            w: cardWidth,
            h: 224,
            tag: "SEBI STUDY (APR 2021 - DEC 2023)",
            valueNum: 144,
            valueSuffix: " MAINBOARD IPOs",
            decimals: 0,
            headline: "SEBI Tracked Post-Listing Exits",
            subtext: "Excluding anchor lock-ins across India",
            accent: PALETTE.gold,
          },
          smoothstep(b1.start - 0.05, b1.start + 0.5, t)
        );
      }

      if (t >= b2.start - 0.05) {
        HUD.drawStatCard(
          ctx,
          {
            x: stageLeft,
            y: 804,
            w: cardWidth,
            h: 224,
            tag: "WITHIN 1 WEEK OF LISTING",
            valueNum: 54.0,
            valueSuffix: "% SOLD BY VALUE",
            decimals: 1,
            headline: "Over Half The Float Changed Hands",
            subtext: "Individuals exited 50.2% in Week 1 (70% in Year 1)",
            accent: PALETTE.crimson,
          },
          smoothstep(b2.start, b2.start + 0.6, t)
        );
        HUD.drawClassificationStamp(
          ctx,
          "OFFICIAL SEBI DATA",
          stageLeft + 615,
          810,
          -3,
          PALETTE.crimson,
          smoothstep(b2.start + 0.2, b2.start + 0.55, t)
        );
      }

      // Interactive Viewer Question Cue (b3)
      if (t >= b3.start - 0.05) {
        HUD.drawPlateHeadline(
          ctx,
          [{ text: "THINK: WHO WAS DUMPING?", color: PALETTE.goldBright, size: 42, underlineColor: PALETTE.crimson }],
          stageCenterX,
          1118,
          { maxWidth: 780 },
          smoothstep(b3.start, b3.start + 0.35, t)
        );
      }
      ctx.restore();
    }

    // ---- ACT 2 (b4.start -> b6.start): Institutional Split ----
    if (t >= b4.start - 0.15 && t < b6.start) {
      const enter = smoothstep(b4.start - 0.15, b4.start + 0.25, t);
      const exit = t > b6.start - 0.28 ? 1 - smoothstep(b6.start - 0.28, b6.start, t) : 1;
      ctx.save();
      ctx.globalAlpha *= enter * exit;

      HUD.drawPlateHeadline(
        ctx,
        [
          { text: "WHO DUMPS IN WEEK ONE?", color: PALETTE.text, size: 68 },
          { text: "BANKS vs MUTUAL FUNDS", color: PALETTE.goldBright, size: 48, underlineColor: PALETTE.crimson },
        ],
        stageCenterX,
        350,
        { lineGap: 78, maxWidth: 800 },
        enter
      );

      ctx.fillStyle = PALETTE.card;
      ctx.strokeStyle = PALETTE.cardBorder;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(stageLeft, 535, cardWidth, 556, 20);
      ctx.fill();
      ctx.stroke();

      const barsRev = smoothstep(b4.start + 0.15, b5.start + 1.1, t);
      HUD.drawForensicBars(
        ctx,
        [
          { label: "BANKS (WEEK 1 EXIT)", pct: 79.8, decimals: 1, color: PALETTE.crimson },
          { label: "NII / HNI INVESTORS", pct: 63.3, decimals: 1, color: PALETTE.gold },
          { label: "RETAIL ALLOTTEES", pct: 42.7, decimals: 1, color: PALETTE.blue },
          { label: "MUTUAL FUNDS (WEEK 1)", pct: 3.3, decimals: 1, color: PALETTE.emerald },
        ],
        { x: stageLeft + 36, y: 648, w: cardWidth - 72, rowGap: 102, title: "% OF ALLOTTED VALUE SOLD IN 7 DAYS" },
        barsRev
      );

      if (t >= b5.start) {
        HUD.drawClassificationStamp(
          ctx,
          "ONLY 3.3% MF EXIT!",
          stageLeft + 555,
          1028,
          -3,
          PALETTE.emerald,
          smoothstep(b5.start, b5.start + 0.45, t)
        );
      }
      ctx.restore();
    }

    // ---- ACT 3 (b6.start -> b10.start): Interactive Trap Reflection + Curve ----
    if (t >= b6.start - 0.15 && t < b10.start) {
      const enter = smoothstep(b6.start - 0.15, b6.start + 0.25, t);
      const exit = t > b10.start - 0.28 ? 1 - smoothstep(b10.start - 0.28, b10.start, t) : 1;
      ctx.save();
      ctx.globalAlpha *= enter * exit;

      HUD.drawPlateHeadline(
        ctx,
        [
          { text: "THE DISPOSITION TRAP", color: PALETTE.text, size: 70 },
          { text: "DO YOU SELL WINNERS & HOLD LOSERS?", color: PALETTE.crimson, size: 40 },
        ],
        stageCenterX,
        348,
        { lineGap: 72, maxWidth: 800 },
        enter
      );

      if (t >= b7.start - 0.1) {
        HUD.drawStatCard(
          ctx,
          {
            x: stageLeft,
            y: 495,
            w: 374,
            h: 255,
            tag: "WHEN GAIN > 20%",
            valueNum: 67.6,
            valueSuffix: "%",
            decimals: 1,
            headline: "SOLD IN 7 DAYS",
            subtext: "Quick profits booked fast",
            accent: PALETTE.gold,
          },
          smoothstep(b7.start - 0.05, b7.start + 0.65, t)
        );
      }

      if (t >= b8.start - 0.1) {
        HUD.drawStatCard(
          ctx,
          {
            x: stageLeft + 402,
            y: 495,
            w: 374,
            h: 255,
            tag: "WHEN RETURN < 0%",
            valueNum: 23.3,
            valueSuffix: "%",
            decimals: 1,
            headline: "EXITED ONLY",
            subtext: "76.7% stayed stuck in red",
            accent: PALETTE.crimson,
          },
          smoothstep(b8.start - 0.05, b8.start + 0.65, t)
        );
      }

      if (t >= b9.start - 0.15) {
        HUD.drawDarkTrajectory(
          ctx,
          {
            x: stageLeft,
            y: 788,
            w: cardWidth,
            h: 355,
            points: [
              [0.02, 0.72],
              [0.16, 0.28],
              [0.26, 0.14],
              [0.42, 0.36],
              [0.58, 0.56],
              [0.78, 0.78],
              [0.96, 0.88],
            ],
            thresholdY: 0.45,
            thresholdLabel: "ISSUE PRICE / HYPE LINE",
            endLabel: "RETAIL HELD LOSSES",
          },
          smoothstep(b9.start, b9.end - 0.2, t),
          t
        );
      }
      ctx.restore();
    }

    // ---- ACT 4 (b10.start -> end): Interactive Audience Poll + TradeOBz Proper Closer ----
    if (t >= b10.start - 0.15) {
      const enter = smoothstep(b10.start - 0.15, b10.start + 0.3, t);
      ctx.save();
      ctx.globalAlpha *= enter;

      HUD.drawPlateHeadline(
        ctx,
        [
          { text: "YOUR NEXT IPO PLAN?", color: PALETTE.text, size: 70 },
          { text: "WHICH SIDE ARE YOU ON?", color: PALETTE.bg, highlightColor: PALETTE.gold, size: 46 },
        ],
        stageCenterX,
        352,
        { lineGap: 82, maxWidth: 800 },
        enter
      );

      // Binary Interactive Poll Cards (Option A vs Option B)
      const optRev = smoothstep(b10.start + 0.05, b10.start + 0.55, t);
      const drawPollCard = (cx, y, tag, headline, sub, color) => {
        ctx.save();
        ctx.globalAlpha *= optRev;
        ctx.fillStyle = PALETTE.card;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(cx, y, 374, 240, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(cx + 22, y + 22, 110, 34, 17);
        ctx.fill();

        ctx.font = `700 20px "Oswald", sans-serif`;
        ctx.fillStyle = PALETTE.bg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tag, cx + 77, y + 39);

        ctx.font = `700 40px "Oswald", sans-serif`;
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = "left";
        ctx.fillText(headline, cx + 22, y + 106);

        ctx.font = `400 25px "Kalam", sans-serif`;
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText(sub, cx + 22, y + 168);
        ctx.restore();
      };

      drawPollCard(stageLeft, 515, "OPTION A", "7-DAY FLIP", "Book fast listing gains", PALETTE.crimson);
      drawPollCard(stageLeft + 402, 515, "OPTION B", "QIB HOLD", "Track Mutual Fund exits", PALETTE.emerald);

      // Closing TradeOBz Stacked Logo + Interactive Comment Callout
      const closerRev = smoothstep(b11.start - 0.1, b11.start + 0.55, t);
      if (t >= b11.start - 0.15) {
        ctx.save();
        ctx.fillStyle = PALETTE.card;
        ctx.strokeStyle = "rgba(245, 158, 11, 0.48)";
        ctx.lineWidth = 2.5;
        ctx.globalAlpha *= closerRev;
        ctx.beginPath();
        ctx.roundRect(stageLeft, 792, cardWidth, 368, 22);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        brand.drawClosingStamp(ctx, stageCenterX, 952, closerRev);

        ctx.save();
        ctx.globalAlpha *= closerRev;
        ctx.font = `400 23px "Kalam", sans-serif`;
        ctx.fillStyle = PALETTE.muted;
        ctx.textAlign = "center";
        ctx.fillText(
          "Source: SEBI IPO Study (Sep 2024) • Educational only",
          stageCenterX,
          1126
        );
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
