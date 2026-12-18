import { spawnSync } from "node:child_process";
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
const slug = args.project;
if (!slug) {
  console.error("Usage: node whiteboard/scripts/build_all.mjs --project <slug>");
  process.exit(1);
}

const root = path.resolve(process.cwd());
const pyExe = path.join(root, ".venv", "Scripts", "python.exe");
const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
const skipVoice = Boolean(args["skip-voice"]);

const steps = [
  ...(skipVoice
    ? []
    : [
        {
          name: "Generate narration + timings",
          cmd: pyExe,
          args: [
            path.join(root, ".agents", "skills", "hand-drawn-whiteboard-doodles", "scripts", "generate_voice.py"),
            "--project",
            slug,
          ],
        },
      ]),
  {
    name: "Build Vite bundle",
    cmd: npxBin,
    args: ["vite", "build", "--config", path.join(root, "whiteboard", "vite.config.js")],
    shell: process.platform === "win32",
  },
  {
    name: "Run Playwright beat QA & extract pen-contact intervals",
    cmd: "node",
    args: [path.join(root, "whiteboard", "scripts", "qa_video.mjs"), "--project", slug],
  },
  {
    name: "Mix contact-synced SFX (-14 LUFS)",
    cmd: pyExe,
    args: [
      path.join(root, ".agents", "skills", "hand-drawn-whiteboard-doodles", "scripts", "mix_sketchnote_audio.py"),
      "--project",
      slug,
    ],
  },
  {
    name: "Render final MP4 & cover PNG",
    cmd: "node",
    args: [path.join(root, "whiteboard", "scripts", "render_video.mjs"), "--project", slug],
  },
];

for (const step of steps) {
  console.log(`\n=== ${step.name} ===`);
  const res = spawnSync(step.cmd, step.args, {
    stdio: "inherit",
    shell: Boolean(step.shell),
  });
  if (res.status !== 0) {
    console.error(`Failed during: ${step.name}`);
    process.exit(res.status || 1);
  }
}
