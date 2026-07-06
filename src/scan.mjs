// Scan project directories for a blocker file (default HUMAN_TASK.md) and parse
// its Markdown checkboxes into structured tasks. Deterministic, no dependencies.

import fs from "node:fs";
import path from "node:path";

// Labels recognized for structured metadata on a checkbox's sub-bullets.
// Write `unblocks: ...` (or a localized equivalent) and it lands in the table.
const LABELS = {
  unblocks: ["unblocks", "frees", "解放", "完了すると", "完了するとcc", "完了するとエージェント"],
  why: ["why", "why human", "reason", "なぜ人間", "なぜ", "理由"],
  estimate: ["estimate", "est", "time", "eta", "所要", "所要時間"],
};

// Duration patterns: "30 min", "~2h", "15分", "1.5 h", "(5m)". Returns minutes.
function parseDuration(text) {
  const m = text.match(/(\d+(?:\.\d+)?)\s*(時間|分|hours?|hrs?|minutes?|mins?|h|m)(?![a-z])/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  const unit = m[2].toLowerCase();
  if (/^(h|hours?|hrs?|時間)$/.test(unit)) return Math.round(n * 60);
  return Math.round(n);
}

function matchLabel(line) {
  const m = line.match(/^([^:：]{1,24})[:：]\s*(.+)$/);
  if (!m) return null;
  const key = m[1].trim().toLowerCase().replace(/[*_`]/g, "");
  for (const [field, aliases] of Object.entries(LABELS)) {
    if (aliases.includes(key)) return { field, value: m[2].trim() };
  }
  return null;
}

// Strip Markdown emphasis/backticks for the plain task title.
function cleanTitle(s) {
  return s
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

// Parse a single blocker Markdown file into tasks + a section for each task.
export function parseBlockerFile(content) {
  const lines = content.split(/\r?\n/);
  const tasks = [];
  let section = "";
  let cur = null;

  const indentOf = (l) => (l.match(/^(\s*)/)[1] || "").replace(/\t/g, "    ").length;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = line.match(/^#{1,6}\s+(.*)/);
    if (h) {
      section = cleanTitle(h[1]);
      cur = null;
      continue;
    }
    const cb = line.match(/^(\s*)[-*]\s+\[([ xX])\]\s+(.*)$/);
    if (cb) {
      const done = cb[2].toLowerCase() === "x";
      const title = cleanTitle(cb[3]);
      cur = {
        done,
        title,
        section,
        detail: [],
        indent: indentOf(line),
        unblocks: "",
        why: "",
        estimateMin: parseDuration(cb[3]),
      };
      tasks.push(cur);
      continue;
    }
    // Sub-bullet or continuation line belonging to the current task.
    if (cur && line.trim() && indentOf(line) > cur.indent) {
      const body = line.replace(/^\s*[-*]\s+/, "").trim();
      const lbl = matchLabel(body);
      if (lbl) {
        if (lbl.field === "estimate") {
          cur.estimateMin = parseDuration(lbl.value) ?? cur.estimateMin;
        } else if (!cur[lbl.field]) {
          cur[lbl.field] = lbl.value;
        }
      } else {
        cur.detail.push(body);
      }
      if (cur.estimateMin == null) cur.estimateMin = parseDuration(body);
      continue;
    }
    if (!line.trim()) continue; // blank line does not close a task
    cur = null; // any other non-indented content ends the current task
  }
  return tasks;
}

function resolveTaskFile(dir, taskFile) {
  const candidates = [path.join(dir, taskFile), path.join(dir, "docs", taskFile)];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

// Scan all configured projects. Returns { projects: [...], generatedAt }.
export function scanProjects(config, baseDir) {
  const taskFileDefault = config.taskFile || "HUMAN_TASK.md";
  const projects = [];

  for (const p of config.projects || []) {
    const rawPath = typeof p === "string" ? p : p.path;
    const dir = path.isAbsolute(rawPath) ? rawPath : path.resolve(baseDir, rawPath);
    const name = (typeof p === "object" && p.name) || path.basename(dir);
    const taskFile = (typeof p === "object" && p.taskFile) || taskFileDefault;

    const file = resolveTaskFile(dir, taskFile);
    if (!file) {
      projects.push({ name, path: dir, missing: true, tasks: [] });
      continue;
    }
    const tasks = parseBlockerFile(fs.readFileSync(file, "utf8"));
    projects.push({
      name,
      path: dir,
      file,
      terminalWindow: (typeof p === "object" && p.terminalWindow) || name,
      tasks,
    });
  }
  return { projects, generatedAt: new Date().toISOString() };
}
