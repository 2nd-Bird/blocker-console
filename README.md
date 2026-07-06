# blocker-console

**Your AI agents can code. The bottleneck is you.**

The better coding agents get, the more the real work that stalls a project is the
handful of things *only a human can do*: enter a payment, tap through a purchase on
a physical phone, type a 2FA code, make a legal or business call, paste a secret from
a vault. And these blockers don't sit in one place — they're scattered one-here,
two-there across every project running in parallel.

The old way of clearing them is death by window-switching: deal with project A's
blocker, open a different tool to check project B, switch to a terminal to nudge the
agent, report back, move on to the next project. The cost isn't the tasks — it's the
**cognitive tax of hopping between contexts**.

`blocker-console` collects every human blocker from every project into **one page**,
ranked in priority order, so you can sit down once and clear the whole batch in a
single pass — GTD-style. No SaaS, no database, no lock-in. Just Markdown checkboxes
your agents already know how to write, and one self-contained HTML file.

---

## How it works

1. Each project keeps a plain `HUMAN_TASK.md` with Markdown checkboxes. Your coding
   agent appends to it whenever it hits something only you can do (and then routes
   around the blocker instead of stopping).
2. `blocker-console` scans all the projects you list and renders **one self-contained
   HTML dashboard**: a top "human batch" table (every open blocker across all projects,
   in priority order, with estimate + what it unblocks) and a card per project below.
3. You open the HTML, work down the list, and flip `[ ]` → `[x]` as you go. Regenerate
   any time.

The generator is deterministic — plain Node string templating, **no LLM tokens, no npm
dependencies**. It just reads Markdown and writes HTML.

---

## Quick start

Requires Node.js ≥ 18. No install step needed.

```bash
# 1. In each project, create HUMAN_TASK.md (see format below).

# 2. Create blocker-console.config.json listing your projects:
cat > blocker-console.config.json <<'JSON'
{
  "title": "My Blockers",
  "out": "blocker-console.html",
  "projects": ["../checkout-flow", "../mobile-app", "../data-pipeline"]
}
JSON

# 3. Generate the dashboard:
npx blocker-console
# or, from a clone:  node bin/blocker-console.mjs

# Open blocker-console.html in your browser.
```

No config? Point it at directories directly:

```bash
node bin/blocker-console.mjs -d ../checkout-flow -d ../mobile-app -o blockers.html --open
```

Try the bundled example:

```bash
npm run example   # writes examples/output.html
```

---

## The `HUMAN_TASK.md` format

Just Markdown checkboxes. **You can maintain this entirely by hand** — check a box and
you're done. The sub-bullets are optional metadata; label them and they flow into the
dashboard's columns.

```markdown
# HUMAN_TASK.md — Checkout Flow

## Payments

- [ ] Charge $47 to the shared Stripe test account
  - why: payment decision, no card on file for the agent
  - unblocks: end-to-end purchase test on staging
  - est: 5 min

- [x] Sign the updated terms-of-service PDF
  - unblocks: legal review closed
```

- **Priority = order.** The topmost open checkbox is #1 in the batch. Reorder to reprioritize.
- **Recognized labels:** `why:`, `unblocks:`, `est:` (English) and `なぜ:`, `解放:`,
  `所要:` (Japanese), plus a few aliases. Unlabeled sub-bullets show as detail on the card.
- **Estimates** are parsed from `est:` or inferred from any `5 min` / `2h` / `15分` in the text.
- A checked box (`[x]`) counts as done and drops out of the batch.

## Config reference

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

| Field | Meaning |
|-------|---------|
| `title` | Heading shown on the dashboard. |
| `out` | Output HTML path (relative to the config file). |
| `taskFile` | Default blocker filename to look for in each project. Default `HUMAN_TASK.md`. Also checks `<dir>/docs/<taskFile>`. |
| `projects` | List of project dirs. A string is a path; an object can override `name` and `taskFile`. |
| `terminal` | Optional embedded terminal (see below). Off by default. |

---

## Optional: embedded terminal

