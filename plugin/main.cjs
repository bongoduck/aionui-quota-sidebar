"use strict";
// AionUI Quota Sidebar - Main Process Plugin

function aionQuotaMain({ app, appPath, ipcMain, BrowserWindow, shell, httpRequest, userDataDir, getSettings, isTrustedSender: hostTrustedSender } = {}) {
  const fs = require("node:fs");
  const path = require("node:path");
  const os = require("node:os");
  const { spawn } = require("node:child_process");
  const { fileURLToPath } = require("node:url");
  const {
    isAllowedExternalUrl,
    providerToRadarFamily,
    computeActiveAlerts,
    fetchResetRadar,
  } = require("./reset-radar.cjs");
  const { QUOTA_DICT, normalizeQuotaLang } = require("./i18n.cjs");

  const CHANNEL = "aion-quota-oss:v1";
  const UPDATE_EVENT = "aion-quota-oss:update";
  const OPEN_NEWS_EVENT = "aion-quota-oss:open-news";
  const NEWS_TTL_MS = 15 * 60 * 1000;
  const NEWS_POLL_INTERVAL_MS = 5 * 60 * 1000;
  const COLD_START_NOTIF_WINDOW_MS = 12 * 3600 * 1000;

  const resolvedUserData =
    userDataDir ||
    (app && typeof app.getPath === "function" ? app.getPath("userData") : path.join(os.homedir(), ".aionui-quota"));
  const resolvedAppPath =
    appPath || (app && typeof app.getAppPath === "function" ? app.getAppPath() : process.cwd());

  const storeDir = path.join(resolvedUserData, "aionui-quota-sidebar");
  const cfgPath = path.join(storeDir, "config.json");
  const cachePath = path.join(storeDir, "cache.json");
  const newsCachePath = path.join(storeDir, "reset-news-cache.json");
  const dbPath = path.join(resolvedUserData, "aionui", "aionui-backend.db");

  const ALL_PROVIDERS = [
    { id: "antigravity", label: "Antigravity", kind: "cli", experimental: false },
    { id: "codex", label: "Codex", kind: "cli", experimental: false },
    { id: "claude", label: "Claude Code", kind: "oauth", experimental: true },
    { id: "openrouter", label: "OpenRouter", kind: "api", experimental: true },
    { id: "deepseek", label: "DeepSeek", kind: "api", experimental: true },
    { id: "siliconflow", label: "SiliconFlow", kind: "api", experimental: true },
    { id: "moonshot", label: "Moonshot", kind: "api", experimental: true },
  ];

  const portableRoot = resolvedAppPath ? path.dirname(path.dirname(path.dirname(resolvedAppPath))) : "";

  function buildChildEnv() {
    const env = { ...process.env, AGY_CLI_DISABLE_AUTO_UPDATE: "true" };
    if (portableRoot) {
      const codexHome = path.join(portableRoot, "Codex", "Home");
      if (!env.CODEX_HOME && fs.existsSync(codexHome)) env.CODEX_HOME = codexHome;
      const agyProfile = path.join(portableRoot, "Antigravity", "Data", "Profile");
      if (fs.existsSync(agyProfile)) {
        env.USERPROFILE = agyProfile;
        if (process.platform === "win32") {
          const parsed = path.parse(agyProfile);
          if (parsed.root) {
            env.HOMEDRIVE = parsed.root.replace(/\\$/, "");
            env.HOMEPATH = agyProfile.slice(env.HOMEDRIVE.length);
          }
        }
      }
      const pAppData = path.join(portableRoot, "Data", "Roaming");
      const pLocal = path.join(portableRoot, "Data", "Local");
      if (fs.existsSync(pAppData)) env.APPDATA = pAppData;
      if (fs.existsSync(pLocal)) env.LOCALAPPDATA = pLocal;
    }
    return env;
  }

  // Safe cross-platform spawn handling Windows .cmd/.bat shims with spaces (fixes Node 22 EINVAL & cmd /s quote stripping)
  function spawnSafe(bin, args, opts = {}) {
    const merged = { env: buildChildEnv(), ...opts, windowsHide: true };
    if (process.platform === "win32" && /\.(cmd|bat)$/i.test(bin)) {
      const q = s => {
        const str = String(s ?? "");
        return /[\s"&|<>^()%]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      };
      const cmdLine = [q(bin), ...(args || []).map(q)].join(" ");
      return spawn("cmd.exe", ["/d", "/s", "/c", `"${cmdLine}"`], { ...merged, windowsVerbatimArguments: true });
    }
    return spawn(bin, args, merged);
  }

  function isTrustedSender(event) {
    if (typeof hostTrustedSender === "function") return Boolean(hostTrustedSender(event));
    try {
      if (!event?.senderFrame || event.senderFrame !== event.sender?.mainFrame) return false;
      const u = new URL(event.senderFrame.url);
      if (u.protocol === "file:" && resolvedAppPath) {
        return (
          path.resolve(fileURLToPath(u)).toLowerCase() ===
          path.resolve(resolvedAppPath, "out/renderer/index.html").toLowerCase()
        );
      }
      if (u.protocol === "aionui:") return true;
      return (u.protocol === "http:" || u.protocol === "https:") && (u.hostname === "127.0.0.1" || u.hostname === "localhost");
    } catch {
      return false;
    }
  }

  function findExecutable(names) {
    const primaryDirs = [];
    const fallbackDirs = [];
    if (portableRoot) {
      const agyBin = path.join(portableRoot, "Antigravity", "Bin");
      if (fs.existsSync(agyBin)) primaryDirs.push(agyBin);
      fallbackDirs.push(
        path.join(portableRoot, "Codex", "Adapter", "node_modules", "@openai", "codex-win32-x64", "vendor", "x86_64-pc-windows-msvc", "bin"),
        path.join(portableRoot, "Codex", "Adapter", "node_modules", ".bin")
      );
    }
    const pathDirs = (process.env.PATH || "").split(path.delimiter).filter(Boolean);
    const stdDirs = process.platform === "win32"
      ? [
          process.env.APPDATA ? path.join(process.env.APPDATA, "npm") : "",
          path.join(os.homedir(), "AppData", "Roaming", "npm"),
        ].filter(Boolean)
      : [
          "/opt/homebrew/bin",
          "/usr/local/bin",
          path.join(os.homedir(), ".local", "bin"),
          path.join(os.homedir(), ".npm-global", "bin"),
        ];
    const dirs = [...new Set([...primaryDirs, ...pathDirs, ...stdDirs, ...fallbackDirs])];
    const exts = process.platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
    for (const d of dirs) {
      for (const n of names) {
        for (const ext of exts) {
          const full = path.join(d, n + ext);
          if (fs.existsSync(full)) return full;
        }
      }
    }
    return null;
  }

  const VALID_NEWS_FAMILIES = ["codex", "antigravity", "claude", "other"];

  function readCfg() {
    let base = {
      enabledProviders: null,
      newsTrackedFamilies: null,
      autoFollow: true,
      taskTriggeredRefresh: true,
      enableResetRadar: true,
      enableResetNotifications: true,
      onlyEnabledProviderAlerts: true,
      showOriginalText: true,
    };
    try {
      if (fs.existsSync(cfgPath)) base = { ...base, ...JSON.parse(fs.readFileSync(cfgPath, "utf8")) };
    } catch {}
    if (typeof getSettings === "function") {
      try {
        const hs = getSettings();
        for (const k of [
          "autoFollow",
          "taskTriggeredRefresh",
          "enableResetRadar",
          "enableResetNotifications",
          "onlyEnabledProviderAlerts",
          "showOriginalText",
        ]) {
          if (typeof hs?.[k] === "boolean") base[k] = hs[k];
        }
      } catch {}
    }
    return base;
  }

  function writeCfg(patch) {
    const next = { ...readCfg(), ...patch };
    fs.mkdirSync(storeDir, { recursive: true });
    const tmp = cfgPath + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", "utf8");
    fs.renameSync(tmp, cfgPath);
    return next;
  }

  let cache = { providers: {}, watermarks: {} };
  try {
    if (fs.existsSync(cachePath)) {
      const saved = JSON.parse(fs.readFileSync(cachePath, "utf8"));
      if (saved && typeof saved === "object") {
        cache.providers = saved.providers || {};
        cache.watermarks = saved.watermarks || {};
      }
    }
  } catch {}

  function persistCache() {
    try {
      fs.mkdirSync(storeDir, { recursive: true });
      const tmp = cachePath + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(cache, null, 2), "utf8");
      fs.renameSync(tmp, cachePath);
    } catch {}
  }

  let newsCache = {
    items: [],
    recency: [],
    alerts: [],
    sourceStatus: {},
    updatedAt: null,
    lastSeenAt: 0,
    seenAlertKeys: [],
    dismissedBtnAlertKeys: [],
    notifiedAlertKeys: [],
  };
  let hadPriorNewsCache = false;
  let newsError = null;
  let newsInFlight = null;
  let newsLastAttempt = 0;
  let newsFailureCount = 0;
  const activeNotifications = new Set();

  try {
    if (fs.existsSync(newsCachePath)) {
      const saved = JSON.parse(fs.readFileSync(newsCachePath, "utf8"));
      if (saved && typeof saved === "object") {
        hadPriorNewsCache = Boolean(saved.updatedAt || (Array.isArray(saved.items) && saved.items.length > 0));
        newsCache = {
          items: Array.isArray(saved.items) ? saved.items : [],
          recency: Array.isArray(saved.recency) ? saved.recency : [],
          alerts: Array.isArray(saved.alerts) ? saved.alerts : [],
          sourceStatus: saved.sourceStatus && typeof saved.sourceStatus === "object" ? saved.sourceStatus : {},
          updatedAt: saved.updatedAt || null,
          lastSeenAt: Number(saved.lastSeenAt || 0) || 0,
          seenAlertKeys: Array.isArray(saved.seenAlertKeys) ? saved.seenAlertKeys.slice(-120) : [],
          dismissedBtnAlertKeys: Array.isArray(saved.dismissedBtnAlertKeys) ? saved.dismissedBtnAlertKeys.slice(-120) : [],
          notifiedAlertKeys: Array.isArray(saved.notifiedAlertKeys) ? saved.notifiedAlertKeys.slice(-100) : [],
        };
      }
    }
  } catch {}

  function persistNewsCache() {
    try {
      fs.mkdirSync(storeDir, { recursive: true });
      const tmp = newsCachePath + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(newsCache, null, 2), "utf8");
      fs.renameSync(tmp, newsCachePath);
    } catch {}
  }

  function getNewsBackoffMs() {
    if (newsFailureCount <= 0) return 0;
    return Math.min(30 * 60 * 1000, 60 * 1000 * Math.pow(2, newsFailureCount - 1));
  }

  function pickMainWindow() {
    if (!BrowserWindow || typeof BrowserWindow.getAllWindows !== "function") return null;
    const wins = BrowserWindow.getAllWindows().filter(w => {
      try {
        return w && !w.isDestroyed() && w.webContents && !w.webContents.isDestroyed();
      } catch {
        return false;
      }
    });
    if (!wins.length) return null;
    const nonDev = wins.filter(w => {
      try {
        const url = String(w.webContents.getURL() || "");
        return !url.startsWith("devtools://");
      } catch {
        return true;
      }
    });
    return nonDev[0] || wins[0];
  }

  function focusMainWindowAndOpenNews() {
    const win = pickMainWindow();
    if (!win) return;
    try {
      if (win.isMinimized()) win.restore();
      if (!win.isVisible()) win.show();
      if (process.platform === "win32") {
        win.setAlwaysOnTop(true, "screen-saver");
        win.moveTop();
        if (app && typeof app.focus === "function") app.focus({ steal: true });
        win.focus();
        setTimeout(() => {
          try {
            if (!win.isDestroyed()) {
              win.setAlwaysOnTop(false);
              win.focus();
            }
          } catch {}
        }, 200);
      } else {
        win.focus();
      }
    } catch {}
    try {
      win.webContents.send(OPEN_NEWS_EVENT, { at: Date.now() });
    } catch {}
  }

  let currentLang = normalizeQuotaLang(readCfg().lang || (app && typeof app.getLocale === "function" ? app.getLocale() : "") || "en-US");
  const tr = k => (QUOTA_DICT[currentLang] || QUOTA_DICT["en-US"])[k] || QUOTA_DICT["en-US"][k] || k;

  function filterNewNotificationAlerts(alerts, state, enabledFamilies, filterByEnabled, nowMs = Date.now(), isColdStart = false) {
    if (!Array.isArray(alerts) || !alerts.length) return { toNotify: [], keysToRecord: [] };
    const alreadyHandled = new Set([
      ...(Array.isArray(state?.notifiedAlertKeys) ? state.notifiedAlertKeys : []),
      ...(Array.isArray(state?.seenAlertKeys) ? state.seenAlertKeys : []),
      ...(Array.isArray(state?.dismissedBtnAlertKeys) ? state.dismissedBtnAlertKeys : []),
    ]);
    const lastSeenAt = Number(state?.lastSeenAt || 0) || 0;
    const toNotify = [];
    const keysToRecord = [];

    for (const a of alerts) {
      if (!a || (a.level !== "upcoming" && a.level !== "landed_today")) continue;
      if (filterByEnabled && enabledFamilies && !enabledFamilies.has(a.provider)) continue;
      if (alreadyHandled.has(a.alertKey)) continue;

      const pubMs = Date.parse(a.publishedAt || "");
      // Never re-notify events published at or before the user's last viewed timestamp
      if (lastSeenAt > 0 && Number.isFinite(pubMs) && pubMs <= lastSeenAt) {
        keysToRecord.push(a.alertKey);
        continue;
      }
      const ageOk = !isColdStart || (Number.isFinite(pubMs) && nowMs - pubMs <= COLD_START_NOTIF_WINDOW_MS);
      if (ageOk) toNotify.push(a);
      keysToRecord.push(a.alertKey);
    }
    return { toNotify, keysToRecord };
  }

  function maybeNotifyResetAlerts(alerts, isColdStart) {
    const cfg = readCfg();
    if (cfg.enableResetRadar === false || cfg.enableResetNotifications === false) return;
    if (!Array.isArray(alerts) || !alerts.length) return;

    let NotificationCtor = null;
    try {
      const electron = require("electron");
      if (electron?.Notification && electron.Notification.isSupported?.()) {
        NotificationCtor = electron.Notification;
      }
    } catch {}

    const enabledFamilies = new Set(getEnabledList(lastDetected).map(providerToRadarFamily));
    const filterByEnabled = cfg.onlyEnabledProviderAlerts !== false;
    const { toNotify, keysToRecord } = filterNewNotificationAlerts(
      alerts,
      newsCache,
      enabledFamilies,
      filterByEnabled,
      Date.now(),
      isColdStart
    );
    if (!keysToRecord.length) return;

    const nextNotified = new Set(newsCache.notifiedAlertKeys || []);
    for (const k of keysToRecord) nextNotified.add(k);
    newsCache.notifiedAlertKeys = Array.from(nextNotified).slice(-120);
    persistNewsCache();

    if (!toNotify.length || !NotificationCtor) return;

    const top = toNotify[0];
    const extraCount = toNotify.length - 1;
    const levelLabel = top.level === "upcoming" ? tr("alertUpcomingBadge") : tr("alertLandedBadge");
    const extraSuffix = extraCount > 0 ? " " + tr("notifExtraCount").replace("{n}", String(extraCount)) : "";
    const title = `${top.productLabel} ${levelLabel}${extraSuffix}`;
    const bodyParts = [];
    if (top.level === "upcoming" && (top.estimate?.label || top.schedule?.label)) {
      bodyParts.push(top.estimate?.label || top.schedule?.label);
    }
    const snippet = String(top.translation || top.text || "").slice(0, 120);
    if (snippet) bodyParts.push(snippet);
    const fallbackBody = top.level === "upcoming" ? tr("notifUpcomingBody") : tr("notifLandedBody");
    const body = bodyParts.join(" — ") || fallbackBody;

    try {
      const n = new NotificationCtor({ title, body, silent: false });
      activeNotifications.add(n);
      const cleanup = () => activeNotifications.delete(n);
      const ttl = setTimeout(cleanup, 10 * 60 * 1000);
      if (ttl.unref) ttl.unref();
      n.once("click", () => {
        focusMainWindowAndOpenNews();
        setTimeout(() => { clearTimeout(ttl); cleanup(); }, 1500);
      });
      n.once("close", () => { clearTimeout(ttl); cleanup(); });
      n.once("failed", () => { clearTimeout(ttl); cleanup(); });
      n.show();
    } catch {}
  }

  async function refreshNews(force = false) {
    const cfg = readCfg();
    if (cfg.enableResetRadar === false) return snapshot();
    if (newsInFlight) return newsInFlight;

    const age = newsCache.updatedAt ? Date.now() - Date.parse(newsCache.updatedAt) : Infinity;
    const cooldown = force ? 0 : Math.max(NEWS_TTL_MS, getNewsBackoffMs());
    if (!force && newsCache.items.length > 0 && age < cooldown) {
      return snapshot();
    }
    if (!force && newsLastAttempt > 0 && Date.now() - newsLastAttempt < Math.max(60 * 1000, getNewsBackoffMs())) {
      return snapshot();
    }

    newsLastAttempt = Date.now();
    let primaryFetch = typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null;
    let fallbackFetch = null;
    try {
      const electron = require("electron");
      if (electron?.net && typeof electron.net.fetch === "function") {
        const nf = (u, o) => electron.net.fetch(u, o);
        if (!primaryFetch) primaryFetch = nf;
        else fallbackFetch = nf;
      }
    } catch {}

    newsInFlight = (async () => {
      pushUpdate();
      try {
        const res = await fetchResetRadar({ fetchFn: primaryFetch, fallbackFetchFn: fallbackFetch, timeoutMs: 12000 });
        newsCache.sourceStatus = res.sourceStatus || {};
        if (res.ok) {
          const isColdStart = !hadPriorNewsCache;
          newsFailureCount = 0;
          newsError = null;
          newsCache.items = res.items;
          newsCache.recency = res.recency;
          newsCache.alerts = res.alerts;
          newsCache.updatedAt = res.updatedAt;
          hadPriorNewsCache = true;
          persistNewsCache();
          maybeNotifyResetAlerts(res.alerts, isColdStart);
        } else {
          newsFailureCount += 1;
          newsError = "NO_DATA";
        }
      } catch (e) {
        newsFailureCount += 1;
        newsError = e?.message || String(e);
      } finally {
        newsInFlight = null;
        pushUpdate();
      }
      return snapshot();
    })();

    return newsInFlight;
  }

  async function fetchAionApiProviders() {
    if (typeof httpRequest !== "function") return [];
    try {
      const res = await httpRequest("GET", "/api/providers");
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
      return list.filter(p => p && p.enabled !== false);
    } catch {
      return [];
    }
  }

  function matchApiProvider(apiList, id) {
    const matchers = {
      openrouter: /openrouter\.ai/i,
      deepseek: /deepseek\.com/i,
      siliconflow: /siliconflow\.(cn|com)/i,
      moonshot: /moonshot\.(cn|ai)/i,
    };
    const re = matchers[id];
    if (!re) return null;
    return apiList.find(p => re.test(`${p.base_url || p.baseUrl || ""} ${p.name || ""} ${p.platform || ""}`)) || null;
  }

  function readClaudeOAuthToken() {
    try {
      const p = path.join(os.homedir(), ".claude", ".credentials.json");
      if (!fs.existsSync(p)) return null;
      const d = JSON.parse(fs.readFileSync(p, "utf8"));
      return d?.claudeAiOauth?.accessToken || d?.accessToken || null;
    } catch {
      return null;
    }
  }

  async function detectConnectedProviders() {
    const apiList = await fetchAionApiProviders();
    const detected = {};
    detected.antigravity = Boolean(findExecutable(["agy", "antigravity"]));
    detected.codex = Boolean(findExecutable(["codex"]));
    detected.claude = Boolean(readClaudeOAuthToken());
    for (const id of ["openrouter", "deepseek", "siliconflow", "moonshot"]) {
      const m = matchApiProvider(apiList, id);
      const key = m?.api_key || m?.apiKey || "";
      detected[id] = Boolean(m && key && !/^\*+$/.test(key));
    }
    return { detected, apiList };
  }

  function queryCodexCli() {
    const bin = findExecutable(["codex"]);
    if (!bin) return Promise.reject(new Error("codex CLI not found in PATH"));
    return new Promise((resolve, reject) => {
      const p = spawnSafe(bin, ["--disable", "plugins", "app-server"]);
      let seq = 0, buf = "", done = false;
      const waiting = new Map();
      const finish = (err, val) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        for (const q of waiting.values()) q.reject(err || new Error("closed"));
        waiting.clear();
        try { p.stdin.end(); } catch {}
        try { p.kill(); } catch {}
        err ? reject(err) : resolve(val);
      };
      const timer = setTimeout(() => finish(new Error("Codex query timed out")), 18000);
      p.on("error", finish);
      p.on("exit", () => finish(new Error("Codex process ended")));
      p.stderr.resume();
      p.stdout.on("data", chunk => {
        buf += chunk;
        let idx;
        while ((idx = buf.indexOf("\n")) !== -1) {
          const line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          try {
            const m = JSON.parse(line);
            const q = waiting.get(m.id);
            if (q) { waiting.delete(m.id); m.error ? q.reject(new Error("Codex auth/RPC failed")) : q.resolve(m.result); }
          } catch {}
        }
      });
      const call = (method, params = {}) => new Promise((res, rej) => {
        if (done) return rej(new Error("settled"));
        const id = ++seq;
        waiting.set(id, { resolve: res, reject: rej });
        p.stdin.write(JSON.stringify({ id, method, params }) + "\n");
      });
      (async () => {
        try {
          await call("initialize", { clientInfo: { name: "aionui_quota_oss", version: "1.1.0" } });
          p.stdin.write(JSON.stringify({ method: "initialized" }) + "\n");
          const result = await call("account/rateLimits/read");
          const rl = result?.rateLimits || {};
          const windows = [];
          for (const [k, winKey] of [["primary", "5h"], ["secondary", "weekly"]]) {
            const w = rl[k];
            if (!w || w.disabled === true || typeof w.usedPercent !== "number") continue;
            windows.push({
              key: winKey,
              remainingPct: Math.max(0, Math.min(100, 100 - w.usedPercent)),
              resetTime: typeof w.resetsAt === "number" && w.resetsAt > 1577836800 ? new Date(w.resetsAt * 1000).toISOString() : null,
            });
          }
          finish(null, { kind: "windows", windows });
        } catch (e) { finish(e); }
      })();
    });
  }

  function queryAntigravityCli() {
    const bin = findExecutable(["agy", "antigravity"]);
    if (!bin) return Promise.reject(new Error("agy CLI not found in PATH"));
    return new Promise((resolve, reject) => {
      const p = spawnSafe(bin, ["-p", "/usage", "--output-format", "json"]);
      let out = "", done = false;
      const finish = (err, val) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        err ? reject(err) : resolve(val);
      };
      const timer = setTimeout(() => { try { p.kill(); } catch {} finish(new Error("Antigravity query timed out")); }, 20000);
      p.stderr.resume();
      p.stdout.on("data", c => { out += c; });
      p.on("error", finish);
      p.on("close", code => {
        if (done) return;
        try {
          if (code !== 0) throw new Error("CLI exit " + code + " (check agy login)");
          const jsonStart = out.indexOf("{");
          const parsed = JSON.parse(jsonStart >= 0 ? out.slice(jsonStart) : out);
          const rawGroups = parsed?.command?.data?.groups || parsed?.groups || [];
          const groups = rawGroups.map(g => ({
            name: g.name || "Group",
            windows: (g.buckets || [])
              .filter(b => b && b.disabled !== true && typeof b.remaining_fraction === "number")
              .map(b => ({
                key: b.window || "limit",
                remainingPct: Math.max(0, Math.min(100, b.remaining_fraction * 100)),
                resetTime: b.reset_time || null,
              })),
          })).filter(g => g.windows.length > 0);
          if (!groups.length) throw new Error("Unexpected Antigravity /usage response (no groups)");
          finish(null, { kind: "groups", groups });
        } catch (e) { finish(e); }
      });
    });
  }

  async function queryClaudeOAuth() {
    const token = readClaudeOAuthToken();
    if (!token) throw new Error("Claude Code OAuth credentials not found (~/.claude/.credentials.json)");
    const r = await fetch("https://api.anthropic.com/api/oauth/usage", {
      signal: AbortSignal.timeout(12000),
      headers: { Authorization: `Bearer ${token}`, "anthropic-beta": "oauth-2025-04-20", Accept: "application/json" },
    });
    if (!r.ok) throw new Error(`Claude OAuth HTTP ${r.status} (re-login in Claude Code)`);
    const d = await r.json();
    const windows = [];
    if (d.five_hour && typeof d.five_hour.utilization === "number") {
      windows.push({ key: "5h", remainingPct: Math.max(0, 100 - d.five_hour.utilization), resetTime: d.five_hour.resets_at || null });
    }
    if (d.seven_day && typeof d.seven_day.utilization === "number") {
      windows.push({ key: "weekly", remainingPct: Math.max(0, 100 - d.seven_day.utilization), resetTime: d.seven_day.resets_at || null });
    }
    return { kind: "windows", windows };
  }

  async function queryBalanceApi(id, apiList) {
    const prov = matchApiProvider(apiList, id);
    const key = prov?.api_key || prov?.apiKey || "";
    if (!prov || !key) throw new Error(`${id} API key not configured in AionUI Settings -> Model`);

    if (id === "openrouter") {
      const r = await fetch("https://openrouter.ai/api/v1/credits", { signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${key}` } });
      if (!r.ok) throw new Error(`OpenRouter HTTP ${r.status}`);
      const d = (await r.json())?.data || {};
      const rem = Number((Number(d.total_credits || 0) - Number(d.total_usage || 0)).toFixed(4));
      return { kind: "balance", currency: "USD", amount: rem, detail: `Total $${d.total_credits ?? 0} / Used $${d.total_usage ?? 0}` };
    }
    if (id === "deepseek") {
      const r = await fetch("https://api.deepseek.com/user/balance", { signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${key}` } });
      if (!r.ok) throw new Error(`DeepSeek HTTP ${r.status}`);
      const d = await r.json();
      const info = (d.balance_infos || [])[0] || {};
      return { kind: "balance", currency: info.currency || "CNY", amount: Number(info.total_balance || 0), detail: `Granted ${info.granted_balance ?? 0} + Topped ${info.topped_up_balance ?? 0}` };
    }
    if (id === "siliconflow") {
      const base = (prov.base_url || "https://api.siliconflow.cn/v1").replace(/\/+$/, "");
      const r = await fetch(`${base}/user/info`, { signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${key}` } });
      if (!r.ok) throw new Error(`SiliconFlow HTTP ${r.status}`);
      const d = (await r.json())?.data || {};
      return { kind: "balance", currency: "CNY", amount: Number(d.totalBalance || d.balance || 0), detail: `Charge ${d.chargeBalance ?? 0}` };
    }
    if (id === "moonshot") {
      const base = (prov.base_url || "https://api.moonshot.cn/v1").replace(/\/+$/, "");
      const r = await fetch(`${base}/users/me/balance`, { signal: AbortSignal.timeout(12000), headers: { Authorization: `Bearer ${key}` } });
      if (!r.ok) throw new Error(`Moonshot HTTP ${r.status}`);
      const d = (await r.json())?.data || {};
      return { kind: "balance", currency: "CNY", amount: Number(d.available_balance || 0), detail: `Voucher ${d.voucher_balance ?? 0}` };
    }
    throw new Error("Unsupported provider: " + id);
  }

  // ---- State, Exponential Backoff, Route Conversation Detector & Task Activity Watcher ----
  const pending = new Map();
  const lastAttempt = new Map();
  const failureCount = new Map();
  const resetTimers = new Map();
  let lastDetected = {};

  function getProviderOrder() {
    const cfg = readCfg();
    const valid = ALL_PROVIDERS.map(p => p.id);
    const saved = Array.isArray(cfg.providerOrder) ? cfg.providerOrder.filter(id => valid.includes(id)) : [];
    const seen = new Set(saved);
    return [...saved, ...valid.filter(id => !seen.has(id))];
  }

  function getEnabledList(detectedMap) {
    const cfg = readCfg();
    const order = getProviderOrder();
    if (Array.isArray(cfg.enabledProviders)) {
      const enabledSet = new Set(cfg.enabledProviders);
      return order.filter(id => enabledSet.has(id));
    }
    return order.filter(id => detectedMap[id]);
  }

  function snapshot() {
    const cfg = readCfg();
    const allOrder = getProviderOrder();
    const enabled = getEnabledList(lastDetected);
    const providers = {};
    for (const id of allOrder) {
      const meta = ALL_PROVIDERS.find(p => p.id === id);
      if (!meta) continue;
      const c = cache.providers[meta.id] || {};
      providers[meta.id] = {
        ...meta,
        connected: Boolean(lastDetected[meta.id]),
        enabled: enabled.includes(meta.id),
        refreshing: pending.has(meta.id),
        data: c.data || null,
        updatedAt: c.updatedAt || null,
        error: c.error || null,
      };
    }
    const defaultTracked = Array.from(
      new Set(enabled.map(providerToRadarFamily).filter(f => ["codex", "antigravity", "claude"].includes(f)))
    );
    const trackedFamiliesCustom = Array.isArray(cfg.newsTrackedFamilies);
    const trackedFamilies = trackedFamiliesCustom
      ? Array.from(new Set(cfg.newsTrackedFamilies.filter(f => VALID_NEWS_FAMILIES.includes(f))))
      : defaultTracked;

    return {
      providers,
      allOrder,
      enabledOrder: enabled,
      autoFollow: cfg.autoFollow !== false,
      refreshing: pending.size > 0,
      news: {
        enabled: cfg.enableResetRadar !== false,
        onlyEnabledProviderAlerts: cfg.onlyEnabledProviderAlerts !== false,
        showOriginalText: cfg.showOriginalText !== false,
        trackedFamilies,
        trackedFamiliesCustom,
        refreshing: Boolean(newsInFlight),
        updatedAt: newsCache.updatedAt,
        error: newsError,
        items: newsCache.items,
        recency: newsCache.recency,
        alerts: computeActiveAlerts(newsCache.items),
        sourceStatus: newsCache.sourceStatus,
        lastSeenAt: newsCache.lastSeenAt || 0,
        seenAlertKeys: newsCache.seenAlertKeys || [],
        dismissedBtnAlertKeys: newsCache.dismissedBtnAlertKeys || [],
      },
    };
  }

  function pushUpdate() {
    if (!BrowserWindow || typeof BrowserWindow.getAllWindows !== "function") return;
    const snap = snapshot();
    for (const w of BrowserWindow.getAllWindows()) {
      try {
        if (!w.isDestroyed() && w.webContents && !w.webContents.isDestroyed()) {
          w.webContents.send(UPDATE_EVENT, snap);
        }
      } catch {}
    }
  }

  function scheduleResetTimer(id) {
    if (resetTimers.has(id)) { clearTimeout(resetTimers.get(id)); resetTimers.delete(id); }
    const d = cache.providers[id]?.data;
    if (!d) return;
    const wins = d.kind === "groups" ? d.groups.flatMap(g => g.windows) : (d.windows || []);
    const now = Date.now();
    const soonest = wins.map(w => Date.parse(w.resetTime || "")).filter(ms => Number.isFinite(ms) && ms > now).sort((a, b) => a - b)[0];
    if (!soonest) return;
    const delay = Math.min(Math.max(5000, soonest - now + 4000), 12 * 3600 * 1000);
    const t = setTimeout(() => {
      resetTimers.delete(id);
      if (Date.now() >= soonest) void refreshProvider(id, 0, true);
      else scheduleResetTimer(id);
    }, delay);
    if (t.unref) t.unref();
    resetTimers.set(id, t);
  }

  function getBackoffMs(id) {
    const n = failureCount.get(id) || 0;
    if (n <= 0) return 0;
    return Math.min(300000, 30000 * Math.pow(2, n - 1));
  }

  async function refreshProvider(id, cooldownMs = 15000, manual = false) {
    if (pending.has(id)) return pending.get(id);
    if (manual) failureCount.set(id, 0);
    const prevTry = lastAttempt.get(id) || 0;
    const effectiveCooldown = manual ? 0 : Math.max(cooldownMs, getBackoffMs(id));
    if (effectiveCooldown > 0 && Date.now() - prevTry < effectiveCooldown) return;
    lastAttempt.set(id, Date.now());

    const task = (async () => {
      pushUpdate();
      try {
        const { detected, apiList } = await detectConnectedProviders();
        lastDetected = detected;
        let data;
        if (id === "codex") data = await queryCodexCli();
        else if (id === "antigravity") data = await queryAntigravityCli();
        else if (id === "claude") data = await queryClaudeOAuth();
        else data = await queryBalanceApi(id, apiList);

        failureCount.set(id, 0);
        cache.providers[id] = { data, updatedAt: new Date().toISOString(), error: null };
        persistCache();
        scheduleResetTimer(id);
      } catch (e) {
        failureCount.set(id, (failureCount.get(id) || 0) + 1);
        cache.providers[id] = {
          ...(cache.providers[id] || {}),
          error: e?.message || String(e),
        };
      } finally {
        pending.delete(id);
        pushUpdate();
      }
    })();

    pending.set(id, task);
    return task;
  }

  function classifyConvRow(r) {
    let backend = "";
    try {
      const ex = typeof r?.extra === "string" ? JSON.parse(r.extra) : (r?.extra || {});
      backend = String(ex?.backend || ex?.agent || "");
    } catch {}
    const blob = `${r?.type || ""} ${backend} ${r?.model || ""}`.toLowerCase();
    if (blob.includes("antigravity") || blob.includes("agy")) return "antigravity";
    if (blob.includes("codex")) return "codex";
    if (blob.includes("claude")) return "claude";
    if (blob.includes("openrouter")) return "openrouter";
    if (blob.includes("deepseek")) return "deepseek";
    if (blob.includes("siliconflow")) return "siliconflow";
    if (blob.includes("moonshot")) return "moonshot";
    return null;
  }

  function detectConversationProvider(convId) {
    if (!convId || !fs.existsSync(dbPath)) return null;
    try {
      const { DatabaseSync } = require("node:sqlite");
      const db = new DatabaseSync(dbPath, { open: true, readOnly: true });
      try {
        const row = db.prepare("SELECT type, model, extra FROM conversations WHERE id = ? LIMIT 1").get(String(convId));
        return row ? classifyConvRow(row) : null;
      } finally {
        db.close();
      }
    } catch {
      return null;
    }
  }

  function readConversationWatermarks() {
    if (!fs.existsSync(dbPath)) return null;
    try {
      const { DatabaseSync } = require("node:sqlite");
      const db = new DatabaseSync(dbPath, { open: true, readOnly: true });
      try {
        const cols = new Set(db.prepare("PRAGMA table_info(conversations)").all().map(c => c.name));
        const tsCol = cols.has("updated_at") ? "updated_at" : cols.has("modifyTime") ? "modifyTime" : "rowid";
        const rows = db
          .prepare(`SELECT type, model, extra, ${tsCol} AS lastMod FROM conversations ORDER BY ${tsCol} DESC LIMIT 40`)
          .all();
        const marks = {};
        for (const r of rows) {
          const id = classifyConvRow(r);
          if (id) marks[id] = Math.max(marks[id] || 0, Number(r.lastMod) || 0);
        }
        return marks;
      } finally {
        db.close();
      }
    } catch {
      return null;
    }
  }

  let lastStatSig = "";
  let debounceTimer = null;
  function getDbStatSig() {
    let s = "";
    for (const p of [dbPath, dbPath + "-wal"]) {
      try { const st = fs.statSync(p); s += `${st.size}:${Math.floor(st.mtimeMs)}|`; } catch { s += "0|"; }
    }
    return s;
  }

  function checkTaskActivity() {
    if (!readCfg().taskTriggeredRefresh) return;
    const sig = getDbStatSig();
    if (sig === lastStatSig) return;
    lastStatSig = sig;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const marks = readConversationWatermarks();
      if (!marks) return;
      const enabled = new Set(getEnabledList(lastDetected));
      let changed = false;
      for (const [id, nextTs] of Object.entries(marks)) {
        const prevTs = Number(cache.watermarks[id]) || 0;
        if (nextTs > prevTs) {
          cache.watermarks[id] = nextTs;
          changed = true;
          if (prevTs > 0 && enabled.has(id)) void refreshProvider(id, 15000, false);
        }
      }
      if (changed) persistCache();
    }, 2500);
    if (debounceTimer.unref) debounceTimer.unref();
  }

  function startWatchers() {
    void detectConnectedProviders().then(({ detected }) => {
      lastDetected = detected;
      const enabled = getEnabledList(detected);
      for (const id of enabled) {
        const ts = Date.parse(cache.providers[id]?.updatedAt || "");
        if (!Number.isFinite(ts) || Date.now() - ts > 5 * 60 * 1000) void refreshProvider(id, 0, false);
        else scheduleResetTimer(id);
      }
      pushUpdate();
    });

    const initMarks = readConversationWatermarks();
    if (initMarks) {
      for (const [id, ts] of Object.entries(initMarks)) {
        cache.watermarks[id] = Math.max(Number(cache.watermarks[id]) || 0, ts);
      }
      lastStatSig = getDbStatSig();
    }
    const poll = setInterval(checkTaskActivity, 3000);
    if (poll.unref) poll.unref();

    const newsBoot = setTimeout(() => {
      if (readCfg().enableResetRadar !== false) void refreshNews(false).catch(() => {});
    }, 4000);
    if (newsBoot.unref) newsBoot.unref();

    const newsPoll = setInterval(() => {
      if (readCfg().enableResetRadar !== false) void refreshNews(false).catch(() => {});
    }, NEWS_POLL_INTERVAL_MS);
    if (newsPoll.unref) newsPoll.unref();
  }

  if (ipcMain) {
    try { ipcMain.removeHandler(CHANNEL); } catch {}
    ipcMain.handle(CHANNEL, async (event, action, arg) => {
      if (!isTrustedSender(event)) throw new Error("UNTRUSTED_ORIGIN");
      if (action === "read") {
        if (typeof arg === "string" && arg.trim()) {
          const nextLang = normalizeQuotaLang(arg);
          if (nextLang !== currentLang) currentLang = nextLang;
        }
        return snapshot();
      }
      if (action === "set-lang") {
        const nextLang = normalizeQuotaLang(String(arg || ""));
        if (nextLang !== currentLang) {
          currentLang = nextLang;
          try { writeCfg({ lang: nextLang }); } catch {}
        }
        return { ok: true, lang: currentLang };
      }
      if (action === "refresh") {
        const { detected } = await detectConnectedProviders();
        lastDetected = detected;
        const targets = arg && arg !== "all" ? [String(arg)] : getEnabledList(detected);
        await Promise.allSettled(targets.map(id => refreshProvider(id, 0, true)));
        return snapshot();
      }
      if (action === "refresh-family") {
        const fam = providerToRadarFamily(arg);
        const { detected } = await detectConnectedProviders();
        lastDetected = detected;
        const enabled = getEnabledList(detected);
        const targets = enabled.filter(id => providerToRadarFamily(id) === fam);
        if (targets.length > 0) {
          await Promise.allSettled(targets.map(id => refreshProvider(id, 0, true)));
        }
        return snapshot();
      }
      if (action === "refresh-news") {
        return refreshNews(true);
      }
      if (action === "dismiss-btn-alert") {
        const currentAlerts = computeActiveAlerts(newsCache.items);
        const dismissed = new Set(newsCache.dismissedBtnAlertKeys || []);
        const notified = new Set(newsCache.notifiedAlertKeys || []);
        for (const a of currentAlerts) {
          if (a?.alertKey) {
            dismissed.add(a.alertKey);
            notified.add(a.alertKey);
          }
        }
        newsCache.dismissedBtnAlertKeys = Array.from(dismissed).slice(-120);
        newsCache.notifiedAlertKeys = Array.from(notified).slice(-120);
        persistNewsCache();
        pushUpdate();
        return snapshot();
      }
      if (action === "mark-news-seen") {
        const currentAlerts = computeActiveAlerts(newsCache.items);
        const seen = new Set(newsCache.seenAlertKeys || []);
        const dismissed = new Set(newsCache.dismissedBtnAlertKeys || []);
        const notified = new Set(newsCache.notifiedAlertKeys || []);
        for (const a of currentAlerts) {
          if (a?.alertKey) {
            seen.add(a.alertKey);
            dismissed.add(a.alertKey);
            notified.add(a.alertKey);
          }
        }
        newsCache.seenAlertKeys = Array.from(seen).slice(-120);
        newsCache.dismissedBtnAlertKeys = Array.from(dismissed).slice(-120);
        newsCache.notifiedAlertKeys = Array.from(notified).slice(-120);
        newsCache.lastSeenAt = Date.now();
        persistNewsCache();
        pushUpdate();
        return snapshot();
      }
      if (action === "set-news-tracked") {
        const list = Array.isArray(arg)
          ? Array.from(new Set(arg.map(x => String(x || "").trim()).filter(f => VALID_NEWS_FAMILIES.includes(f))))
          : null;
        writeCfg({ newsTrackedFamilies: list });
        pushUpdate();
        return snapshot();
      }
      if (action === "open-external") {
        const rawUrl = String(arg || "").trim();
        if (!isAllowedExternalUrl(rawUrl)) return { ok: false, error: "DISALLOWED_URL" };
        try {
          if (shell && typeof shell.openExternal === "function") {
            await shell.openExternal(rawUrl);
            return { ok: true };
          }
        } catch (e) {
          return { ok: false, error: e?.message || String(e) };
        }
        return { ok: false, error: "SHELL_UNAVAILABLE" };
      }
      if (action === "set-enabled") {
        const list = Array.isArray(arg) ? arg.filter(id => ALL_PROVIDERS.some(p => p.id === id)) : [];
        writeCfg({ enabledProviders: list });
        for (const id of list) if (!cache.providers[id]?.data) void refreshProvider(id, 0, true);
        pushUpdate();
        return snapshot();
      }
      if (action === "set-order") {
        const valid = new Set(ALL_PROVIDERS.map(p => p.id));
        const rawOrder = Array.isArray(arg) ? arg : Array.isArray(arg?.order) ? arg.order : [];
        const cleanOrder = rawOrder.filter(id => valid.has(id));
        for (const p of ALL_PROVIDERS) if (!cleanOrder.includes(p.id)) cleanOrder.push(p.id);
        const cfg = readCfg();
        const patch = { providerOrder: cleanOrder };
        if (Array.isArray(arg?.enabled)) {
          patch.enabledProviders = cleanOrder.filter(id => arg.enabled.includes(id));
        } else if (Array.isArray(cfg.enabledProviders)) {
          const enSet = new Set(cfg.enabledProviders);
          patch.enabledProviders = cleanOrder.filter(id => enSet.has(id));
        }
        writeCfg(patch);
        pushUpdate();
        return snapshot();
      }
      if (action === "detect-conversation") {
        return { provider: detectConversationProvider(arg) };
      }
      if (action === "latest-provider") {
        const marks = readConversationWatermarks() || {};
        const best = Object.entries(marks).sort((a, b) => b[1] - a[1])[0];
        return { provider: best ? best[0] : null };
      }
      throw new Error("Unsupported quota action");
    });
    startWatchers();
  }

  return { ALL_PROVIDERS, detectConnectedProviders, detectConversationProvider, snapshot, readCfg, writeCfg, getBackoffMs, spawnSafe, refreshNews, filterNewNotificationAlerts };
}

module.exports = function init(ctx) {
  return aionQuotaMain(ctx);
};
module.exports.aionQuotaMain = aionQuotaMain;
