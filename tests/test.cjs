"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { QUOTA_LANGS, QUOTA_DICT, normalizeQuotaLang } = require("../plugin/i18n.cjs");
const { aionQuotaMain } = require("../plugin/main.cjs");
const { selectSummaryWindows } = require("../plugin/preload.cjs");

async function main() {
  // 1. Validate manifest.json
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "plugin", "manifest.json"), "utf8"));
  assert.strictEqual(manifest.id, "aionui-quota-sidebar");
  assert.strictEqual(manifest.version, "1.1.1");
  assert(Array.isArray(manifest.settings) && manifest.settings.length >= 2);
  console.log("[1] Manifest schema check: PASS");

  // 2. All 13 languages key parity
  const baseKeys = Object.keys(QUOTA_DICT["en-US"]).sort();
  assert.strictEqual(QUOTA_LANGS.length, 13);
  for (const l of QUOTA_LANGS) {
    const d = QUOTA_DICT[l];
    assert(d, "Missing locale: " + l);
    const missing = baseKeys.filter((k) => !d[k]);
    assert.strictEqual(missing.length, 0, `Missing keys in ${l}: ${missing.join(",")}`);
  }
  assert.strictEqual(normalizeQuotaLang("zh_Hant"), "zh-TW");
  assert.strictEqual(normalizeQuotaLang("ja"), "ja-JP");
  console.log(`[2] Quota 13-language i18n check: PASS (${baseKeys.length} keys x 13 locales)`);

  // 3. Verify NO News/Messages tab & NO ugly warning badge box in preload
  const preSrc = fs.readFileSync(path.join(__dirname, "..", "plugin", "preload.cjs"), "utf8");
  assert(!/refreshNews|fetchResetNews|訊息/.test(preSrc), "Open-source quota sidebar must not include News tab");
  assert(preSrc.includes("aqo-dot"), "Must use clean 6px status dot instead of clumsy pill box");
  assert(preSrc.includes("tabular-nums"), "Must use tabular-nums alignment");
  assert(preSrc.includes("aqo-compact") && preSrc.includes("updateCompactState"), "Must support collapsed sidebar mode");
  console.log("[3] No-News-Tab & UI polish assertions: PASS");

  // 4. Sandbox provider selection, exponential backoff, conversation auto-follow & config persistence
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "aionui-quota-oss-"));
  try {
    const { DatabaseSync } = require("node:sqlite");
    fs.mkdirSync(path.join(tmp, "aionui"), { recursive: true });
    const db = new DatabaseSync(path.join(tmp, "aionui", "aionui-backend.db"));
    db.exec("CREATE TABLE conversations (id TEXT PRIMARY KEY, type TEXT, model TEXT, extra TEXT, modifyTime INTEGER)");
    db.prepare("INSERT INTO conversations VALUES (?,?,?,?,?)").run("c-codex", "acp", "", '{"backend":"codex"}', Date.now());
    db.prepare("INSERT INTO conversations VALUES (?,?,?,?,?)").run("c-agy", "acp", "", '{"backend":"antigravity"}', Date.now());
    db.close();

    const svc = aionQuotaMain({ userDataDir: tmp });
    assert(svc.ALL_PROVIDERS.length >= 7, "Expected >= 7 supported providers");
    assert.strictEqual(typeof svc.spawnSafe, "function");
    assert.strictEqual(svc.getBackoffMs("codex"), 0);
    assert.strictEqual(svc.detectConversationProvider("c-codex"), "codex");
    assert.strictEqual(svc.detectConversationProvider("c-agy"), "antigravity");

    svc.writeCfg({ enabledProviders: ["codex", "deepseek"], providerOrder: ["deepseek", "codex", "antigravity"] });
    const snap = svc.snapshot();
    assert.deepStrictEqual(snap.enabledOrder, ["deepseek", "codex"]);
    assert.strictEqual(snap.allOrder[0], "deepseek");
    assert.strictEqual(snap.allOrder[1], "codex");
    assert.strictEqual(snap.providers.codex.enabled, true);
    assert.strictEqual(snap.providers.deepseek.enabled, true);
    assert.strictEqual(snap.providers.antigravity.enabled, false);
    console.log("[4] Multi-provider selection, custom drag-order, auto-follow & snapshot check: PASS");

    if (process.platform === "win32") {
      const spacedDir = path.join(tmp, "Program Files Mock");
      fs.mkdirSync(spacedDir, { recursive: true });
      const spacedCmd = path.join(spacedDir, "mock cli.cmd");
      fs.writeFileSync(spacedCmd, "@echo off\r\necho QUOTA_OK=%~1\r\n", "utf8");
      const out = await new Promise((resolve, reject) => {
        const p = svc.spawnSafe(spacedCmd, ["status-ok"]);
        let buf = "";
        p.stdout.on("data", d => (buf += d.toString("utf8")));
        p.on("error", reject);
        p.on("close", code => (code === 0 ? resolve(buf.trim()) : reject(new Error("exit " + code))));
      });
      assert.strictEqual(out, "QUOTA_OK=status-ok", "spawnSafe must handle spaced .cmd paths");
      console.log("[5] Windows .cmd spaced-path quoting check: PASS");
    }

    // 6. selectSummaryWindows: Antigravity summary tracks primary Gemini Models pool while keeping all pools for tooltip
    const agyFull = {
      kind: "groups",
      groups: [
        { name: "Gemini Models", windows: [{ key: "weekly", remainingPct: 100 }, { key: "5h", remainingPct: 100 }] },
        { name: "Claude and GPT models", windows: [{ key: "weekly", remainingPct: 6.8 }, { key: "5h", remainingPct: 100 }] },
      ],
    };
    const r1 = selectSummaryWindows("antigravity", agyFull);
    assert.strictEqual(r1.allWins.length, 4);
    assert.strictEqual(r1.summaryWins.length, 2);
    assert(r1.summaryWins.every(w => /gemini/i.test(w.groupName)));
    assert.strictEqual(Math.min(...r1.summaryWins.map(w => w.remainingPct)), 100);

    const agyLow5h = {
      kind: "groups",
      groups: [
        { name: "Gemini Models", windows: [{ key: "weekly", remainingPct: 98.998 }, { key: "5h", remainingPct: 98.993 }] },
        { name: "Claude and GPT models", windows: [{ key: "weekly", remainingPct: 6.77 }, { key: "5h", remainingPct: 100 }] },
      ],
    };
    const r2 = selectSummaryWindows("antigravity", agyLow5h);
    const min2 = r2.summaryWins.reduce((b, w) => (w.remainingPct < b.remainingPct ? w : b), r2.summaryWins[0]);
    assert.strictEqual(min2.key, "5h");
    assert.strictEqual(min2.remainingPct, 98.993);

    const agyNoGemini = {
      kind: "groups",
      groups: [
        { name: "Claude and GPT models", windows: [{ key: "weekly", remainingPct: 6.8 }, { key: "5h", remainingPct: 100 }] },
      ],
    };
    const r3 = selectSummaryWindows("antigravity", agyNoGemini);
    assert.strictEqual(r3.summaryWins.length, 2);
    assert.strictEqual(Math.min(...r3.summaryWins.map(w => w.remainingPct)), 6.8);

    const codexData = { kind: "windows", windows: [{ key: "5h", remainingPct: 47 }, { key: "weekly", remainingPct: 47 }] };
    const r4 = selectSummaryWindows("codex", codexData);
    assert.strictEqual(r4.allWins.length, 2);
    assert.strictEqual(r4.summaryWins.length, 2);
    assert.deepStrictEqual(r4.summaryWins, r4.allWins);

    assert.deepStrictEqual(selectSummaryWindows("antigravity", null), { allWins: [], summaryWins: [] });
    assert.deepStrictEqual(selectSummaryWindows("codex", undefined), { allWins: [], summaryWins: [] });
    console.log("[6] Antigravity primary Gemini summary selection check: PASS");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log("QUOTA_SIDEBAR_TEST_PASSED");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
