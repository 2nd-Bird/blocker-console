// Render scanned projects into one self-contained, dependency-free HTML console.
// Deterministic string templating — no LLM tokens, no npm packages.

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Linkify bare URLs inside already-escaped text.
const linkify = (s) =>
  esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');

function fmtEstimate(min) {
  if (min == null) return "";
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${m}m` : `${h}h`;
}

// Flatten every open blocker across projects, preserving document order.
// Order: open tasks (in scan order) first; this IS the GTD priority list,
// so authors control priority by ordering checkboxes top-to-bottom.
function collectBatch(projects) {
  const batch = [];
  for (const p of projects) {
    for (const t of p.tasks) {
      if (!t.done) batch.push({ ...t, project: p.name });
    }
  }
  return batch;
}

export function renderConsole(scan, config = {}) {
  const projects = scan.projects;
  const batch = collectBatch(projects);
  const totalMin = batch.reduce((a, t) => a + (t.estimateMin || 0), 0);
  const title = config.title || "Blocker Console";
  const favicon = config.favicon || "🧑‍💻";

  const batchRows = batch
    .map((t, i) => {
      const est = fmtEstimate(t.estimateMin);
      return `<tr>
        <td class="num">${i + 1}</td>
        <td class="proj"><span class="dot"></span>${esc(t.project)}</td>
        <td class="task">${linkify(t.title)}${t.why ? `<div class="sub">${linkify(t.why)}</div>` : ""}</td>
        <td class="est">${est ? `<span class="pill">${esc(est)}</span>` : "—"}</td>
        <td class="unblocks">${t.unblocks ? linkify(t.unblocks) : "—"}</td>
      </tr>`;
    })
    .join("\n");

  const batchTable = batch.length
    ? `<div class="tbl"><table>
        <thead><tr><th>#</th><th>Project</th><th>What a human must do</th><th>Est.</th><th>Unblocks</th></tr></thead>
        <tbody>${batchRows}</tbody>
      </table></div>`
    : `<p class="empty">No open human blockers. Everything is unblocked — the agents can run.</p>`;

  const cards = projects
    .map((p) => {
      const open = p.tasks.filter((t) => !t.done);
      const done = p.tasks.filter((t) => t.done);
      if (p.missing) {
        return `<article class="card missing">
          <header><h3>${esc(p.name)}</h3><span class="badge warn">no blocker file</span></header>
          <p class="path">${esc(p.path)}</p>
        </article>`;
      }
      const openMin = open.reduce((a, t) => a + (t.estimateMin || 0), 0);
      const items = open
        .map((t) => {
          const est = fmtEstimate(t.estimateMin);
          const detail = t.detail.length
            ? `<div class="detail">${t.detail.map((d) => `<div>${linkify(d)}</div>`).join("")}</div>`
            : "";
          return `<li>
            <div class="row"><span class="chk">☐</span><span class="t">${linkify(t.title)}</span>${est ? `<span class="pill">${esc(est)}</span>` : ""}</div>
            ${t.unblocks ? `<div class="ub">→ ${linkify(t.unblocks)}</div>` : ""}
            ${detail}
          </li>`;
        })
        .join("");
      return `<article class="card">
        <header>
          <h3>${esc(p.name)}</h3>
          <span class="badge ${open.length ? "open" : "clear"}">${open.length ? `${open.length} open` : "clear"}</span>
        </header>
        <div class="meta">${done.length} done${openMin ? ` · ~${fmtEstimate(openMin)} to unblock` : ""}</div>
        ${open.length ? `<ul class="tasks">${items}</ul>` : `<p class="allclear">All human tasks cleared ✓</p>`}
      </article>`;
    })
    .join("\n");

  const term = config.terminal && config.terminal.enabled;
  const termSection = term
    ? `<section class="term-wrap">
        <h2>Terminal</h2>
        <p class="hint">Drive the agent in the blocked project without leaving this tab.</p>
        <iframe class="term" src="${esc(config.terminal.url || "http://127.0.0.1:7681")}" title="embedded terminal"></iframe>
      </section>`
    : "";

  const genAt = new Date(scan.generatedAt).toLocaleString();

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  :root {
    --bg:#f7f7f5; --surface:#fff; --ink:#14140f; --ink2:#55534b; --muted:#8b8878;
    --accent:#2a66d6; --warn:#c26a1b; --ok:#2e7d46; --ring:rgba(20,20,15,.10); --grid:#e6e4dc;
  }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#121210; --surface:#1b1b18; --ink:#f3f2ec; --ink2:#c7c4b7; --muted:#8b8878;
      --accent:#6fa2f2; --warn:#e0973f; --ok:#5fbf7e; --ring:rgba(255,255,255,.10); --grid:#2c2b26; }
  }
  :root[data-theme="dark"] { --bg:#121210; --surface:#1b1b18; --ink:#f3f2ec; --ink2:#c7c4b7; --muted:#8b8878; --accent:#6fa2f2; --warn:#e0973f; --ok:#5fbf7e; --ring:rgba(255,255,255,.10); --grid:#2c2b26; }
  :root[data-theme="light"] { --bg:#f7f7f5; --surface:#fff; --ink:#14140f; --ink2:#55534b; --muted:#8b8878; --accent:#2a66d6; --warn:#c26a1b; --ok:#2e7d46; --ring:rgba(20,20,15,.10); --grid:#e6e4dc; }
  * { box-sizing:border-box; }
  html,body { margin:0; background:var(--bg); color:var(--ink);
    font-family:system-ui,-apple-system,"Segoe UI","Hiragino Sans",sans-serif; }
  .wrap { max-width:1040px; margin:0 auto; padding:40px 24px 80px; }
  header.top { display:flex; align-items:baseline; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:6px; }
  h1 { font-size:clamp(24px,4vw,34px); margin:0; }
  .stamp { color:var(--muted); font-size:12px; }
  .lead { color:var(--ink2); font-size:15px; margin:8px 0 28px; line-height:1.6; }
  .lead b { color:var(--ink); }
  h2 { font-size:16px; letter-spacing:.02em; margin:34px 0 12px; }
  .tbl { overflow-x:auto; border:1px solid var(--ring); border-radius:12px; }
  table { border-collapse:collapse; width:100%; font-size:14px; background:var(--surface); min-width:640px; }
  th,td { text-align:left; padding:11px 14px; border-top:1px solid var(--grid); vertical-align:top; }
  thead th { border-top:none; color:var(--muted); font-weight:700; font-size:12px; text-transform:uppercase; letter-spacing:.05em; }
  td.num { color:var(--muted); font-variant-numeric:tabular-nums; width:28px; }
  td.proj { white-space:nowrap; font-weight:600; }
  td.proj .dot { display:inline-block; width:7px; height:7px; border-radius:50%; background:var(--accent); margin-right:7px; vertical-align:middle; }
  td.task { color:var(--ink); }
  td.task .sub { color:var(--muted); font-size:12px; margin-top:3px; }
  td.unblocks { color:var(--ink2); font-size:13px; }
  .pill { display:inline-block; background:var(--bg); border:1px solid var(--ring); border-radius:999px; padding:1px 9px; font-size:12px; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .empty,.allclear { color:var(--ok); font-weight:600; }
  .cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:14px; }
  .card { background:var(--surface); border:1px solid var(--ring); border-radius:14px; padding:16px 18px; }
  .card header { display:flex; align-items:center; justify-content:space-between; gap:8px; }
  .card h3 { margin:0; font-size:16px; }
  .badge { font-size:11px; font-weight:700; padding:2px 9px; border-radius:999px; letter-spacing:.03em; }
  .badge.open { background:color-mix(in srgb, var(--accent) 15%, transparent); color:var(--accent); }
  .badge.clear { background:color-mix(in srgb, var(--ok) 16%, transparent); color:var(--ok); }
  .badge.warn { background:color-mix(in srgb, var(--warn) 18%, transparent); color:var(--warn); }
  .meta { color:var(--muted); font-size:12px; margin:6px 0 10px; }
  ul.tasks { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:12px; }
  ul.tasks .row { display:flex; align-items:flex-start; gap:8px; }
  ul.tasks .chk { color:var(--muted); }
  ul.tasks .t { flex:1; font-size:14px; line-height:1.45; }
  ul.tasks .ub { color:var(--ink2); font-size:12px; margin:3px 0 0 20px; }
  ul.tasks .detail { color:var(--muted); font-size:12px; margin:4px 0 0 20px; line-height:1.5; }
  .allclear { font-size:13px; }
  .card.missing .path { color:var(--muted); font-size:12px; word-break:break-all; }
  a { color:var(--accent); }
  .term-wrap { margin-top:40px; }
  .term-wrap .hint { color:var(--muted); font-size:13px; margin:0 0 10px; }
  iframe.term { width:100%; height:520px; border:1px solid var(--ring); border-radius:12px; background:#000; }
  @media (max-width:560px){ .wrap{ padding:28px 16px 60px; } }
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <h1>${esc(title)}</h1>
    <span class="stamp">${esc(genAt)} · ${batch.length} open · ~${fmtEstimate(totalMin) || "0m"} of human time</span>
  </header>
  <p class="lead">Your agents can code. The bottleneck is <b>you</b> — the payments, device checks, legal calls and password prompts scattered across every project. This is the one place they collect, ranked, so you can clear them in a single pass.</p>

  <h2>Human batch — in priority order</h2>
  ${batchTable}

  <h2>Projects</h2>
  <div class="cards">${cards}</div>

  ${termSection}
</div>
</body>
</html>
`;
}
