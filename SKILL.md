---
name: blocker-console
description: Collect the human-only blockers (payments, device checks, 2FA, legal sign-off) scattered across every project into one ranked HTML dashboard. Use when the user says a task needs a human, asks to "log a blocker", "add a human task", "regenerate the blocker console/dashboard", or asks what humans still need to do across projects. Works by appending Markdown checkboxes to each project's HUMAN_TASK.md and running the generator.
---

# blocker-console

One dashboard for the human blockers across all of a user's AI-agent-driven projects.

## When to use

- You (an agent) hit something only a human can do — a payment, a physical-device
  check, a 2FA/password prompt, a legal or business judgment. **Do not stop.**
  Record it as a blocker, route around it, and keep making progress elsewhere.
- The user asks "what do I need to do?", "show my blockers", or "regenerate the console".

## Record a blocker

Append a checkbox to the blocked project's `HUMAN_TASK.md` (create the file if absent).
Always include **why a human is needed** and **what it unblocks** — that is the point.

```markdown
- [ ] <the concrete action a human must take>
  - why: <why an agent cannot do this>
  - unblocks: <what you will do automatically once it's done>
  - est: <rough time, e.g. 5 min>
```

Priority = order in the file. Put the most important/most-unblocking task at the top
of its section. When a blocker is resolved, flip `[ ]` to `[x]` (optionally note the date).

## Regenerate the dashboard

From the repo/workspace root that holds `blocker-console.config.json`:

```bash
node bin/blocker-console.mjs                    # or: npx blocker-console
```

Ad-hoc, without a config:

```bash
node bin/blocker-console.mjs -d ./app -d ./api -o blockers.html
```

The output is a single self-contained HTML file: a GTD-style priority batch table
across all projects, plus a card per project. Open it in a browser to work through
the batch in one pass.

## Config

`blocker-console.config.json`:

```json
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
```

## Notes for the agent

- Keep `HUMAN_TASK.md` the single source of truth. The HTML is derived; regenerate it,
  don't hand-edit it.
- After resolving a blocker on the user's behalf (or the user tells you they did it),
  mark it `[x]` and regenerate.
- If the user uses an auto-session-logging skill, you can wire "on session end →
  update HUMAN_TASK.md → regenerate" — but that is optional, not required.