The dashboard is fully usable on its own. If you want to *talk to the coding agent in a
blocked project without leaving the tab*, you can embed a terminal in the page.

This is **Linux/WSL, opt-in, and requires [`ttyd`](https://github.com/tsl0922/ttyd) +
`tmux`.** If `ttyd` isn't installed, just leave `terminal.enabled` at `false` and the
dashboard works exactly the same, minus the terminal panel.

```bash
sudo apt install ttyd tmux
cp optional/ttyd.service.example ~/.config/systemd/user/ttyd.service
systemctl --user daemon-reload && systemctl --user enable --now ttyd.service
```

Then set `"terminal": { "enabled": true, "url": "http://127.0.0.1:7681" }` and regenerate.
`optional/task-window.sh` opens one tmux window per project so you can switch agents
inside the embedded terminal. The port is bound to `127.0.0.1` — don't expose it.

## Optional: Claude Code / agent integration

`SKILL.md` ships a Claude Code skill: your agent records blockers into `HUMAN_TASK.md`
and regenerates the console on request ("log a blocker", "regenerate the dashboard").
Drop the repo into your skills directory (or copy `SKILL.md`) and it's available.

**If you use an automatic session-logging skill** (e.g. a `/session` command that
records what happened at the end of a work session), you can have it update
`HUMAN_TASK.md` and regenerate the console automatically on session end. This is a
convenience layer only — everything works without it, driven by hand-edited checkboxes.

## License

MIT © 2nd-Bird

---
---

# blocker-console（日本語）

**AI エージェントはコードを書ける。ボトルネックはあなた自身。**

コーディングエージェントが優秀になるほど、プロジェクトを止めるのは *人間にしかできない
数個の作業* になります。決済の入力、実機でのタップ購入確認、2FA コードの入力、法務・事業
判断、Vault からのシークレット貼り付け——こうした人間ブロッカーは 1 箇所にまとまらず、
並行して走る複数プロジェクトのあちこちに **1 個ここ、2 個あそこ** と散らばります。

従来のやり方はウィンドウ切替地獄でした。案件 A のブロッカーを片付け、別ツールで案件 B を
確認し、ターミナルに切り替えてエージェントを小突き、報告し、次の案件へ——。コストはタスク
そのものではなく、**コンテキストを跳び回る認知負荷** です。

`blocker-console` は、すべての案件のすべての人間ブロッカーを **1 枚のページ** に、優先順で
集約します。一度腰を据えれば、バッチ全体を 1 パスで（GTD 的に）片付けられます。SaaS も
データベースもロックインもなし。エージェントが既に書ける Markdown のチェックボックスと、
自己完結した HTML ファイル 1 枚だけです。

---

## 仕組み

1. 各プロジェクトはプレーンな `HUMAN_TASK.md` に Markdown チェックボックスを持ちます。
   コーディングエージェントは、人間にしかできない事に当たるたびにここへ追記し（そして停止
   せずブロッカーを迂回して別の作業を進めます）。
2. `blocker-console` は列挙したプロジェクトを横断スキャンし、**自己完結した HTML ダッシュ
   ボード 1 枚** を生成します。上段は「人間バッチ」表（全案件の未完ブロッカーを優先順に、
   所要時間＋解放されるものつきで）、下段は案件ごとのカードです。
3. その HTML を開き、上から片付け、済んだら `[ ]` → `[x]` に。いつでも再生成できます。

生成は決定的です——素の Node 文字列テンプレートで、**LLM トークン不使用・npm 依存ゼロ**。
Markdown を読んで HTML を書くだけです。

---

## クイックスタート

Node.js ≥ 18 が必要。インストール手順は不要です。

```bash
# 1. 各プロジェクトに HUMAN_TASK.md を作成（形式は下記）。

# 2. プロジェクトを列挙した blocker-console.config.json を作成:
cat > blocker-console.config.json <<'JSON'
{
  "title": "My Blockers",
  "out": "blocker-console.html",
  "projects": ["../checkout-flow", "../mobile-app", "../data-pipeline"]
}
JSON

# 3. ダッシュボードを生成:
npx blocker-console
# クローンからなら:  node bin/blocker-console.mjs

# blocker-console.html をブラウザで開く。
```

config なしで、ディレクトリを直接指定することもできます:

```bash
node bin/blocker-console.mjs -d ../checkout-flow -d ../mobile-app -o blockers.html --open
```

同梱のサンプルを試す:

```bash
npm run example   # examples/output.html を生成
```

---

## `HUMAN_TASK.md` の形式

ただの Markdown チェックボックスです。**完全に手動で運用できます**——ボックスにチェック
を入れれば完了。サブ箇条書きは任意のメタデータで、ラベルを付けるとダッシュボードの各列に
反映されます。

```markdown
# HUMAN_TASK.md — Checkout Flow

## Payments

- [ ] 共有 Stripe テストアカウントに $47 チャージ
  - なぜ: 決済判断。エージェント側にカード情報なし
  - 解放: ステージングでの購入 E2E テスト
  - 所要: 5 分

- [x] 更新後の利用規約 PDF に署名
  - 解放: 法務レビュー完了
```

- **優先順＝並び順。** 一番上の未完チェックボックスがバッチの #1。並べ替えれば優先度が変わります。
- **認識されるラベル:** `why:` / `unblocks:` / `est:`（英語）と `なぜ:` / `解放:` / `所要:`
  （日本語）ほか少数のエイリアス。ラベルなしのサブ箇条書きはカード上に詳細として表示されます。
- **所要時間** は `est:` から、または本文中の `5 min` / `2h` / `15分` から推定されます。
- チェック済み（`[x]`）は完了扱いとなり、バッチから外れます。

## 設定リファレンス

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

| フィールド | 意味 |
|-----------|------|
| `title` | ダッシュボードの見出し。 |
| `out` | 出力 HTML パス（config ファイルからの相対）。 |
| `taskFile` | 各プロジェクトで探すブロッカーファイル名の既定。既定 `HUMAN_TASK.md`。`<dir>/docs/<taskFile>` も探索。 |
| `projects` | プロジェクトディレクトリのリスト。文字列はパス、オブジェクトは `name` / `taskFile` を上書き可能。 |
| `terminal` | 任意の埋め込みターミナル（下記）。既定オフ。 |

---

## オプション: 埋め込みターミナル

ダッシュボードは単体で完結します。もし *ブロックされた案件のエージェントとタブを離れずに
やり取りしたい* なら、ページ内にターミナルを埋め込めます。

これは **Linux/WSL 向けのオプトインで、[`ttyd`](https://github.com/tsl0922/ttyd) と
`tmux` が必要** です。`ttyd` 未インストールなら `terminal.enabled` を `false` のままに
すれば、ターミナルパネルがないだけでダッシュボードは全く同じに動きます。

```bash
sudo apt install ttyd tmux
cp optional/ttyd.service.example ~/.config/systemd/user/ttyd.service
systemctl --user daemon-reload && systemctl --user enable --now ttyd.service
```

その後 `"terminal": { "enabled": true, "url": "http://127.0.0.1:7681" }` を設定して再生成。
`optional/task-window.sh` は案件ごとに tmux ウィンドウを開き、埋め込みターミナル内で
エージェントを切り替えられます。ポートは `127.0.0.1` バインド——外部公開しないこと。

## オプション: Claude Code / エージェント連携

`SKILL.md` に Claude Code スキルを同梱しています。エージェントがブロッカーを
`HUMAN_TASK.md` に記録し、依頼に応じてコンソールを再生成します（「ブロッカーを記録して」
「ダッシュボードを再生成して」）。リポジトリをスキルディレクトリに置く（または `SKILL.md`
をコピーする）だけで使えます。

**自動セッション記録スキル**（作業終了時に何が起きたかを記録する `/session` 的なコマンド
など）を使っているなら、セッション終了時に `HUMAN_TASK.md` を更新してコンソールを自動
再生成させることもできます。これはあくまで利便レイヤーで、手編集のチェックボックスだけで
すべて動きます。

## ライセンス

MIT © 2nd-Bird
