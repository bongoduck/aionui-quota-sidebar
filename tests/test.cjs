"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { QUOTA_LANGS, QUOTA_DICT, normalizeQuotaLang } = require("../plugin/i18n.cjs");
const { aionQuotaMain } = require("../plugin/main.cjs");
const { selectSummaryWindows, selectSidebarAlert } = require("../plugin/preload.cjs");
const {
  isAllowedExternalUrl,
  providerToRadarFamily,
  compactEtaLabel,
  parseTwtoolsPayload,
  parseUserTodayHtml,
  parseLimitResetAtom,
  mergeRadarSources,
  computeActiveAlerts,
} = require("../plugin/reset-radar.cjs");

async function main() {
  const pluginDir = path.join(__dirname, "..", "plugin");

  // 1. Validate manifest.json
  const manifest = JSON.parse(fs.readFileSync(path.join(pluginDir, "manifest.json"), "utf8"));
  assert.strictEqual(manifest.id, "aionui-quota-sidebar");
  assert.strictEqual(manifest.version, "1.2.0");
  assert(Array.isArray(manifest.settings) && manifest.settings.length >= 6);
  const settingKeys = new Set(manifest.settings.map(s => s.key));
  for (const k of ["autoFollow", "taskTriggeredRefresh", "enableResetRadar", "enableResetNotifications", "onlyEnabledProviderAlerts", "showOriginalText"]) {
    assert(settingKeys.has(k), "Missing setting key: " + k);
  }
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

  // 3. Built-in minimal Reset Radar UI & duplicate-tab guard assertions
  const preSrc = fs.readFileSync(path.join(pluginDir, "preload.cjs"), "utf8");
  assert(preSrc.includes("aqo-dot"), "Must use clean 6px status dot");
  assert(preSrc.includes("tabular-nums"), "Must use tabular-nums alignment");
  assert(preSrc.includes("aqo-compact") && preSrc.includes("updateCompactState"), "Must support collapsed sidebar mode");
  assert(preSrc.includes("__reset_news__"), "Must include built-in news tab id");
  assert(preSrc.includes("aqo-ic-badge"), "Must use subtle icon corner badge instead of pill box");
  assert(preSrc.includes("aqo-focus-box"), "Must use compact focus box");
  assert(preSrc.includes("aqo-nitem"), "Must use borderless divider news list");
  assert(preSrc.includes("aqo-tip-news"), "Must integrate news signal in tooltip footer");
  assert(preSrc.includes("aqo-news-bar"), "Must use single-line news filter bar");
  assert(preSrc.includes("aqo-more-menu"), "Must provide More dropdown menu for untracked products");
  assert(preSrc.includes("if (showSettings || activeId !== NEWS_TAB_ID) closeMoreMenu();"), "Must auto-close More menu when switching tabs or opening settings");
  assert(preSrc.includes("moreMenuOpen && !e.target?.closest?.(\"[data-aqo-more-btn]\")"), "Must close More menu on clicks inside panel outside trigger");
  assert(preSrc.includes("set-news-tracked"), "Must support configuring tracked news families in settings");
  assert(preSrc.includes("dismissedBtnAlertKeys"), "Must track one-shot outer button alert dismissal");
  assert(!preSrc.includes("aqo-recency-strip"), "Must remove horizontal-scrolling recency strip");
  assert(!preSrc.includes("aqo-hero-card"), "Must remove bulky hero cards");
  assert(!preSrc.includes("aqo-alert-pill"), "Must remove noisy sidebar alert pill");
  assert(preSrc.includes('tabDef.id === "personal-messages"'), "Must skip legacy personal-messages tab to prevent duplicates");
  assert(preSrc.includes('t("dragHint")'), "preload.cjs must use localized dragHint key");
  assert(preSrc.includes('"set-lang"'), "preload.cjs must sync active language to main process");
  const mainSrc = fs.readFileSync(path.join(pluginDir, "main.cjs"), "utf8");
  assert(mainSrc.includes("dismiss-btn-alert") && mainSrc.includes("set-news-tracked") && mainSrc.includes("newsTrackedFamilies"));
  assert(mainSrc.includes('"set-lang"'), "main.cjs must support set-lang IPC for localized notifications");
  assert(!/即將重置|今日已重置|點擊查看官方重置公告/.test(mainSrc), "main.cjs notifications must not hardcode Traditional Chinese");
  console.log("[3] Minimal single-line News bar, More menu, i18n notifications & alert assertions: PASS");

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
    assert.strictEqual(typeof svc.refreshNews, "function");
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
    assert(snap.news && snap.news.enabled === true && Array.isArray(snap.news.alerts) && Array.isArray(snap.news.items));
    console.log("[4] Multi-provider selection, custom drag-order, auto-follow & snapshot.news check: PASS");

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

    // 6. selectSummaryWindows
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
    assert.strictEqual(selectSummaryWindows("antigravity", agyNoGemini).summaryWins.length, 2);
    const codexData = { kind: "windows", windows: [{ key: "5h", remainingPct: 47 }, { key: "weekly", remainingPct: 47 }] };
    assert.deepStrictEqual(selectSummaryWindows("codex", codexData).summaryWins, codexData.windows);
    assert.deepStrictEqual(selectSummaryWindows("antigravity", null), { allWins: [], summaryWins: [] });
    console.log("[6] Antigravity primary Gemini summary selection check: PASS");

    // 7. reset-radar 3-source parsing, likely_completed detection, compactEtaLabel & dedup
    assert.strictEqual(compactEtaLabel("台灣時間 12月30日 08:00–13:30"), "12/30 08:00–13:30");
    assert.strictEqual(compactEtaLabel("台灣時間預計 12月29日 08:00–09:00"), "12/29 08:00–09:00");
    const nowMs = Date.parse("2026-12-29T09:00:00.000Z");
    const twParsed = parseTwtoolsPayload({
      generatedAt: "2026-12-29T17:00:00.000+08:00",
      current: {
        id: "reset-2137714741552595054-1-1",
        status: "announced",
        shown: "announced",
        title: "Tibo 預告將重置額度",
        schedule: { from: "2026-12-29T16:00:00.000+08:00", through: "2026-12-30T16:00:00.000+08:00", label: "台灣時間預計 12月29日 16:00–12月30日 16:00" },
        estimate: { from: "2026-12-30T08:00:00.000+08:00", through: "2026-12-30T13:30:00.000+08:00", label: "台灣時間 12月30日 08:00–13:30" },
        posts: [{ id: "2137714741552595054", publishedAt: "2026-12-29T08:58:05.000+08:00", excerpt: "We will reset again tomorrow", excerptZh: "我們明天會再重置一次", url: "https://x.com/thsottiaux/status/2137714741552595054" }],
      },
      lastLanded: {
        id: "reset-2137685978311720999-1-1",
        status: "announced",
        shown: "likely_completed",
        title: "額度應已重置",
        posts: [{ id: "2137685978311720999", publishedAt: "2026-12-29T07:03:48.000+08:00", excerpt: "ship a reset by 4pm PST", url: "https://x.com/thsottiaux/status/2137685978311720999" }],
      },
      events: [],
      activities: [
        { id: "2137714741552595054", publishedAt: "2026-12-29T08:58:05.000+08:00", action: "announce", text: "@mgeorgi We will reset again tomorrow", translation: "@mgeorgi 我們明天會再重置一次", url: "https://x.com/thsottiaux/status/2137714741552595054" },
        { id: "2137685978311720999", publishedAt: "2026-12-29T07:03:48.000+08:00", action: "announce", text: "ship a reset by 4pm PST", translation: "在太平洋時間下午 4 點前推出重置", url: "https://x.com/thsottiaux/status/2137685978311720999" },
      ],
    });
    assert.strictEqual(twParsed.events.length, 2);
    const twTomorrow = twParsed.events.find(e => e.tweetId === "2137714741552595054");
    const twToday = twParsed.events.find(e => e.tweetId === "2137685978311720999");
    assert.strictEqual(twTomorrow.kind, "upcoming");
    assert.strictEqual(twTomorrow.estimate.label, "12/30 08:00–13:30");
    assert.strictEqual(twToday.kind, "landed", "likely_completed must upgrade announce to landed");
    assert.strictEqual(twToday.likely, true);

    const utHtml = `<script id="ai-usage-reset-config" type="application/json">${JSON.stringify({
      calendar: {
        updatedDate: "2026-12-29 08:02",
        products: [
          {
            name: "Antigravity",
            totalCount: 24,
            latestDate: "2026-12-29",
            daysSince: 0,
            eventsByDate: {
              "2026-12-29": [{ time: "05:11", text: "Resetting Gemini quota again for all Antigravity users!", url: "https://x.com/_mohansolo/status/2137657618319728735" }],
            },
          },
          {
            name: "Codex",
            totalCount: 68,
            latestDate: "2026-12-29",
            daysSince: 0,
            eventsByDate: {
              "2026-12-29": [{ time: "08:58", text: "We will reset again tomorrow", url: "https://x.com/thsottiaux/status/2137714741552595054" }],
            },
          },
        ],
      },
    })}</script>`;
    const utParsed = parseUserTodayHtml(utHtml, nowMs);
    assert.strictEqual(utParsed.events.length, 2);
    const agyEv = utParsed.events.find(e => e.provider === "antigravity");
    assert(agyEv && agyEv.kind === "landed");
    assert.strictEqual(agyEv.publishedAt, "2026-12-28T21:11:00.000Z"); // +08:00 -> UTC

    const lrXml = `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom">
      <updated>2026-12-29T00:58:05.000Z</updated>
      <entry>
        <id>https://limitreset.net/codex/reset/external-2137714741552595054</id>
        <title>Codex reset announced — Dec 29, 2026</title>
        <link href="https://limitreset.net/codex/reset/external-2137714741552595054"/>
        <link rel="via" href="https://x.com/thsottiaux/status/2137714741552595054"/>
        <updated>2026-12-29T00:58:05.000Z</updated>
        <content type="html">&lt;p&gt;@mgeorgi We will reset again tomorrow&lt;/p&gt;</content>
      </entry>
    </feed>`;
    const lrParsed = parseLimitResetAtom(lrXml);
    assert.strictEqual(lrParsed.events.length, 1);
    assert.strictEqual(lrParsed.events[0].tweetId, "2137714741552595054");
    assert.strictEqual(lrParsed.events[0].kind, "upcoming");

    const merged = mergeRadarSources({ twtools: twParsed, userToday: utParsed, limitReset: lrParsed }, nowMs);
    assert.strictEqual(merged.items.length, 3, "Duplicate tweetId across 3 sources must collapse cleanly");
    const codexMerged = merged.items.find(e => e.tweetId === "2137714741552595054");
    assert.strictEqual(codexMerged.sources.length, 3, "Merged Codex item must retain all 3 sources");
    assert(codexMerged.translation && codexMerged.estimate, "Merged Codex item must preserve translation & estimate");
    console.log("[7] 3-source reset-radar parsing & cross-source dedup check: PASS");

    // 8. computeActiveAlerts & selectSidebarAlert priority, superseding & enabled filter
    const alerts1 = computeActiveAlerts(merged.items, nowMs);
    assert.strictEqual(alerts1.length, 3, "Must keep codex upcoming + codex landed_today + antigravity landed_today");
    assert.strictEqual(alerts1[0].level, "upcoming");
    assert.strictEqual(alerts1[0].provider, "codex");
    const codexLandedAlert = alerts1.find(a => a.provider === "codex" && a.level === "landed_today");
    assert(codexLandedAlert && codexLandedAlert.likely === true, "Codex morning likely_completed reset must appear as landed_today");
    assert(alerts1.some(a => a.provider === "antigravity" && a.level === "landed_today"));

    // Newer landed event must supersede older upcoming alert for same provider
    const supersededAlerts = computeActiveAlerts([
      { id: "x:1", provider: "codex", productLabel: "Codex", kind: "upcoming", publishedAt: "2026-12-29T01:00:00.000Z", text: "reset tomorrow" },
      { id: "x:2", provider: "codex", productLabel: "Codex", kind: "landed", publishedAt: "2026-12-29T04:00:00.000Z", text: "reset landed" },
    ], nowMs);
    assert.strictEqual(supersededAlerts.length, 1);
    assert.strictEqual(supersededAlerts[0].level, "landed_today");

    // Enabled-provider filter & antigravity_2 family mapping
    assert.strictEqual(providerToRadarFamily("antigravity_2"), "antigravity");
    const saOnlyAgy = selectSidebarAlert({
      enabledOrder: ["antigravity_2"],
      news: { enabled: true, onlyEnabledProviderAlerts: true, alerts: alerts1, seenAlertKeys: [] },
    });
    assert(saOnlyAgy && saOnlyAgy.topAlert.provider === "antigravity" && saOnlyAgy.unread === true);

    const saAllSeen = selectSidebarAlert({
      enabledOrder: ["codex", "antigravity"],
      news: { enabled: true, onlyEnabledProviderAlerts: true, alerts: alerts1, seenAlertKeys: alerts1.map(a => a.alertKey) },
    });
    assert(saAllSeen && saAllSeen.unread === false && saAllSeen.unreadCount === 0 && saAllSeen.btnUnread === false);

    // One-shot button dismissal independent of seenAlertKeys
    const saBtnUnreadOnly = selectSidebarAlert({
      enabledOrder: ["codex", "antigravity"],
      news: {
        enabled: true,
        onlyEnabledProviderAlerts: true,
        alerts: alerts1,
        seenAlertKeys: alerts1.map(a => a.alertKey),
        dismissedBtnAlertKeys: [],
      },
    });
    assert(saBtnUnreadOnly && saBtnUnreadOnly.unread === false && saBtnUnreadOnly.btnUnread === true);

    const saBtnDismissed = selectSidebarAlert({
      enabledOrder: ["codex", "antigravity"],
      news: {
        enabled: true,
        onlyEnabledProviderAlerts: true,
        alerts: alerts1,
        seenAlertKeys: [],
        dismissedBtnAlertKeys: alerts1.map(a => a.alertKey),
      },
    });
    assert(saBtnDismissed && saBtnDismissed.unread === true && saBtnDismissed.btnUnread === false);

    // newsTrackedFamilies config persistence in aionQuotaMain
    svc.writeCfg({ newsTrackedFamilies: ["codex", "claude"] });
    const trackedSnap = svc.snapshot();
    assert.deepStrictEqual(trackedSnap.news.trackedFamilies, ["codex", "claude"]);
    assert.strictEqual(trackedSnap.news.trackedFamiliesCustom, true);

    // Repeat-notification prevention: seen/dismissed/notified or publishedAt <= lastSeenAt must never re-notify
    assert.strictEqual(typeof svc.filterNewNotificationAlerts, "function");
    const lastSeenAt = Date.parse("2026-12-29T09:00:00.000Z");
    const sampleAlerts = [
      { alertKey: "k-seen", level: "upcoming", provider: "codex", publishedAt: "2026-12-29T09:30:00.000Z" },
      { alertKey: "k-dismissed", level: "landed_today", provider: "antigravity", publishedAt: "2026-12-29T09:30:00.000Z" },
      { alertKey: "k-notified", level: "upcoming", provider: "codex", publishedAt: "2026-12-29T09:30:00.000Z" },
      { alertKey: "k-old", level: "upcoming", provider: "codex", publishedAt: "2026-12-29T08:00:00.000Z" },
      { alertKey: "k-brand-new", level: "upcoming", provider: "codex", publishedAt: "2026-12-29T09:30:00.000Z" },
    ];
    const nfRes = svc.filterNewNotificationAlerts(
      sampleAlerts,
      {
        seenAlertKeys: ["k-seen"],
        dismissedBtnAlertKeys: ["k-dismissed"],
        notifiedAlertKeys: ["k-notified"],
        lastSeenAt,
      },
      new Set(["codex", "antigravity"]),
      true,
      Date.parse("2026-12-29T10:00:00.000Z"),
      false
    );
    assert.deepStrictEqual(nfRes.toNotify.map(a => a.alertKey), ["k-brand-new"]);
    assert(nfRes.keysToRecord.includes("k-old") && nfRes.keysToRecord.includes("k-brand-new"));

    const saDisabled = selectSidebarAlert({
      enabledOrder: ["codex"],
      news: { enabled: false, onlyEnabledProviderAlerts: true, alerts: alerts1, seenAlertKeys: [] },
    });
    assert.strictEqual(saDisabled, null);
    console.log("[8] Active alert priority, superseding & sidebar filter check: PASS");

    // 9. External URL whitelist security check
    assert.strictEqual(isAllowedExternalUrl("https://x.com/thsottiaux/status/2137714741552595054"), true);
    assert.strictEqual(isAllowedExternalUrl("https://www.threads.com/@user.today15/post/abc"), true);
    assert.strictEqual(isAllowedExternalUrl("https://limitreset.net/codex/reset/external-123"), true);
    assert.strictEqual(isAllowedExternalUrl("https://blog.user.today/tool/ai-usage-reset/"), true);
    assert.strictEqual(isAllowedExternalUrl("http://x.com/thsottiaux/status/1"), false);
    assert.strictEqual(isAllowedExternalUrl("javascript:alert(1)"), false);
    assert.strictEqual(isAllowedExternalUrl("file:///C:/Windows/win.ini"), false);
    assert.strictEqual(isAllowedExternalUrl("https://evil.example.com/x.com"), false);
    console.log("[9] External URL whitelist security check: PASS");

    // 10. Public repository privacy audit (plugin files + README + localized docs)
    const repoRoot = path.join(__dirname, "..");
    const docsDir = path.join(repoRoot, "docs");
    const forbidden = [/antigravity_2/i, /AGY\s*#2/i, /Profile2/i, /ceddcf16/i, /peter2003/i, /renault/i, /personal-plugins/i];
    const auditPaths = [
      ...fs.readdirSync(pluginDir).filter(f => /\.(cjs|js|json)$/i.test(f)).map(f => path.join(pluginDir, f)),
      path.join(repoRoot, "README.md"),
      ...fs.readdirSync(docsDir).filter(f => /^README\..+\.md$/i.test(f)).map(f => path.join(docsDir, f)),
    ];
    for (const fp of auditPaths) {
      const content = fs.readFileSync(fp, "utf8");
      for (const re of forbidden) {
        assert(!re.test(content), `Privacy audit hit ${re} in ${path.relative(repoRoot, fp)}`);
      }
    }
    console.log(`[10] Public repo privacy audit: PASS (${auditPaths.length} files, 0 leaks)`);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log("QUOTA_SIDEBAR_TEST_PASSED");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
