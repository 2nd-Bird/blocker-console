// Minimal dependency-free tests for the parser. Run: node test/scan.test.mjs
import assert from "node:assert";
import { parseBlockerFile } from "../src/scan.mjs";

let passed = 0;
const t = (name, fn) => {
  fn();
  passed++;
  process.stdout.write(`ok - ${name}\n`);
};

t("parses open and done checkboxes", () => {
  const tasks = parseBlockerFile("- [ ] do a thing\n- [x] did a thing\n");
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].done, false);
  assert.equal(tasks[1].done, true);
});

t("extracts labeled metadata (EN)", () => {
  const md = `- [ ] Charge the account
  - why: payment decision
  - unblocks: staging test
  - est: 5 min`;
  const [task] = parseBlockerFile(md);
  assert.equal(task.why, "payment decision");
  assert.equal(task.unblocks, "staging test");
  assert.equal(task.estimateMin, 5);
});

t("extracts localized labels and durations (JP)", () => {
  const md = `- [ ] 決済する
  - なぜ人間: 決済判断
  - 解放: ステージング検証
  - 所要: 2時間`;
  const [task] = parseBlockerFile(md);
  assert.equal(task.why, "決済判断");
  assert.equal(task.unblocks, "ステージング検証");
  assert.equal(task.estimateMin, 120);
});

t("infers duration from free-text detail", () => {
  const [task] = parseBlockerFile("- [ ] quick fix\n  - takes about 15m on the device");
  assert.equal(task.estimateMin, 15);
});

t("strips markdown emphasis from title", () => {
  const [task] = parseBlockerFile("- [ ] **Bold** and `code` title");
  assert.equal(task.title, "Bold and code title");
});

t("associates section heading with task", () => {
  const md = `## Payments\n- [ ] pay\n## Store\n- [ ] upload`;
  const tasks = parseBlockerFile(md);
  assert.equal(tasks[0].section, "Payments");
  assert.equal(tasks[1].section, "Store");
});

t("blank line does not close a task's detail block", () => {
  const md = `- [ ] task\n  - first detail\n\n  - second detail`;
  const [task] = parseBlockerFile(md);
  assert.deepEqual(task.detail, ["first detail", "second detail"]);
});

process.stdout.write(`\n${passed} passed\n`);
