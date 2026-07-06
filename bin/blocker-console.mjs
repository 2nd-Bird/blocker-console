#!/usr/bin/env node
// blocker-console — collect human blockers from many projects into one HTML page.
// Usage:
//   blocker-console [--config <path>] [--out <path>] [--open]
//   blocker-console --dir <projectDir> [--dir <projectDir> ...] [--out <path>]
//
// Zero runtime dependencies. Reads a JSON config or --dir flags, scans each
// project's HUMAN_TASK.md, and writes a self-contained dashboard HTML.

import fs from "node:fs";
import path from "node:path";
import { scanProjects } from "../src/scan.mjs";
import { renderConsole } from "../src/render.mjs";

function parseArgs(argv) {
  const args = { dirs: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--config" || a === "-c") args.config = argv[++i];
    else if (a === "--out" || a === "-o") args.out = argv[++i];
    else if (a === "--dir" || a === "-d") args.dirs.push(argv[++i]);
    else if (a === "--title") args.title = argv[++i];
    else if (a === "--open") args.open = true;
    else if (a === "--help" || a === "-h") args.help = true;
  }
  return args;
}

const HELP = `blocker-console — one dashboard for the human blockers across all your projects

Usage:
  blocker-console                         Use ./blocker-console.config.json
  blocker-console -c <config.json>        Use a specific config
  blocker-console -d ../app -d ../api     Ad-hoc: scan these dirs, no config
  blocker-console -o public/index.html    Choose output path

Config file (blocker-console.config.json):
  {
    "title": "My Blockers",
    "out": "blocker-console.html",
    "taskFile": "HUMAN_TASK.md",
    "projects": [
      "../checkout-flow",
      { "name": "Mobile App", "path": "../mobile", "taskFile": "BLOCKERS.md" }
    ],
    "terminal": { "enabled": false, "url": "http://127.0.0.1:7681" }
  }

Each project's HUMAN_TASK.md uses plain Markdown checkboxes:
  - [ ] Charge $47 to the shared API account
    - why: payment decision, no card on file for the agent
    - unblocks: Threads collection + image sourcing resume
    - est: 5 min
`;

function findDefaultConfig(cwd) {
  for (const n of ["blocker-console.config.json", ".blocker-console.json"]) {
    const p = path.join(cwd, n);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(HELP);
    return;
  }

  const cwd = process.cwd();
  let config;
  let baseDir = cwd;

  if (args.dirs.length) {
    config = { projects: args.dirs };
  } else {
    const configPath = args.config || findDefaultConfig(cwd);
    if (!configPath) {
      process.stderr.write(
        "No config found. Create blocker-console.config.json or pass --dir/--config. Run --help.\n"
      );
      process.exit(1);
    }
    config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    baseDir = path.dirname(path.resolve(configPath));
  }

  if (args.title) config.title = args.title;

  const scan = scanProjects(config, baseDir);
  const html = renderConsole(scan, config);

  const outPath = args.out
    ? path.resolve(cwd, args.out)
    : path.resolve(baseDir, config.out || "blocker-console.html");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, "utf8");

  const open = scan.projects.reduce((a, p) => a + p.tasks.filter((t) => !t.done).length, 0);
  const missing = scan.projects.filter((p) => p.missing).length;
  process.stdout.write(
    `OK: ${outPath}\n  ${scan.projects.length} projects, ${open} open blockers` +
      (missing ? `, ${missing} missing blocker file(s)` : "") +
      "\n"
  );

  if (args.open) {
    const opener =
      process.platform === "darwin" ? "open" : process.platform === "win32" ? "start" : "xdg-open";
    import("node:child_process").then(({ spawn }) =>
      spawn(opener, [outPath], { stdio: "ignore", detached: true }).unref()
    );
  }
}

main();
