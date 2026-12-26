import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const k = argv[i].slice(2);
      args[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const slug = args.slug || args.project;
if (!slug) {
  console.error("Usage: node darkdoc/scripts/create_episode.mjs --slug <slug> [--title \"...\"]");
  process.exit(1);
}

const root = path.resolve(process.cwd());
const projDir = path.join(root, "darkdoc", "projects", slug);
if (fs.existsSync(projDir)) {
  console.error(`Episode already exists: ${projDir}`);
  process.exit(1);
}

fs.mkdirSync(path.join(projDir, "audio"), { recursive: true });
fs.mkdirSync(path.join(projDir, "assets"), { recursive: true });

const title = args.title || slug.replace(/-/g, " ").toUpperCase();

fs.writeFileSync(
  path.join(projDir, "config.json"),
  JSON.stringify(
    {
      slug,
      title,
      brandName: "BLACKLEDGER",
      brandHandle: "@blackledger.in",
      aspect: "9:16",
      width: 1080,
      height: 1920,
      fps: 30,
      captions: true,
      brandLogo: true,
      tickClock: true,
      cover: {
        plateKey: "trap",
        tag: "VERIFIED CASE",
        headlineLines: [
          { text: title.slice(0, 18), color: "#F8FAFC", size: 84 },
          { text: "THE HIDDEN TRAP", color: "#060911", highlightColor: "#F59E0B", size: 80 },
        ],
        stats: [
          { label: "RETAIL SHARE", val: "54%", color: "#EF4444" },
          { label: "INSTITUTIONS", val: "3.3%", color: "#10B981" },
        ],
        footerCta: "SAVE BEFORE NEXT MOVE",
      },
    },
    null,
    2
  ),
  "utf-8"
);

fs.writeFileSync(
  path.join(projDir, "script.json"),
  JSON.stringify(
    {
      voice: "hi-IN-MadhurNeural",
      rate: "+4%",
      beats: [
        {
          id: "b01_hook",
          pauseAfter: 0.28,
          tts: "Replace with scored <3s hook line.",
          caption: "Replace with <3s hook",
          cue: { sfx: "impact" },
        },
      ],
    },
    null,
    2
  ),
  "utf-8"
);

fs.writeFileSync(
  path.join(projDir, "bundle.json"),
  JSON.stringify(
    {
      hookFormula: "#3 Nobody Tells You",
      hookScore: 0,
      keywords: "",
      sources: [],
      captionText: "Replace with Job A caption (run caption.py + detect.py).\n\n#indianfinance #darkmoney",
      youtubeTitle: `${title.slice(0, 68)} | TradeOBz`,
      youtubeDescription: "Replace with crisp Shorts SEO description, verified facts, educational disclaimer, and 3-5 hashtags.\n\n#shorts #indianstockmarket #tradeobz",
      pinnedComment: "",
      stories: [],
      dmReply: "",
    },
    null,
    2
  ),
  "utf-8"
);

console.log(`Created episode scaffold -> ${projDir}`);
