/**
 * Extracts verified numbers, entities, category, emotional tone, and key points
 * strictly from supplied cover/script inputs (NEVER invents financial numbers or claims).
 */

const CATEGORY_ALIASES = {
  "news-impact": "news-impact",
  news: "news-impact",
  update: "news-impact",
  macro: "news-impact",
  "market-scenarios": "market-scenarios",
  "market-analysis": "market-scenarios",
  scenarios: "market-scenarios",
  analysis: "market-scenarios",
  "trading-concept": "trading-concept",
  concept: "trading-concept",
  smc: "trading-concept",
  liquidity: "trading-concept",
  psychology: "psychology",
  mindset: "psychology",
  fomo: "psychology",
  discipline: "psychology",
  "bull-vs-bear": "bull-vs-bear",
  "bull-bear": "bull-vs-bear",
  "call-vs-put": "bull-vs-bear",
  versus: "bull-vs-bear",
  educational: "educational",
  education: "educational",
  rules: "educational",
  tutorial: "educational",
  strategy: "educational",
};

const CATEGORY_RULES = [
  {
    id: "market-scenarios",
    patterns: [
      /\b(nifty\s*50?|banknifty|sensex|finnifty)\b/i,
      /\b(scenario|scenarios|3\s*paths?|paths?|tomorrow|monday|tuesday|wednesday|thursday|friday|gameplan|weekly|expiry)\b/i,
      /\b(weak\s*support|strong\s*support|key\s*level|sideways\s*range)\b/i,
    ],
  },
  {
    id: "news-impact",
    patterns: [
      /\b(bse|nse|sebi|rbi|fii|dii|repo|inflation|cpi|pce|crude|rupee|tax|stt|charges?|fee|fees|brokerage|target\s*₹|motilal|hdfc)\b/i,
      /\b(jumped|surge|exploded|hike|slashed|cut|announcement|news|update)\b/i,
    ],
  },
  {
    id: "trading-concept",
    patterns: [
      /\b(liquidity|sweep|stop\s*hunt|sl\s*hunt|order\s*block|ob\b|bos\b|choch\b|fvg|fair\s*value|smart\s*money|smc|fakeout|glass\s*floor|bedrock|inducement)\b/i,
    ],
  },
  {
    id: "psychology",
    patterns: [
      /\b(fomo|revenge|overtrading|greed|fear|emotion|emotional|chasing|panic|mistake|blown|blow\s*your|losing\s*streak|discipline|patience|psychology)\b/i,
      /(लॉस|इमोशनल|अकाउंट\s*ब्लो)/,
    ],
  },
  {
    id: "bull-vs-bear",
    patterns: [
      /\b(bull\s*vs\s*bear|bulls?\s*vs\s*bears?|buyers?\s*vs\s*sellers?|call\s*vs\s*put|call\s*or\s*put|trap\s*or\s*breakout|crash\s*or\s*rally)\b/i,
    ],
  },
  {
    id: "educational",
    patterns: [
      /\b(rule|rules|step|steps|how\s*to|guide|beginner|risk\s*management|position\s*sizing|strategy|checklist|setup\s*explained|backtest|1:2)\b/i,
      /(रूल\s*नंबर|रूल्स|बैकटेस्ट)/,
    ],
  },
];

/**
 * Extract only numbers/prices/percentages literally present in user text.
 */
