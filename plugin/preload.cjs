"use strict";
// AionUI Quota Sidebar - Renderer Preload UI

const { QUOTA_DICT, normalizeQuotaLang } = require("./i18n.cjs");

function selectSummaryWindows(providerId, data) {
  if (!data) return { allWins: [], summaryWins: [] };
  const allWins = data.kind === "groups"
    ? (data.groups || []).flatMap(g => (g.windows || []).map(w => ({ ...w, groupName: g.name })))
    : (data.windows || []);
  if (providerId === "antigravity" && data.kind === "groups") {
    const geminiWins = allWins.filter(w => /gemini/i.test(w.groupName || ""));
    if (geminiWins.length > 0) return { allWins, summaryWins: geminiWins };
  }
  return { allWins, summaryWins: allWins };
}

function initQuotaPreload(host) {
  if (typeof window === "undefined" || window.top !== window) return;
  if (window.__aionQuotaOssMounted) return;
  window.__aionQuotaOssMounted = true;

  const ipc = host?.ipc || require("electron").ipcRenderer;
  const CHANNEL = "aion-quota-oss:v1";
  const UPDATE_EVENT = "aion-quota-oss:update";

  function detectLang() {
    if (host?.getLang) return normalizeQuotaLang(host.getLang());
    try {
      const s = localStorage.getItem("i18nextLng");
      if (s && s.trim()) return normalizeQuotaLang(s);
    } catch {}
    return normalizeQuotaLang(navigator.language || "en-US");
  }

  let lang = detectLang();
  const t = k => (QUOTA_DICT[lang] || QUOTA_DICT["en-US"])[k] || QUOTA_DICT["en-US"][k] || k;
  const isZh = () => lang === "zh-TW" || lang === "zh-CN";

  const ICON_GAUGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 14l4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>';
  const ICON_REFRESH = '<svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
  const ICON_GEAR = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  const ICON_GRIP = '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.2"/><circle cx="10.5" cy="3.5" r="1.2"/><circle cx="5.5" cy="8" r="1.2"/><circle cx="10.5" cy="8" r="1.2"/><circle cx="5.5" cy="12.5" r="1.2"/><circle cx="10.5" cy="12.5" r="1.2"/></svg>';

  let snap = null;
  let activeId = null;          // active tab id (provider id or external tab id)
  let lastProviderId = null;    // last selected provider id for bottom-left sidebar summary
  let isOpen = false;
  let showSettings = false;
  let isHovering = false;
  let hoverTimer = null;
  let lastViewKey = "";
  let lastTabsSig = "";
  let lastRouteKey = "__INIT__";
  let draggingId = null;
  const FIXED_EXT_HEIGHT = 368;

  let root = null, btn = null, summaryEl = null, labelEl = null, panel = null, tooltip = null;
  let headTitleEl = null, headUpdEl = null, refBtnEl = null, gearBtnEl = null, tabsBarEl = null, stageEl = null, sliderEl = null, settingsOverlayEl = null;
  const extTabs = [];

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function shortWinTag(key) {
    const k = String(key || "").toLowerCase();
    if (k === "5h" || k.includes("5h")) return "5h";
    if (k === "weekly" || k.includes("week")) return lang === "zh-TW" ? "週" : lang === "zh-CN" ? "周" : "W";
    return key || "";
  }

  function shortProvLabel(p) {
    if (!p) return "";
    if (p.id === "antigravity") return "AGY";
    return p.label || p.id;
  }

  function classifyReset(iso) {
    if (!iso) return null;
    const d = new Date(iso);
    const ms = d.getTime();
    if (!Number.isFinite(ms) || ms < Date.UTC(2020, 0, 1)) return null;
    const now = new Date();
    const diffMs = ms - now.getTime();
    const isToday =
      diffMs > 0 &&
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hhmm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    const full = `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")} ${hhmm}`;
    let rel = "";
    if (diffMs > 0) {
      const mins = Math.max(1, Math.round(diffMs / 60000));
      const days = Math.floor(mins / 1440);
      const h = Math.floor((mins % 1440) / 60);
      const m = mins % 60;
      if (days > 0) rel = h > 0 ? `${days}d ${h}h` : `${days}d`;
      else if (h > 0) rel = m > 0 ? `${h}h ${m}m` : `${h}h`;
      else rel = `${m}m`;
    }
    return { isToday, hhmm, full, rel, ms };
  }

  function fmtRelativeUpdate(iso) {
    const ms = Date.parse(iso || "");
    if (!Number.isFinite(ms)) return "—";
    const sec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (sec < 15) return isZh() ? "剛剛更新" : "Just now";
    if (sec < 60) return isZh() ? `${sec} 秒前` : `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return isZh() ? `${min} 分鐘前` : `${min}m ago`;
    return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function summarizeProvider(p) {
    if (!p || !p.data) return { text: p?.refreshing ? t("refreshing") : t("pending"), level: "idle", lines: [] };
    const d = p.data;
    const pShort = shortProvLabel(p);
    if (d.kind === "balance") {
      const txt = `${pShort} ${d.currency} ${Number(d.amount || 0).toFixed(2)}`;
      return { text: txt, level: d.amount <= 1 ? "med" : "ok", lines: [{ label: t("balance"), val: `${d.currency} ${Number(d.amount || 0).toFixed(4)}`, reset: null }] };
    }
    const { allWins, summaryWins } = selectSummaryWindows(p.id, d);
    if (!allWins.length) return { text: pShort, level: "idle", lines: [] };

    const minW = summaryWins.reduce((best, w) => {
      if (w.remainingPct < best.remainingPct) return w;
      if (w.remainingPct === best.remainingPct && w.key === "5h" && best.key !== "5h") return w;
      return best;
    }, summaryWins[0]);

    const pct = Number(minW.remainingPct || 0);
    const level = pct < 10 ? "low" : pct < 25 ? "med" : "ok";
    const wTag = shortWinTag(minW.key);
    const pctStr = pct === Math.floor(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
    const text = `${pShort} ${pctStr}${wTag ? ` · ${wTag}` : ""}`;

    const lines = allWins.slice(0, 6).map(w => {
      const gPrefix = w.groupName ? (/gemini/i.test(w.groupName) ? "Gemini " : /claude|gpt/i.test(w.groupName) ? "Claude/GPT " : w.groupName + " ") : "";
      const wLbl = w.key === "5h" ? t("win5h") : w.key === "weekly" ? t("winWeekly") : w.key;
      const r = classifyReset(w.resetTime);
      return { label: `${gPrefix}${wLbl}`, val: `${Number(w.remainingPct || 0).toFixed(0)}%`, lvl: w.remainingPct < 10 ? "low" : w.remainingPct < 25 ? "med" : "ok", reset: r };
    });
    return { text, level, lines };
  }

  function injectStyles() {
    if (document.getElementById("aqo-style")) return;
    const st = document.createElement("style");
    st.id = "aqo-style";
    st.textContent = `
      #aqo-root{font-family:inherit;font-size:14px;padding:0;color:var(--color-text-1,#1d2129)}
      #aqo-btn{display:flex;align-items:center;gap:8px;border:0;border-radius:8px;padding:0 8px 0 10px;width:100%;height:34px;min-height:34px;box-sizing:border-box;cursor:pointer;background:transparent;color:inherit;text-align:left;font-family:inherit;font-size:14px;font-weight:500;line-height:24px;transition:background .14s ease}
      #aqo-btn:hover,#aqo-btn[aria-expanded="true"]{background:var(--color-fill-3,#e5e6eb)}
      #aqo-btn.aqo-compact{justify-content:center;padding:0}
      #aqo-btn.aqo-compact .aqo-lbl,#aqo-btn.aqo-compact .aqo-sum{display:none}
      #aqo-btn .aqo-ic{display:flex;align-items:center;justify-content:center;width:22px;height:22px;flex-shrink:0;color:var(--color-text-2,#4e5969)}
      #aqo-btn .aqo-ic svg{display:block;width:16px;height:16px}
      .aqo-lbl{white-space:nowrap;flex-shrink:0}
      .aqo-sum{margin-inline-start:auto;min-width:0;display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--color-text-2,#5c6470);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .aqo-sum[data-lvl="med"]{color:#a16207;font-weight:600}
      .aqo-sum[data-lvl="low"]{color:#c84b4b;font-weight:600}
      .aqo-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0;display:none}
      .aqo-sum[data-lvl="med"] .aqo-dot{display:inline-block;background:#c2842c}
      .aqo-sum[data-lvl="low"] .aqo-dot{display:inline-block;background:#c84b4b}

      #aqo-tip{position:fixed;z-index:10010;pointer-events:none;min-width:236px;max-width:320px;background:var(--color-bg-2,#fff);color:var(--color-text-1,#1d2129);border:1px solid var(--color-border-2,#e5e6eb);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.13);padding:10px 12px;font-family:inherit;font-size:12px;opacity:0;transform:translateY(4px);transition:opacity .14s ease,transform .14s ease;display:none}
      #aqo-tip.show{display:block;opacity:1;transform:translateY(0)}
      .aqo-tip-hd{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:12px;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid var(--color-border-2,#eaecf0)}
      .aqo-tip-hd span:last-child{font-weight:400;font-size:11px;color:var(--color-text-3,#86909c)}
      .aqo-tip-r{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2.5px 0;font-variant-numeric:tabular-nums}
      .aqo-tip-r .v{font-weight:600}
      .aqo-tip-r .v[data-lvl="med"]{color:#a16207}
      .aqo-tip-r .v[data-lvl="low"]{color:#c84b4b}
      .aqo-tip-r .t{font-size:11px;color:var(--color-text-3,#86909c)}
      .aqo-tip-r .t.today{color:#357468;font-weight:600}
      body[arco-theme="dark"] .aqo-tip-r .t.today{color:#5ec4b0}

      #aqo-panel{position:fixed;z-index:9999;width:360px;max-width:calc(100vw - 24px);overflow:hidden;background:var(--bg-base,#fff);color:var(--color-text-1,#1d2129);border:1px solid var(--color-border-2,#e5e6eb);border-radius:12px;box-shadow:0 14px 36px rgba(15,23,42,.13);padding:0;font-family:inherit;font-size:13px;opacity:0;transform:translateY(8px) scale(.985);pointer-events:none;visibility:hidden;transition:opacity .16s cubic-bezier(.22,1,.36,1),transform .16s cubic-bezier(.22,1,.36,1),visibility .16s;overscroll-behavior:contain}
      body[arco-theme="dark"] #aqo-panel,[data-theme="dark"] #aqo-panel{background:var(--bg-2,#22242a)}
      #aqo-panel.open{opacity:1;transform:translateY(0) scale(1);pointer-events:auto;visibility:visible}
      .aqo-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px 10px;border-bottom:1px solid var(--color-border-2,#edf0f3);background:inherit;z-index:3}
      .aqo-head-l{display:flex;align-items:center;gap:8px;min-width:0}
      .aqo-title{font-size:13.5px;font-weight:600;letter-spacing:-.01em}
      .aqo-upd{font-size:11px;color:var(--color-text-3,#86909c);font-variant-numeric:tabular-nums}
      .aqo-acts{display:flex;align-items:center;gap:5px}
      .aqo-ibtn{width:27px;height:27px;border-radius:7px;border:1px solid var(--color-border-2,#e5e7eb);background:transparent;color:var(--color-text-2,#5c6470);cursor:pointer;display:grid;place-items:center;padding:0;transition:background .14s,color .14s,border-color .14s}
      .aqo-ibtn:hover{background:var(--color-fill-2,#f2f3f5);color:var(--color-text-1,#1d2129)}
      .aqo-ibtn.active{background:#3f4a59;color:#fff;border-color:#3f4a59}
      .aqo-ibtn.spin svg{animation:aqoSpin .8s linear infinite}
      @keyframes aqoSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}

      .aqo-tabs-wrap{padding:10px 14px 8px}
      .aqo-tabs{display:flex;gap:3px;padding:3px;border-radius:9px;background:var(--color-fill-2,#f1f3f6)}
      .aqo-tabs.hidden{display:none}
      .aqo-tab{flex:1;min-width:0;height:27px;padding:0 8px;border-radius:6.5px;border:0;background:transparent;color:var(--color-text-2,#5c6470);font-family:inherit;font-size:12px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap;transition:background .18s ease,color .18s ease,box-shadow .18s ease}
      .aqo-tab:hover{color:var(--color-text-1,#1d2129)}
      .aqo-tab.active{background:var(--bg-base,#fff);color:var(--color-text-1,#1d2129);font-weight:600;box-shadow:0 1px 3px rgba(15,23,42,.08)}
      body[arco-theme="dark"] .aqo-tab.active,[data-theme="dark"] .aqo-tab.active{background:var(--bg-3,#333)}
      .aqo-tab-dot{width:6px;height:6px;border-radius:50%;background:#c2842c;flex-shrink:0}

      .aqo-stage{position:relative;overflow:hidden;transition:height .24s cubic-bezier(.22,1,.36,1)}
      .aqo-slider{display:flex;align-items:flex-start;width:100%;will-change:transform;transition:transform .26s cubic-bezier(.22,1,.36,1)}
      .aqo-slide{flex:0 0 100%;width:100%;padding:4px 14px 12px;box-sizing:border-box}
      .aqo-slide[data-kind="ext"]{overflow-y:auto}
      .aqo-slide-inner{display:flex;flex-direction:column}
      .aqo-settings-layer{position:absolute;inset:0;background:var(--bg-base,#fff);padding:10px 14px 12px;overflow-y:auto;box-sizing:border-box;transform:translateX(100%);opacity:0;pointer-events:none;transition:transform .24s cubic-bezier(.22,1,.36,1),opacity .2s ease}
      body[arco-theme="dark"] .aqo-settings-layer,[data-theme="dark"] .aqo-settings-layer{background:var(--bg-2,#22242a)}
      .aqo-settings-layer.open{transform:translateX(0);opacity:1;pointer-events:auto}

      .aqo-grp-sec{padding-top:11px;margin-top:11px;border-top:1px solid var(--color-border-2,#edf0f3)}
      .aqo-grp-sec:first-child{padding-top:0;margin-top:0;border-top:0}
      .aqo-grp{font-size:11.5px;font-weight:600;color:var(--color-text-2,#5c6470);letter-spacing:.01em;margin-bottom:8px}
      .aqo-row{margin-bottom:12px}
      .aqo-row:last-child{margin-bottom:0}
      .aqo-line{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:5px;font-variant-numeric:tabular-nums}
      .aqo-wlbl{font-size:12.5px;font-weight:500;color:var(--color-text-1,#1d2129)}
      .aqo-wpct{font-size:12.5px;font-weight:600;color:var(--color-text-1,#334155)}
      body[arco-theme="dark"] .aqo-wpct{color:#e2e8f0}
      .aqo-wpct[data-lvl="med"]{color:#a16207}
      .aqo-wpct[data-lvl="low"]{color:#c84b4b}
      .aqo-track{height:4px;border-radius:99px;background:var(--color-fill-2,#eceff3);overflow:hidden}
      .aqo-bar{height:100%;border-radius:99px;background:#2f9e6f;transition:width .26s cubic-bezier(.22,1,.36,1)}
      body[arco-theme="dark"] .aqo-bar{background:#3fb984}
      .aqo-bar[data-lvl="med"]{background:#c2842c}
      .aqo-bar[data-lvl="low"]{background:#c84b4b}
      .aqo-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:5px;font-size:11px;color:var(--color-text-3,#86909c);font-variant-numeric:tabular-nums}
      .aqo-today{display:inline-flex;align-items:center;gap:5px;padding:1px 6px;border-radius:5px;font-size:11px;font-weight:500;color:#2f6f62;background:rgba(47,111,98,.09)}
      .aqo-today-dot{width:4.5px;height:4.5px;border-radius:50%;background:currentColor;flex-shrink:0}
      .aqo-rel{font-size:11px;color:var(--color-text-3,#86909c);white-space:nowrap}
      .aqo-rel.today{color:#2f6f62;font-weight:500}
      body[arco-theme="dark"] .aqo-today{color:#6cc5b3;background:rgba(108,197,179,.13)}
      body[arco-theme="dark"] .aqo-rel.today{color:#6cc5b3}

      .aqo-note{font-size:11.5px;color:var(--color-text-3,#86909c);line-height:1.5}
      .aqo-set-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}
      .aqo-back{border:0;background:transparent;color:var(--color-text-2,#4e5969);font:inherit;font-size:12px;font-weight:500;cursor:pointer;padding:2px 6px;border-radius:6px;margin-inline-start:-6px}
      .aqo-back:hover{background:var(--color-fill-2,#f2f3f5);color:var(--color-text-1,#1d2129)}
      .aqo-plist{display:flex;flex-direction:column;gap:6px;margin-top:8px}
      .aqo-pitem{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:9px;background:var(--color-fill-1,#f8f9fb);border:1px solid var(--color-border-2,#edf0f3);font-size:12.5px;cursor:grab;user-select:none;transition:background .12s,border-color .12s,opacity .12s}
      body[arco-theme="dark"] .aqo-pitem{background:rgba(255,255,255,.03)}
      .aqo-pitem:hover{border-color:var(--color-border-3,#d0d5dd)}
      .aqo-pitem.dragging{opacity:.42;cursor:grabbing}
      .aqo-pitem.drag-over{border-top:2px solid #3f4a59}
      .aqo-pitem.drag-over-b{border-bottom:2px solid #3f4a59}
      .aqo-pitem-l{display:flex;align-items:center;gap:7px;min-width:0}
      .aqo-grip{color:var(--color-text-3,#9aa2af);display:grid;place-items:center;flex-shrink:0}
      .aqo-pitem-r{display:flex;align-items:center;gap:8px;flex-shrink:0}
      .aqo-tag{font-size:10.5px;padding:1px 6px;border-radius:4px;background:var(--color-fill-2,#eceff3);color:var(--color-text-3,#86909c)}
      .aqo-tag.on{color:#357468;background:rgba(53,116,104,.11)}
      .aqo-sw{width:32px;height:18px;border-radius:99px;background:var(--color-border-3,#cbd5e1);border:0;position:relative;cursor:pointer;transition:background .16s ease;flex-shrink:0;padding:0}
      .aqo-sw::after{content:"";width:14px;height:14px;border-radius:50%;background:#fff;position:absolute;top:2px;left:2px;transition:transform .16s ease;box-shadow:0 1px 2px rgba(0,0,0,.15)}
      .aqo-sw.on{background:#3f4a59}
      .aqo-sw.on::after{transform:translateX(14px)}
      .aqo-foot{margin-top:12px;padding-top:9px;border-top:1px solid var(--color-border-2,#edf0f3);display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--color-text-3,#86909c)}
    `;
    document.head.appendChild(st);
  }

  function getRouteKey() {
    return `${location.pathname || ""}#${location.hash || ""}`;
  }

  function getRouteConvId() {
    const m = ((location.hash || "") + " " + (location.pathname || "")).match(/conversation\/([a-zA-Z0-9_-]+)/);
    return m ? m[1] : null;
  }

  async function syncActiveConversationProvider(force = false) {
    if (host && host.getSetting("aionui-quota-sidebar", "autoFollow", true) === false) return;
    if (snap && snap.autoFollow === false) return;
    const routeKey = getRouteKey();
    if (!force && routeKey === lastRouteKey) return;
    lastRouteKey = routeKey;
    // Never hijack the tab the user is actively inspecting while the popup is open
    if (isOpen) return;
    const convId = getRouteConvId();
    try {
      const res = convId
        ? await ipc.invoke(CHANNEL, "detect-conversation", convId)
        : await ipc.invoke(CHANNEL, "latest-provider");
      if (!isOpen && res?.provider && snap?.enabledOrder?.includes(res.provider) && activeId !== res.provider) {
        activeId = res.provider;
        lastProviderId = res.provider;
        render();
      }
    } catch {}
  }

  function updateCompactState() {
    if (!btn) return;
    const sider = btn.closest(".layout-sider, aside");
    const compact = Boolean(sider && sider.getBoundingClientRect().width < 110);
    btn.classList.toggle("aqo-compact", compact);
  }

  function positionFloating(el, widthPx) {
    if (!el || !btn) return;
    const r = btn.getBoundingClientRect();
    const isRtl = lang === "fa-IR";
    const w = Math.min(widthPx, window.innerWidth - 24);
    const left = isRtl
      ? Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12))
      : Math.max(12, Math.min(r.left, window.innerWidth - w - 12));
    el.style.left = left + "px";
    el.style.bottom = Math.max(12, window.innerHeight - r.top + 8) + "px";
  }

  function showTooltip(summaryProv, sum) {
    if (!tooltip || isOpen || !summaryProv || !sum.lines.length) return;
    tooltip.innerHTML = `
      <div class="aqo-tip-hd">
        <span>${esc(summaryProv.label)}</span>
        <span>${esc(fmtRelativeUpdate(summaryProv.updatedAt))}</span>
      </div>
      ${sum.lines.map(l => {
        const tStr = l.reset
          ? (l.reset.isToday ? `${t("todayReset")} ${l.reset.hhmm}` : l.reset.full)
          : "";
        return `<div class="aqo-tip-r">
          <span>${esc(l.label)}</span>
          <span style="display:inline-flex;align-items:center;gap:7px">
            ${tStr ? `<span class="t ${l.reset?.isToday ? "today" : ""}">${esc(tStr)}</span>` : ""}
            <span class="v" data-lvl="${l.lvl || "ok"}">${esc(l.val)}</span>
          </span>
        </div>`;
      }).join("")}
    `;
    positionFloating(tooltip, 300);
    tooltip.classList.add("show");
  }

  function hideTooltip() {
    clearTimeout(hoverTimer);
    tooltip?.classList.remove("show");
  }

  function renderWindows(wins) {
    return wins.map(w => {
      const lbl = w.key === "5h" ? t("win5h") : w.key === "weekly" ? t("winWeekly") : w.key;
      const pct = Number(w.remainingPct || 0);
      const lvl = pct < 10 ? "low" : pct < 25 ? "med" : "ok";
      const pctDisplay = pct === Math.floor(pct) ? `${pct}%` : `${pct.toFixed(1)}%`;
      const rInfo = classifyReset(w.resetTime);
      let metaHtml = "";
      if (rInfo && rInfo.isToday) {
        const leftBadge = `<span class="aqo-today"><span class="aqo-today-dot"></span><span>${esc(t("todayReset"))} ${esc(rInfo.hhmm)}</span></span>`;
        const rightRel = rInfo.rel ? `<span class="aqo-rel today">${isZh() ? "剩 " : "in "}${esc(rInfo.rel)}</span>` : "";
        metaHtml = `<div class="aqo-meta">${leftBadge}${rightRel}</div>`;
      } else if (rInfo) {
        const rightRel = rInfo.rel ? `<span class="aqo-rel">${isZh() ? "剩 " : "in "}${esc(rInfo.rel)}</span>` : "";
        metaHtml = `<div class="aqo-meta"><span>${esc(t("resetPrefix"))} ${esc(rInfo.full)}</span>${rightRel}</div>`;
      } else {
        const fallback = pct >= 99.9 ? t("unusedNote") : t("resetUnknown");
        metaHtml = `<div class="aqo-meta"><span>${esc(fallback)}</span></div>`;
      }
      return `<div class="aqo-row">
        <div class="aqo-line"><span class="aqo-wlbl">${esc(lbl)}</span><span class="aqo-wpct" data-lvl="${lvl}">${esc(pctDisplay)}</span></div>
        <div class="aqo-track"><div class="aqo-bar" data-lvl="${lvl}" style="width:${pct}%"></div></div>
        ${metaHtml}
      </div>`;
    }).join("");
  }

  function ensurePanelShell() {
    if (!panel || headTitleEl) return;
    panel.innerHTML = `
      <div class="aqo-head">
        <div class="aqo-head-l">
          <span class="aqo-title" id="aqo-h-title"></span>
          <span class="aqo-upd" id="aqo-h-upd"></span>
        </div>
        <div class="aqo-acts">
          <button id="aqo-ref" class="aqo-ibtn" type="button">${ICON_REFRESH}</button>
          <button id="aqo-gear" class="aqo-ibtn" type="button">${ICON_GEAR}</button>
        </div>
      </div>
      <div class="aqo-tabs-wrap" id="aqo-tabs-wrap"><div class="aqo-tabs" id="aqo-tabs"></div></div>
      <div class="aqo-stage" id="aqo-stage">
        <div class="aqo-slider" id="aqo-slider"></div>
        <div class="aqo-settings-layer" id="aqo-settings"></div>
      </div>
    `;
    headTitleEl = panel.querySelector("#aqo-h-title");
    headUpdEl = panel.querySelector("#aqo-h-upd");
    refBtnEl = panel.querySelector("#aqo-ref");
    gearBtnEl = panel.querySelector("#aqo-gear");
    tabsBarEl = panel.querySelector("#aqo-tabs");
    stageEl = panel.querySelector("#aqo-stage");
    sliderEl = panel.querySelector("#aqo-slider");
    settingsOverlayEl = panel.querySelector("#aqo-settings");

    refBtnEl.addEventListener("click", e => {
      e.stopPropagation();
      const activeExt = extTabs.find(x => x.id === activeId);
      if (!showSettings && activeExt && typeof activeExt.onRefresh === "function") {
        void Promise.resolve(activeExt.onRefresh()).then(() => render()).catch(() => {});
        return;
      }
      const target = !showSettings && activeId && !activeExt ? activeId : "all";
      void ipc.invoke(CHANNEL, "refresh", target).then(s => { snap = s; render(); }).catch(() => {});
    });
    gearBtnEl.addEventListener("click", e => {
      e.stopPropagation();
      showSettings = !showSettings;
      render();
    });
    // Single permanent delegated listener on tabsBarEl — never destroyed on re-render!
    tabsBarEl.addEventListener("click", e => {
      e.stopPropagation();
      const tabBtn = e.target && e.target.closest ? e.target.closest("[data-tab]") : null;
      if (!tabBtn) return;
      const nextId = tabBtn.dataset.tab;
      if (!nextId || activeId === nextId) return;
      activeId = nextId;
      showSettings = false;
      const hitExt = extTabs.find(x => x.id === activeId);
      if (!hitExt) lastProviderId = activeId;
      if (hitExt && typeof hitExt.onOpen === "function") {
        try { hitExt.onOpen(); } catch {}
      }
      render();
    });
  }

  function bindSettingsEvents() {
    if (!settingsOverlayEl) return;
    settingsOverlayEl.querySelector("#aqo-back")?.addEventListener("click", e => {
      e.stopPropagation();
      showSettings = false;
      render();
    });

    const listEl = settingsOverlayEl.querySelector("#aqo-plist");
    if (!listEl) return;

    const readDomOrder = () => [...listEl.querySelectorAll(".aqo-pitem")].map(el => el.dataset.pid);
    const readDomEnabled = () => [...listEl.querySelectorAll(".aqo-sw.on")].map(el => el.dataset.swPid);

    listEl.querySelectorAll(".aqo-sw").forEach(sw => {
      sw.addEventListener("click", e => {
        e.stopPropagation();
        sw.classList.toggle("on");
        const order = readDomOrder();
        const enabled = readDomEnabled();
        void ipc.invoke(CHANNEL, "set-order", { order, enabled }).then(s => { snap = s; render(); }).catch(() => {});
      });
    });

    listEl.querySelectorAll(".aqo-pitem").forEach(item => {
      item.addEventListener("dragstart", e => {
        draggingId = item.dataset.pid;
        item.classList.add("dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          try { e.dataTransfer.setData("text/plain", draggingId); } catch {}
        }
      });
      item.addEventListener("dragend", () => {
        draggingId = null;
        listEl.querySelectorAll(".aqo-pitem").forEach(x => x.classList.remove("dragging", "drag-over", "drag-over-b"));
      });
      item.addEventListener("dragover", e => {
        e.preventDefault();
        if (!draggingId || item.dataset.pid === draggingId) return;
        listEl.querySelectorAll(".aqo-pitem").forEach(x => x.classList.remove("drag-over", "drag-over-b"));
        const r = item.getBoundingClientRect();
        item.classList.add(e.clientY > r.top + r.height / 2 ? "drag-over-b" : "drag-over");
      });
      item.addEventListener("drop", e => {
        e.preventDefault();
        e.stopPropagation();
        if (!draggingId || item.dataset.pid === draggingId) return;
        const draggedEl = listEl.querySelector(`.aqo-pitem[data-pid="${draggingId}"]`);
        if (draggedEl && draggedEl !== item) {
          const r = item.getBoundingClientRect();
          const after = e.clientY > r.top + r.height / 2;
          listEl.insertBefore(draggedEl, after ? item.nextSibling : item);
          const order = readDomOrder();
          const enabled = readDomEnabled();
          if (snap) {
            snap.allOrder = order;
            snap.enabledOrder = order.filter(id => enabled.includes(id));
          }
          void ipc.invoke(CHANNEL, "set-order", { order, enabled }).then(s => { snap = s; render(); }).catch(() => {});
        }
        listEl.querySelectorAll(".aqo-pitem").forEach(x => x.classList.remove("dragging", "drag-over", "drag-over-b"));
      });
    });
  }

  function renderProviderBodyHtml(p) {
    let detailHtml = "";
    if (p?.error && !p?.data) {
      detailHtml = `<div class="aqo-note" style="color:#c84b4b">${esc(t("errPrefix"))}: ${esc(p.error)}</div>`;
    } else if (!p?.data) {
      detailHtml = `<div class="aqo-note">${esc(p?.refreshing ? t("refreshing") : t("pending"))}</div>`;
    } else if (p.data.kind === "balance") {
      detailHtml = `<div class="aqo-row">
        <div class="aqo-line"><span class="aqo-wlbl">${esc(t("balance"))}</span><span class="aqo-wpct">${esc(p.data.currency)} ${Number(p.data.amount || 0).toFixed(4)}</span></div>
        <div class="aqo-note">${esc(p.data.detail || "")}</div>
      </div>`;
    } else if (p.data.kind === "groups") {
      detailHtml = p.data.groups.map(g =>
        `<div class="aqo-grp-sec"><div class="aqo-grp">${esc(g.name)}</div>${renderWindows(g.windows)}</div>`
      ).join("");
    } else {
      detailHtml = renderWindows(p.data.windows || []);
    }
    return `<div class="aqo-slide-inner">${detailHtml}
      <div class="aqo-foot">
        <span>${esc(t("taskTriggerNote"))}</span>
        <span>${p?.refreshing ? esc(t("refreshing")) : esc(fmtRelativeUpdate(p?.updatedAt))}</span>
      </div>
    </div>`;
  }

  function getExtFixedHeight() {
    const cap = Math.max(FIXED_EXT_HEIGHT, Math.floor(window.innerHeight * 0.78));
    if (sliderEl) {
      const agySlide = sliderEl.querySelector('.aqo-slide[data-slide-id="antigravity"]');
      if (agySlide) {
        agySlide.style.maxHeight = "";
        agySlide.style.overflowY = "visible";
        const agyH = Math.ceil(agySlide.scrollHeight);
        if (agyH >= 160) return Math.min(agyH, cap);
      }
    }
    return FIXED_EXT_HEIGHT;
  }

  function syncStageHeight(immediate) {
    if (!stageEl || !sliderEl) return;
    const extH = getExtFixedHeight();
    sliderEl.querySelectorAll('.aqo-slide[data-kind="ext"]').forEach(s => {
      s.style.height = extH + "px";
    });
    let targetH = extH;
    if (!showSettings) {
      const activeSlide = sliderEl.querySelector(`.aqo-slide[data-slide-id="${CSS.escape ? CSS.escape(activeId || "") : (activeId || "")}"]`)
        || sliderEl.firstElementChild;
      if (activeSlide) {
        if (activeSlide.dataset.kind === "ext") {
          targetH = extH;
        } else {
          activeSlide.style.maxHeight = "";
          activeSlide.style.overflowY = "visible";
          const naturalH = Math.ceil(activeSlide.scrollHeight);
          const cap = Math.max(FIXED_EXT_HEIGHT, Math.floor(window.innerHeight * 0.78));
          if (naturalH > cap) {
            activeSlide.style.maxHeight = cap + "px";
            activeSlide.style.overflowY = "auto";
          }
          targetH = Math.max(120, Math.min(naturalH || 180, cap));
        }
      }
    }
    if (immediate) {
      stageEl.style.transition = "none";
      stageEl.style.height = targetH + "px";
      void stageEl.offsetHeight;
      stageEl.style.transition = "";
    } else {
      stageEl.style.height = targetH + "px";
    }
  }

  function render(immediateHeight = false) {
    lang = detectLang();
    updateCompactState();
    if (labelEl) labelEl.textContent = t("btnLabel");
    if (!snap) return;

    const enabledList = (snap.enabledOrder || []).map(id => snap.providers[id]).filter(Boolean);
    const validIds = new Set([...enabledList.map(p => p.id), ...extTabs.map(x => x.id)]);
    if (!activeId || !validIds.has(activeId)) activeId = enabledList[0]?.id || extTabs[0]?.id || null;
    if (enabledList.some(p => p.id === activeId)) lastProviderId = activeId;
    if (!lastProviderId || !enabledList.some(p => p.id === lastProviderId)) lastProviderId = enabledList[0]?.id || null;

    const summaryProv = enabledList.find(p => p.id === lastProviderId) || enabledList[0] || null;
    const sum = summaryProv ? summarizeProvider(summaryProv) : { text: t("pending"), level: "idle", lines: [] };

    if (summaryEl) {
      summaryEl.dataset.lvl = sum.level;
      summaryEl.innerHTML = `<span class="aqo-dot"></span><span>${esc(sum.text)}</span>`;
    }
    if (btn) btn.removeAttribute("title");
    if (isHovering && !isOpen) showTooltip(summaryProv, sum);

    if (!panel || !isOpen) return;
    ensurePanelShell();
    panel.dir = lang === "fa-IR" ? "rtl" : "ltr";

    const activeExt = extTabs.find(x => x.id === activeId) || null;
    const activeProv = enabledList.find(p => p.id === activeId) || null;
    const isRefBusy = activeExt
      ? Boolean(typeof activeExt.isRefreshing === "function" && activeExt.isRefreshing())
      : Boolean(snap.refreshing || activeProv?.refreshing);
    const updText = !showSettings && activeProv?.updatedAt ? fmtRelativeUpdate(activeProv.updatedAt) : "";

    headTitleEl.textContent = showSettings ? t("providersTitle") : t("panelTitle");
    headUpdEl.textContent = updText;
    refBtnEl.title = t("refresh");
    refBtnEl.classList.toggle("spin", isRefBusy);
    gearBtnEl.title = t("settingsTip");
    gearBtnEl.classList.toggle("active", showSettings);

    // One tab per enabled provider (auto-sized to its models) + any external tabs (fixed 368px)
    const tabDescriptors = [
      ...enabledList.map(p => ({ id: p.id, label: p.label, kind: "provider", prov: p, unread: false })),
      ...extTabs.map(et => ({
        id: et.id,
        label: et.label,
        kind: "ext",
        ext: et,
        unread: Boolean(typeof et.hasUnread === "function" && et.hasUnread() && activeId !== et.id),
      })),
    ];

    const tabsWrap = panel.querySelector("#aqo-tabs-wrap");
    if (tabsWrap) tabsWrap.style.display = tabDescriptors.length > 1 ? "" : "none";
    const tabsSig = tabDescriptors.map(d => `${d.id}:${d.label}:${d.unread ? 1 : 0}`).join("|");
    if (tabsSig !== lastTabsSig) {
      lastTabsSig = tabsSig;
      tabsBarEl.innerHTML = tabDescriptors
        .map(d => `<button class="aqo-tab ${d.id === activeId ? "active" : ""}" data-tab="${esc(d.id)}" type="button">${esc(d.label)}${d.unread ? '<span class="aqo-tab-dot"></span>' : ""}</button>`)
        .join("");
    } else {
      tabsBarEl.querySelectorAll("[data-tab]").forEach(el => {
        el.classList.toggle("active", el.dataset.tab === activeId);
      });
    }

    if (!tabDescriptors.length) {
      lastViewKey = "__empty__";
      sliderEl.innerHTML = `<div class="aqo-slide" data-kind="provider" data-slide-id="__empty__"><div class="aqo-note" style="padding:14px 2px">${esc(t("noActiveProviders"))}</div></div>`;
      sliderEl.style.transform = "translateX(0%)";
    } else {
      const pageIdsSig = tabDescriptors.map(d => `${d.kind}:${d.id}`).join("|");
      if (lastViewKey !== pageIdsSig) {
        lastViewKey = pageIdsSig;
        sliderEl.innerHTML = tabDescriptors
          .map(d => `<div class="aqo-slide" data-kind="${esc(d.kind)}" data-slide-id="${esc(d.id)}"></div>`)
          .join("");
      }
      for (const d of tabDescriptors) {
        const slide = sliderEl.querySelector(`.aqo-slide[data-slide-id="${d.id}"]`);
        if (!slide) continue;
        if (d.kind === "provider") {
          slide.innerHTML = renderProviderBodyHtml(d.prov);
        } else if (d.ext && typeof d.ext.render === "function") {
          try { d.ext.render(slide); } catch {}
        }
      }
      const activeIdx = Math.max(0, tabDescriptors.findIndex(d => d.id === activeId));
      const sign = lang === "fa-IR" ? 1 : -1;
      sliderEl.style.transform = `translateX(${sign * activeIdx * 100}%)`;
    }

    // Smooth slide-over Settings drawer
    if (showSettings) {
      const orderedIds = Array.isArray(snap.allOrder) ? snap.allOrder : Object.keys(snap.providers || {});
      const ordered = orderedIds.map(id => snap.providers[id]).filter(Boolean);
      const dragHint = isZh()
        ? "拖曳左側把手可自由調整頁籤顯示順序；開啟後將立即顯示該供應商。"
        : "Drag handle to reorder provider tabs; toggle switches to enable or hide.";
      settingsOverlayEl.innerHTML = `
        <div class="aqo-set-hd">
          <button id="aqo-back" class="aqo-back" type="button">← ${esc(t("panelTitle"))}</button>
        </div>
        <div class="aqo-note">${esc(dragHint)}</div>
        <div class="aqo-plist" id="aqo-plist">
          ${ordered.map(p => `
            <div class="aqo-pitem" draggable="true" data-pid="${esc(p.id)}">
              <div class="aqo-pitem-l">
                <span class="aqo-grip">${ICON_GRIP}</span>
                <span>${esc(p.label)}</span>
                ${p.experimental ? '<span class="aqo-tag">Beta</span>' : ""}
              </div>
              <div class="aqo-pitem-r">
                <span class="aqo-tag ${p.connected ? "on" : ""}">${esc(p.connected ? t("connectedTag") : t("notDetectedTag"))}</span>
                <button class="aqo-sw ${p.enabled ? "on" : ""}" data-sw-pid="${esc(p.id)}" type="button" aria-label="${esc(p.label)}"></button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      bindSettingsEvents();
    }
    settingsOverlayEl.classList.toggle("open", showSettings);
    syncStageHeight(immediateHeight);
  }

  // Generic extension slot allowing external hot-loaded plugins to register custom tabs
  window.__aionQuotaRegisterTab = (tabDef) => {
    if (!tabDef || !tabDef.id || extTabs.some(x => x.id === tabDef.id)) return;
    extTabs.push(tabDef);
    render();
  };
  window.__aionQuotaRequestRender = () => render();
  window.__aionQuotaGetSnapshot = () => snap;

  function closePanel() {
    isOpen = false;
    btn?.setAttribute("aria-expanded", "false");
    panel?.classList.remove("open");
  }

  function togglePanel() {
    hideTooltip();
    isOpen = !isOpen;
    if (btn) btn.setAttribute("aria-expanded", String(isOpen));
    if (!panel) return;
    if (isOpen) {
      showSettings = false;
      positionFloating(panel, 360);
      panel.classList.add("open");
      if (sliderEl) sliderEl.style.transition = "none";
      render(true);
      if (sliderEl) { void sliderEl.offsetWidth; sliderEl.style.transition = ""; }
      const cur = snap?.providers?.[activeId];
      const age = cur?.updatedAt ? Date.now() - Date.parse(cur.updatedAt) : Infinity;
      if (cur && (!cur.data || age > 45000)) {
        void ipc.invoke(CHANNEL, "refresh", activeId).then(s => { snap = s; render(); }).catch(() => {});
      }
    } else {
      panel.classList.remove("open");
    }
  }

  function mount() {
    injectStyles();
    const footer = document.querySelector(".sider-footer");
    if (!footer) return;
    if (!root) {
      root = document.createElement("div");
      root.id = "aqo-root";
      btn = document.createElement("button");
      btn.id = "aqo-btn";
      btn.type = "button";
      btn.setAttribute("aria-expanded", "false");
      const ic = document.createElement("span");
      ic.className = "aqo-ic";
      ic.innerHTML = ICON_GAUGE;
      labelEl = document.createElement("span");
      labelEl.className = "aqo-lbl";
      labelEl.textContent = t("btnLabel");
      summaryEl = document.createElement("span");
      summaryEl.className = "aqo-sum";
      summaryEl.textContent = t("pending");
      btn.append(ic, labelEl, summaryEl);
      btn.addEventListener("click", e => { e.stopPropagation(); togglePanel(); });
      btn.addEventListener("pointerenter", () => {
        isHovering = true;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          if (!isHovering || isOpen || !snap) return;
          const enabledList = (snap.enabledOrder || []).map(id => snap.providers[id]).filter(Boolean);
          const p = enabledList.find(x => x.id === activeId) || enabledList[0] || null;
          if (p) showTooltip(p, summarizeProvider(p));
        }, 120);
      });
      btn.addEventListener("pointerleave", () => { isHovering = false; hideTooltip(); });
      root.appendChild(btn);

      tooltip = document.createElement("div");
      tooltip.id = "aqo-tip";
      document.body.appendChild(tooltip);

      panel = document.createElement("div");
      panel.id = "aqo-panel";
      panel.addEventListener("click", e => e.stopPropagation());
      panel.addEventListener("pointerdown", e => e.stopPropagation());
      document.body.appendChild(panel);
    }
    if (root.parentElement !== footer) footer.appendChild(root);
    updateCompactState();
    if (snap) render();
  }

  document.addEventListener("pointerdown", e => {
    if (!isOpen) return;
    const path = typeof e.composedPath === "function" ? e.composedPath() : [];
    if (path.includes(panel) || path.includes(root) || root?.contains(e.target) || panel?.contains(e.target)) return;
    closePanel();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && isOpen) closePanel();
  });
  window.addEventListener("resize", () => { updateCompactState(); if (isOpen) { positionFloating(panel, 360); syncStageHeight(true); } });
  window.addEventListener("hashchange", () => void syncActiveConversationProvider());
  window.addEventListener("popstate", () => void syncActiveConversationProvider());
  window.addEventListener("storage", () => render());

  ipc.on(UPDATE_EVENT, (_ev, next) => { snap = next; render(); });

  function boot() {
    let raf = 0;
    const mo = new MutationObserver(() => {
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (!(root && root.isConnected)) mount();
          else {
            updateCompactState();
            if (detectLang() !== lang) render();
          }
          if (getRouteKey() !== lastRouteKey) void syncActiveConversationProvider();
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    mount();

    ipc.invoke(CHANNEL, "read").then(s => {
      snap = s;
      return syncActiveConversationProvider(true);
    }).then(() => render()).catch(() => {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
}

module.exports = function init(host) {
  initQuotaPreload(host);
};
module.exports.selectSummaryWindows = selectSummaryWindows;
