/**
 * Builds stylized two-line marker headlines with smart inline emphasis tokens
 * (`yellow-brush`, `red-box`, `green-box`, `underline-red`, `underline-green`, scaled `vs`)
 * preserving all user-supplied wording and numbers cleanly on mobile thumbnails.
 */

const NEGATIVE_POWER_RE = /\b(TRAP|TRAPS|CRASH|SHOCK|LOSING|LOSE|FAIL|FAILED|FOMO|STOP|WAIT|DANGER|FAKEOUT|BLOWING|RISK|HUNT|HUNTED|MISTAKE|CANDLES)\b/i;
const POSITIVE_POWER_RE = /\b(BREAKOUTS?|PROFIT|RULES|EXPLODED|SURGE|2027|STRATEGY|WIN|TARGET)\b|\+\d+%/i;

function tokenizeInlineEmphasis(text, category, lineIndex) {
  const clean = String(text || "").trim().toUpperCase();
  if (!clean) return [];

  // Line 1: big golden yellow highlighter wash (`NIFTY 50`, `BSE +8%`, `BULLS VS`)
  if (lineIndex === 0) {
    return [{ text: clean, style: "yellow-brush" }];
  }

  // Split duel headlines like "CALL VS PUT!" or "BULL VS BEAR" with split emerald & crimson underlines!
  const vsMatch = clean.match(/^(.+?)\s+(VS\.?|OR)\s+(.+)$/i);
  if (vsMatch) {
    const leftTxt = vsMatch[1].trim();
    const midTxt = vsMatch[2].trim().toLowerCase() === "vs" ? "vs" : vsMatch[2].trim();
    const rightTxt = vsMatch[3].trim();
    return [
      { text: leftTxt, style: "underline-green" },
      { text: midTxt, style: "plain", scaleFactor: 0.76 },
      { text: rightTxt, style: "underline-red" },
    ];
  }

  const tokens = clean.split(/\s+/);
  if (tokens.length >= 2) {
    const lastTwo = tokens.slice(-2).join(" ");
    const lastOne = tokens[tokens.length - 1];
    const lastOneWord = lastOne.replace(/[^A-Z0-9+%]/g, "");
    const prevWord = tokens[tokens.length - 2].replace(/[^A-Z0-9]/g, "");

    if (
      tokens.length >= 3 &&
      /^(\d+|ONE|NO|REAL|PRO)$/.test(prevWord) &&
      (NEGATIVE_POWER_RE.test(lastOneWord) || POSITIVE_POWER_RE.test(lastOneWord))
    ) {
      const lead = tokens.slice(0, -2).join(" ");
      const boxStyle =
        POSITIVE_POWER_RE.test(lastOneWord) && !NEGATIVE_POWER_RE.test(lastOneWord)
          ? "green-box"
          : "red-box";
      return [
        { text: lead, style: "underline-red" },
        { text: lastTwo, style: boxStyle },
      ];
    }

    if (NEGATIVE_POWER_RE.test(lastOneWord)) {
      if (category === "news-impact") {
        return [{ text: clean, style: "underline-red" }];
      }
      const lead = tokens.slice(0, -1).join(" ");
      return [
        { text: lead, style: "plain" },
        { text: lastOne, style: "red-box" },
      ];
    }

    if (POSITIVE_POWER_RE.test(lastOneWord)) {
      const lead = tokens.slice(0, -1).join(" ");
      return [
        { text: lead, style: "plain" },
        { text: lastOne, style: "green-box" },
      ];
    }
  }

  return [{ text: clean, style: category === "educational" ? "underline-green" : "underline-red" }];
}

export class HeadlineGenerator {
  static generate(analysis) {
    const raw = String(analysis.headline || "").trim();
    let line1 = "";
    let line2 = "";

    if (analysis.headlineTop || analysis.headlineBottom) {
      line1 = (analysis.headlineTop || analysis.subject || "MARKET ALERT").trim();
      line2 = (analysis.headlineBottom || "").trim();
    } else if (raw.includes("\n")) {
      const parts = raw.split(/\n+/).map((s) => s.trim()).filter(Boolean);
      line1 = parts[0] || "";
      line2 = parts.slice(1).join(" ");
    } else if (raw.includes(":") && raw.indexOf(":") <= 20) {
      const idx = raw.indexOf(":");
      line1 = raw.slice(0, idx).trim();
      line2 = raw.slice(idx + 1).trim();
    } else {
      const subj = analysis.subject;
      if (subj && !raw.toUpperCase().includes(subj) && raw.split(/\s+/).length <= 5) {
        line1 = subj;
        line2 = raw;
      } else {
        const words = raw.split(/\s+/);
        if (words.length <= 2) {
          line1 = raw;
          line2 = analysis.marketContext ? analysis.marketContext.split(/\s+/).slice(0, 4).join(" ") : "";
        } else if (words.length === 3) {
          line1 = words.slice(0, 2).join(" ");
          line2 = words[2];
        } else {
          const commaIdx = raw.indexOf(",");
          if (commaIdx > 4 && commaIdx < raw.length - 4 && words.length >= 4 && !/3 PATHS, 1 TRAP/i.test(raw)) {
            line1 = raw.slice(0, commaIdx).trim();
            line2 = raw.slice(commaIdx + 1).trim();
          } else {
            const cut = Math.ceil(words.length * 0.45);
            line1 = words.slice(0, cut).join(" ");
            line2 = words.slice(cut).join(" ");
          }
        }
      }
    }

    const lines = [];
    if (line1) {
      lines.push({
        segments: tokenizeInlineEmphasis(line1, analysis.category, 0),
        fontSize: line1.length <= 10 ? 108 : line1.length <= 15 ? 96 : 82,
        flares: line1.length <= 14 && analysis.category === "market-scenarios",
      });
    }
    if (line2) {
      const segs = tokenizeInlineEmphasis(line2, analysis.category, 1);
      const hasBox = segs.some((s) => s.style.endsWith("-box"));
      lines.push({
        segments: segs,
        fontSize: line2.length <= 13 ? 96 : line2.length <= 18 ? 82 : 70,
        underline: hasBox ? "double" : "single",
      });
    }

    return {
      line1Text: line1.toUpperCase(),
      line2Text: line2.toUpperCase(),
      lines,
    };
  }
}