export function extractVerifiedNumbers(text) {
  if (!text) return [];
  const matches =
    text.match(
      /(?:₹|\$)?(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?(?:\s*[-–→]+\s*(?:₹|\$)?(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?)?\+?|(?:\+|-|~)\s*\d+(?:\.\d+)?%/g
    ) || [];
  const seen = new Set();
  const out = [];
  for (const raw of matches) {
    const clean = raw.replace(/\s+/g, " ").trim();
    if (!clean || (clean.length < 2 && !/\d/.test(clean))) continue;
    // Ignore trivial single-digit step counts when multi-digit market levels/pct exist unless preceded by + / ₹ / %
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function classifyPointTone(text) {
  const s = String(text || "").toLowerCase();
  if (
    /\b(cash.*-|cut|slash|reduce|cheaper|bull|bullish|target|reclaim|upside|support|bedrock|demand|retest|wait|rule|follow|discipline|green|\+)\b/.test(
      s
    ) &&
    !/\b(weak|trap|loss|hike|f&o\s*\+|danger|fail|blown|sl|stop\s*loss|bear)\b/.test(s)
  ) {
    return "bullish";
  }
  if (/\b(sideways|range|chop|wait|neutral|pivot|zone|level)\b/.test(s) && !/\b(weak|trap|bear|loss)\b/.test(s)) {
    return "neutral";
  }
  if (/\b(bear|bearish|weak|trap|loss|crash|drop|downside|sl|stop|f&o\s*\+|hike|fear|fomo|mistake|blown|risk|sell)\b/.test(s)) {
    return "bearish";
  }
  return "info";
}

function normalizeInputKeyPoints(spec, scriptBeats = []) {
  const pts = [];
  const pushPoint = (raw) => {
    if (!raw) return;
    if (typeof raw === "string") {
      const txt = raw.trim();
      if (txt) pts.push({ text: txt, tone: classifyPointTone(txt) });
    } else if (typeof raw === "object") {
      const txt = String(raw.text || raw.label || "").trim();
      if (txt) {
        pts.push({
          text: txt,
          tone: raw.tone || classifyPointTone(txt),
          subtext: raw.subtext || "",
          angleDeg: raw.angleDeg,
        });
      }
    }
  };

  if (Array.isArray(spec.keyPoints)) spec.keyPoints.forEach(pushPoint);
  if (Array.isArray(spec.key_points)) spec.key_points.forEach(pushPoint);
  if (Array.isArray(spec.badges)) spec.badges.forEach(pushPoint);

  // Also synthesize short concise points from supplied script beats ONLY if no keyPoints/badges were given
  if (pts.length === 0 && Array.isArray(scriptBeats) && scriptBeats.length > 0) {
    for (const b of scriptBeats.slice(0, 4)) {
      const cap = String(b.caption || b.text || "").trim();
      if (cap && cap.length <= 48) pushPoint(cap);
    }
  }

  return pts.slice(0, 4);
}

function extractTickerOrSubject(topic, headline) {
  const combined = `${topic} ${headline}`;
  const indexMatch = combined.match(/\b(NIFTY\s*50|NIFTY|BANKNIFTY|SENSEX|FINNIFTY|GIFT\s*NIFTY|BSE|NSE|RBI|SEBI|FOMO)\b/i);
  if (indexMatch) return indexMatch[1].toUpperCase().replace(/\s+/g, " ");
  if (topic) {
    const clean = topic.replace(/\b(market\s*analysis|analysis|explained|update|guide|trading)\b/gi, "").trim();
    if (clean.length >= 3 && clean.length <= 24) return clean.toUpperCase();
  }
  return "";
}

export class ContentAnalyzer {
  static analyze(spec = {}, env = {}) {
    const isStandaloneSpec = Boolean(
      spec.topic || spec.headline || spec.headlineTop || spec.headlineBottom
    );
    const cfg = isStandaloneSpec ? {} : env.config || {};
    const beats = spec.beats || (isStandaloneSpec ? [] : env.timings?.beats || []);
    const topic = String(spec.topic || cfg.title || "").trim();
    const marketContext = String(spec.marketContext || spec.market_context || cfg.subtitle || "").trim();
    const date = String(spec.date || spec.tag || "").trim();

    let headline = String(spec.headline || "").trim();
    if (!headline && (spec.headlineTop || spec.headlineBottom)) {
      headline = [spec.headlineTop, spec.headlineBottom].filter(Boolean).join("\n").trim();
    }
    if (!headline) {
      headline = cfg.subtitle || topic || "MARKET SETUP";
    }

    const scriptText = Array.isArray(beats)
      ? beats.map((b) => `${b.caption || ""} ${b.tts || ""}`).join(" ")
      : typeof spec.script === "string"
      ? spec.script
      : "";

    const keyPoints = normalizeInputKeyPoints(spec, beats);

    // Build unified grounded corpus for keyword analysis & verified number checks
    const corpus = [
      topic,
      headline,
      date,
      marketContext,
      spec.crashLabel,
      spec.breakoutLabel,
      spec.pivotLabel,
      spec.ctaSticker,
      ...keyPoints.map((p) => `${p.text} ${p.subtext || ""}`),
      scriptText,
    ]
      .filter(Boolean)
      .join(" | ");

    // Determine category
    let category = null;
    if (spec.layout && spec.layout !== "auto" && CATEGORY_ALIASES[spec.layout.toLowerCase()]) {
      category = CATEGORY_ALIASES[spec.layout.toLowerCase()];
    } else if (spec.category && spec.category !== "auto" && CATEGORY_ALIASES[spec.category.toLowerCase()]) {
      category = CATEGORY_ALIASES[spec.category.toLowerCase()];
    } else if (spec.preset) {
      if (spec.preset === "rally-stat-cards") category = "news-impact";
      else if (spec.preset === "call-vs-put") {
        category = /\b(vs|versus|call|put)\b/i.test(corpus) ? "bull-vs-bear" : "market-scenarios";
      } else if (spec.preset === "trap-sweep-magnet") category = "trading-concept";
    }

    if (!category) {
      let bestScore = 0;
      let bestCat = "market-scenarios";
      for (const rule of CATEGORY_RULES) {
        let score = 0;
        for (const pat of rule.patterns) {
          if (pat.test(corpus)) score += 1;
        }
        // Slight priority tie-break from strong topic / structured keyPoints signal
        if (rule.id === "news-impact" && /\b(fee|charges|rbi|bse|fii|budget)\b/i.test(topic)) score += 1.5;
        if (rule.id === "psychology" && /\b(fomo|revenge|psychology|mindset|blowing)\b/i.test(`${topic} ${headline}`)) score += 1.5;
        if (rule.id === "trading-concept" && /\b(liquidity|sweep|order\s*block|bos|choch|smc)\b/i.test(topic)) score += 1.5;
        if (rule.id === "educational") {
          if (/\b(rule|rules|guide|how\s*to|breakout\s*setup|playbook)\b/i.test(corpus)) score += 1.6;
          if (keyPoints.filter((kp) => /^\s*\d+[.)]\s*/.test(kp.text)).length >= 2) score += 2.2;
        }
        if (rule.id === "bull-vs-bear" && /\b(vs|bull.*bear|call.*put)\b/i.test(`${topic} ${headline}`)) score += 2.0;

        if (score > bestScore) {
          bestScore = score;
          bestCat = rule.id;
        }
      }
      category = bestCat;
    }

    const subject = extractTickerOrSubject(topic, headline);
    const verifiedNumbers = extractVerifiedNumbers(
      [headline, ...keyPoints.map((p) => `${p.text} ${p.subtext || ""}`), spec.pivotLabel, spec.crashLabel, spec.breakoutLabel, marketContext]
        .filter(Boolean)
        .join(" ")
    );

    // Derive crisp bottom CTA / curiosity hook purely from input
    let curiosityHook = String(spec.curiosityHook || spec.ctaSticker || "").trim();
    if (!curiosityHook) {
      if (category === "market-scenarios") {
        curiosityHook = /\b(3|three)\s*paths?/i.test(corpus) ? "WHICH PATH?" : "WHICH SCENARIO?";
      } else if (category === "news-impact") {
        const tgtPt = keyPoints.find((p) => /target|₹\d/i.test(p.text));
        curiosityHook = tgtPt ? tgtPt.text.toUpperCase() : "BULLISH OR BEARISH?";
      } else if (category === "trading-concept") {
        curiosityHook = /sweep|trap/i.test(corpus) ? "REAL MOVE OR TRAP?" : "WAIT FOR RETEST!";
      } else if (category === "psychology") {
        curiosityHook = "AVOID THIS TRAP!";
      } else if (category === "bull-vs-bear") {
        curiosityHook = /call|put/i.test(corpus) ? "CALL OR PUT?" : "BULLS OR BEARS?";
      } else {
        curiosityHook = "SAVE THIS SETUP!";
      }
    }

    // Default contextual kicker badge if date wasn't explicitly passed
    const fallbackTagByCat = {
      "news-impact": "MARKET UPDATE",
      "market-scenarios": subject ? `${subject} PLAN` : "MARKET PLAN",
      "trading-concept": "SMART MONEY",
      psychology: "TRADER ALERT",
      "bull-vs-bear": "MARKET BATTLE",
      educational: "PRO PLAYBOOK",
    };

    return {
      topic,
      subject,
      headline,
      headlineTop: spec.headlineTop || null,
      headlineBottom: spec.headlineBottom || null,
      date,
      kickerTag: date || fallbackTagByCat[category] || "TRADEOBZ SETUP",
      category,
      marketContext,
      keyPoints,
      verifiedNumbers,
      curiosityHook,
      pivotLabel: spec.pivotLabel || "",
      crashLabel: spec.crashLabel || "",
      breakoutLabel: spec.breakoutLabel || "",
      ruleTag: spec.ruleTag || "",
      brand: spec.brand || "TRADEOBZ",
      presetHint: spec.preset || null,
      corpus,
    };
  }
}
