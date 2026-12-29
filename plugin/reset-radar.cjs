"use strict";
// Multi-source official AI quota reset radar & alert engine.
// Pure logic + injectable fetchFn (no node:fs or Electron dependency).

const SOURCE_URLS = {
  twtools: "https://codex-reset-api.twtools.cc/v1/codex-reset",
  userToday: "https://blog.user.today/tool/ai-usage-reset/",
  limitResetFeed: "https://limitreset.net/feed.xml",
};

const SOURCE_META = {
  twtools: { id: "twtools", name: "Codex Resets", url: SOURCE_URLS.twtools },
  userToday: { id: "userToday", name: "RESET / RADAR", url: SOURCE_URLS.userToday },
  limitReset: { id: "limitReset", name: "LimitReset", url: "https://limitreset.net" },
};

const ALLOWED_EXTERNAL_HOSTS = new Set([
  "x.com",
  "twitter.com",
  "threads.com",
  "twtools.cc",
  "codex-reset-api.twtools.cc",
  "limitreset.net",
  "blog.user.today",
  "support.claude.com",
  "antigravity.google",
]);

function isAllowedExternalUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || "").trim());
    if (u.protocol !== "https:") return false;
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    return ALLOWED_EXTERNAL_HOSTS.has(host);
  } catch {
    return false;
  }
}

function providerToRadarFamily(providerId) {
  const id = String(providerId || "").trim().toLowerCase();
  if (!id) return "other";
  if (id === "antigravity" || id.startsWith("antigravity_") || id === "agy" || id.startsWith("agy_")) {
    return "antigravity";
  }
  if (id === "codex" || id.startsWith("codex_")) return "codex";
  if (id === "claude" || id.startsWith("claude_")) return "claude";
  return id;
}

function mapProductName(rawName) {
  const name = String(rawName || "").trim();
  if (/codex|chatgpt/i.test(name)) return { provider: "codex", label: "Codex" };
  if (/antigravity/i.test(name)) return { provider: "antigravity", label: "Antigravity" };
  if (/claude/i.test(name)) return { provider: "claude", label: "Claude Code" };
  return { provider: "other", label: name || "Other" };
}

function extractTweetId(raw) {
  const s = String(raw || "");
  const m1 = s.match(/(?:x\.com|twitter\.com)\/[^/\s]+\/status\/(\d{15,22})/i);
  if (m1) return m1[1];
  const m2 = s.match(/external-(\d{15,22})/i);
  if (m2) return m2[1];
  if (/^\d{15,22}$/.test(s.trim())) return s.trim();
  return null;
}

function decodeXmlEntities(raw) {
  return String(raw || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : "";
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function stripTags(raw) {
  return String(raw || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function cleanText(raw) {
  return String(raw || "").replace(/\s+/g, " ").trim();
}

function safeIso(raw) {
  const ms = Date.parse(String(raw || ""));
  if (!Number.isFinite(ms) || ms < Date.UTC(2020, 0, 1)) return null;
  return new Date(ms).toISOString();
}

function toSafeUrl(raw) {
  const s = String(raw || "").trim();
  return isAllowedExternalUrl(s) ? s : null;
}

function inferUserTodayKind(text) {
  const t = cleanText(text);
  if (/banked\s+reset|reset\s+(?:card|token)s?|重置卡|重置券/i.test(t)) {
    return "banked";
  }
  const hasUpcoming = /\b(?:will\s+reset|reset\s+again\s+tomorrow|lands?\s+by|landing\s+(?:today|tomorrow)|ship\s+a\s+reset)\b|預告/i.test(t);
  const hasDone = /\b(?:done\s+now|just\s+reset|resetting\s+.*quota|we['’]ve\s+(?:given|reset)|back\s+to\s+100%|reset\s+landed|got\s+through)\b/i.test(t);
  if (hasUpcoming && !hasDone) return "upcoming";
  return "landed";
}

function compactEtaLabel(raw) {
  let s = cleanText(raw || "");
  if (!s) return "";
  s = s.replace(/^(?:台灣時間|台湾时间|台北時間|台北时间)\s*/u, "");
  s = s.replace(/^(?:預計|预计)\s*/u, "");
  s = s.replace(/(\d{1,2})月(\d{1,2})日/g, (_m, mo, da) => `${String(mo).padStart(2, "0")}/${String(da).padStart(2, "0")}`);
  return s.trim();
}

function parseTwtoolsPayload(json) {
  if (!json || typeof json !== "object") {
    return { events: [], upcomingHint: null, lastLandedDate: null, sourceUpdatedAt: null };
  }

  const actionToKind = {
    announce: "upcoming",
    confirm: "landed",
    card: "banked",
    update: "update",
  };

  // Map postId -> parent structured event state (announced / likely_completed / confirmed)
  const postEventMeta = new Map();
  const structuredEvents = [
    ...(Array.isArray(json.events) ? json.events : []),
    ...(json.current ? [json.current] : []),
    ...(json.lastLanded ? [json.lastLanded] : []),
  ];
  for (const se of structuredEvents) {
    if (!se || typeof se !== "object") continue;
    const shown = String(se.shown || se.status || "").toLowerCase();
    const isCompleted = shown === "likely_completed" || shown === "confirmed" || shown === "completed" || shown === "landed";
    const isLikely = shown === "likely_completed";
    const schedule = se.schedule && typeof se.schedule === "object"
      ? {
          from: safeIso(se.schedule.from),
          through: safeIso(se.schedule.through),
          label: compactEtaLabel(se.schedule.label || ""),
        }
      : null;
    const estimate = se.estimate && typeof se.estimate === "object"
      ? {
          from: safeIso(se.estimate.from),
          through: safeIso(se.estimate.through),
          label: compactEtaLabel(se.estimate.label || ""),
          reason: cleanText(se.estimate.reason || ""),
        }
      : null;
    const posts = Array.isArray(se.posts) ? se.posts : [];
    for (const p of posts) {
      const pid = extractTweetId(p?.url) || extractTweetId(p?.id);
      if (!pid) continue;
      const existing = postEventMeta.get(pid);
      if (!existing || (isCompleted && !existing.isCompleted) || (!existing.estimate && estimate)) {
        postEventMeta.set(pid, {
          shown,
          isCompleted,
          isLikely,
          schedule: schedule || existing?.schedule || null,
          estimate: estimate || existing?.estimate || null,
          title: cleanText(se.title || "") || existing?.title || null,
        });
      }
    }
  }

  const events = [];
  const byTweet = new Map();
  const activities = Array.isArray(json.activities) ? json.activities.slice(0, 25) : [];

  for (const a of activities) {
    if (!a || !a.id) continue;
    const publishedAt = safeIso(a.publishedAt);
    if (!publishedAt) continue;
    const url = toSafeUrl(a.url) || toSafeUrl(`https://x.com/thsottiaux/status/${String(a.id)}`);
    const tweetId = extractTweetId(url) || extractTweetId(a.id);
    const meta = tweetId ? postEventMeta.get(tweetId) : null;
    let kind = actionToKind[String(a.action || "").toLowerCase()] || "update";
    let likely = false;
    if (meta?.isCompleted && kind === "upcoming") {
      kind = "landed";
      likely = Boolean(meta.isLikely);
    }
    const ev = {
      id: tweetId ? `x:${tweetId}` : `twtools:${String(a.id)}`,
      tweetId: tweetId || null,
      provider: "codex",
      productLabel: "Codex",
      kind,
      likely,
      kindConfidence: 3, // explicit structured classification
      publishedAt,
      title: meta?.title || null,
      text: cleanText(a.text),
      translation: a.translation ? cleanText(a.translation) : null,
      url,
      author: "Tibo (@thsottiaux)",
      sources: [{ ...SOURCE_META.twtools }],
      schedule: meta?.schedule || null,
      estimate: meta?.estimate || null,
    };
    events.push(ev);
    if (tweetId) byTweet.set(tweetId, ev);
  }

  let upcomingHint = null;
  const cur = json.current;
  if (cur && typeof cur === "object" && (cur.status === "announced" || cur.shown === "announced") && cur.shown !== "likely_completed") {
    const schedule = cur.schedule && typeof cur.schedule === "object"
      ? {
          from: safeIso(cur.schedule.from),
          through: safeIso(cur.schedule.through),
          label: compactEtaLabel(cur.schedule.label || ""),
        }
      : null;
    const estimate = cur.estimate && typeof cur.estimate === "object"
      ? {
          from: safeIso(cur.estimate.from),
          through: safeIso(cur.estimate.through),
          label: compactEtaLabel(cur.estimate.label || ""),
          reason: cleanText(cur.estimate.reason || ""),
        }
      : null;
    const firstPost = Array.isArray(cur.posts) && cur.posts.length > 0 ? cur.posts[0] : null;
    const postUrl = firstPost ? (toSafeUrl(firstPost.url) || toSafeUrl(`https://x.com/thsottiaux/status/${String(firstPost.id || "")}`)) : null;
    const postTweetId = firstPost ? (extractTweetId(postUrl) || extractTweetId(firstPost.id)) : null;
    const publishedAt = safeIso(firstPost?.publishedAt || cur.createdAt || cur.updatedAt);

    upcomingHint = {
      id: postTweetId ? `x:${postTweetId}` : `twtools:${String(cur.id || "current")}`,
      tweetId: postTweetId || null,
      title: cleanText(cur.title || ""),
      schedule,
      estimate,
      publishedAt,
      text: cleanText(firstPost?.excerpt || cur.title || ""),
      translation: firstPost?.excerptZh ? cleanText(firstPost.excerptZh) : null,
      url: postUrl,
    };

    if (postTweetId && byTweet.has(postTweetId)) {
      const target = byTweet.get(postTweetId);
      target.kind = "upcoming";
      target.likely = false;
      target.kindConfidence = 3;
      if (schedule) target.schedule = schedule;
      if (estimate) target.estimate = estimate;
      if (upcomingHint.title && !target.title) target.title = upcomingHint.title;
      if (!target.translation && upcomingHint.translation) target.translation = upcomingHint.translation;
    } else if (publishedAt) {
      events.unshift({
        id: upcomingHint.id,
        tweetId: upcomingHint.tweetId,
        provider: "codex",
        productLabel: "Codex",
        kind: "upcoming",
        likely: false,
        kindConfidence: 3,
        publishedAt,
        title: upcomingHint.title || null,
        text: upcomingHint.text,
        translation: upcomingHint.translation,
        url: upcomingHint.url,
        author: "Tibo (@thsottiaux)",
        sources: [{ ...SOURCE_META.twtools }],
        schedule,
        estimate,
      });
    }
  }

  let lastLandedDate = null;
  const ll = json.lastLanded;
  if (ll && typeof ll === "object") {
    const rawDate = ll.day || ll.date || ll.confirmedAt || ll.landedAt;
    if (typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
      lastLandedDate = rawDate.slice(0, 10);
    }
  }

  return {
    events,
    upcomingHint,
    lastLandedDate,
    sourceUpdatedAt: safeIso(json.generatedAt || json.monitor?.lastVerifiedAt),
  };
}

function parseUserTodayHtml(html, nowMs = Date.now()) {
  if (typeof html !== "string" || !html) {
    return { events: [], recency: [], sourceUpdatedAt: null };
  }
  const m = html.match(/<script[^>]*id=["']ai-usage-reset-config["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return { events: [], recency: [], sourceUpdatedAt: null };

  let cfg;
  try {
    cfg = JSON.parse(m[1]);
  } catch {
    return { events: [], recency: [], sourceUpdatedAt: null };
  }

  const cal = cfg?.calendar;
  const products = Array.isArray(cal?.products) ? cal.products : [];
  const cutoffMs = nowMs - 90 * 24 * 3600 * 1000;
  const recency = [];
  const events = [];

  for (const p of products) {
    if (!p || !p.name) continue;
    const mapped = mapProductName(p.name);
    recency.push({
      provider: mapped.provider,
      name: String(p.name),
      latestDate: typeof p.latestDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.latestDate) ? p.latestDate : null,
      daysSince: Number.isFinite(Number(p.daysSince)) ? Number(p.daysSince) : null,
      totalCount: Number(p.totalCount || 0),
    });

    const byDate = p.eventsByDate && typeof p.eventsByDate === "object" ? p.eventsByDate : {};
    const dates = Object.keys(byDate)
      .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort((a, b) => (a > b ? -1 : a < b ? 1 : 0));

    let added = 0;
    for (const dateStr of dates) {
      const list = Array.isArray(byDate[dateStr]) ? byDate[dateStr] : [];
      for (const item of list) {
        if (!item) continue;
        const hhmm = typeof item.time === "string" && /^\d{1,2}:\d{2}/.test(item.time)
          ? item.time.slice(0, 5).padStart(5, "0")
          : "00:00";
        const publishedAt = safeIso(`${dateStr}T${hhmm}:00+08:00`);
        if (!publishedAt) continue;
        const pubMs = Date.parse(publishedAt);
        if (added >= 8 && pubMs < cutoffMs) continue;
        if (added >= 8) break;

        const text = cleanText(item.text || "");
        const url = toSafeUrl(item.url);
        const tweetId = extractTweetId(url);
        const kind = inferUserTodayKind(text);
        events.push({
          id: tweetId ? `x:${tweetId}` : `ut:${mapped.provider}:${dateStr}:${hhmm}:${added}`,
          tweetId: tweetId || null,
          provider: mapped.provider,
          productLabel: mapped.label,
          kind,
          kindConfidence: 1, // heuristic keyword inference
          publishedAt,
          title: null,
          text,
          translation: null,
          url,
          author: p.name ? String(p.name) : mapped.label,
          sources: [{ ...SOURCE_META.userToday }],
          schedule: null,
          estimate: null,
        });
        added += 1;
      }
      if (added >= 8) break;
    }
  }

  let sourceUpdatedAt = null;
  if (typeof cal?.updatedDate === "string" && cal.updatedDate.trim()) {
    const raw = cal.updatedDate.trim().replace(" ", "T");
    sourceUpdatedAt = safeIso(/Z|[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw}:00+08:00`) || cal.updatedDate.trim();
  }

  return { events, recency, sourceUpdatedAt };
}

function parseLimitResetAtom(xml) {
  if (typeof xml !== "string" || !xml) {
    return { events: [], sourceUpdatedAt: null };
  }
  const feedUpdatedMatch = xml.match(/<updated>([^<]+)<\/updated>/i);
  const sourceUpdatedAt = feedUpdatedMatch ? safeIso(feedUpdatedMatch[1].trim()) : null;

  const events = [];
  const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  let match;
  while ((match = entryRe.exec(xml)) !== null) {
    const block = match[1];
    const idRaw = (block.match(/<id>([\s\S]*?)<\/id>/i) || [])[1] || "";
    const titleRaw = (block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "";
    const updatedRaw = (block.match(/<updated>([\s\S]*?)<\/updated>/i) || [])[1] || "";
    const contentRaw = (block.match(/<(?:content|summary)[^>]*>([\s\S]*?)<\/(?:content|summary)>/i) || [])[1] || "";

    const viaMatch = block.match(/<link[^>]*rel=["']via["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i)
      || block.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']via["'][^>]*\/?>/i);
    const anyLinkMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);

    const entryId = decodeXmlEntities(idRaw).trim();
    const title = cleanText(decodeXmlEntities(titleRaw));
    const publishedAt = safeIso(decodeXmlEntities(updatedRaw).trim());
    if (!publishedAt) continue;

    const viaUrl = viaMatch ? toSafeUrl(decodeXmlEntities(viaMatch[1])) : null;
    const linkUrl = anyLinkMatch ? toSafeUrl(decodeXmlEntities(anyLinkMatch[1])) : null;
    const url = viaUrl || linkUrl;
    const tweetId = extractTweetId(viaUrl) || extractTweetId(entryId);
    const content = cleanText(stripTags(decodeXmlEntities(contentRaw)));

    const mapped = mapProductName(title);
    let kind = "update";
    if (/announced/i.test(title)) kind = "upcoming";
    else if (/banked/i.test(title)) kind = "banked";
    else if (/boost/i.test(title)) kind = "boost";
    else if (/limit\s+reset|reset\s*[—–-]/i.test(title)) kind = "landed";

    events.push({
      id: tweetId ? `x:${tweetId}` : `lr:${entryId || `${mapped.provider}:${publishedAt}`}`,
      tweetId: tweetId || null,
      provider: mapped.provider,
      productLabel: mapped.label,
      kind,
      kindConfidence: 2, // explicit feed title classification
      publishedAt,
      title: title || null,
      text: content || title,
      translation: null,
      url,
      author: `${mapped.label} · LimitReset`,
      sources: [{ ...SOURCE_META.limitReset }],
      schedule: null,
      estimate: null,
    });
  }

  return { events, sourceUpdatedAt };
}

function hasSecondsPrecision(iso) {
  return typeof iso === "string" && /T\d{2}:\d{2}:(?!00\.000Z)\d{2}/.test(iso);
}

function normalizeUrlForDedup(url) {
  if (!url) return "";
  return String(url).trim().replace(/^https?:\/\/(?:www\.)?/i, "").replace(/\/+$/, "").toLowerCase();
}

function makeDedupKey(ev) {
  if (ev.tweetId) return `x:${ev.tweetId}`;
  const u = normalizeUrlForDedup(ev.url);
  if (u && !u.startsWith("limitreset.net/") && !u.startsWith("blog.user.today/")) {
    return `url:${u}`;
  }
  const day = String(ev.publishedAt || "").slice(0, 10);
  const txt = cleanText(ev.text || ev.title || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "").slice(0, 40);
  return `txt:${ev.provider}:${day}:${txt}`;
}

function mergeEventPair(existing, incoming) {
  const merged = { ...existing };

  // Merge unique sources
  const seenSrc = new Set((existing.sources || []).map(s => s.id));
  const sources = [...(existing.sources || [])];
  for (const s of incoming.sources || []) {
    if (s && s.id && !seenSrc.has(s.id)) {
      seenSrc.add(s.id);
      sources.push(s);
    }
  }
  merged.sources = sources;

  // Prefer higher-confidence kind classification (twtools=3 > limitReset=2 > userToday=1)
  if ((incoming.kindConfidence || 0) > (existing.kindConfidence || 0)) {
    merged.kind = incoming.kind;
    merged.likely = Boolean(incoming.likely);
    merged.kindConfidence = incoming.kindConfidence;
  } else if (existing.likely === undefined && incoming.likely !== undefined) {
    merged.likely = Boolean(incoming.likely);
  }

  // Prefer non-truncated text
  const exTrunc = /…|\.\.\.$/.test(existing.text || "");
  const inTrunc = /…|\.\.\.$/.test(incoming.text || "");
  if ((!existing.text && incoming.text) || (exTrunc && !inTrunc && incoming.text)) {
    merged.text = incoming.text;
  } else if (!exTrunc && !inTrunc && (incoming.text || "").length > (existing.text || "").length * 1.15) {
    merged.text = incoming.text;
  }

  if (!merged.translation && incoming.translation) merged.translation = incoming.translation;
  if (!merged.title && incoming.title) merged.title = incoming.title;
  if (!merged.schedule && incoming.schedule) merged.schedule = incoming.schedule;
  if (!merged.estimate && incoming.estimate) merged.estimate = incoming.estimate;
  if (!merged.tweetId && incoming.tweetId) merged.tweetId = incoming.tweetId;

  // Prefer x.com / twitter.com URL over aggregator link
  const exIsX = /(?:x\.com|twitter\.com)/i.test(existing.url || "");
  const inIsX = /(?:x\.com|twitter\.com)/i.test(incoming.url || "");
  if (!merged.url || (!exIsX && inIsX)) merged.url = incoming.url;

  // Prefer richer author label
  if (incoming.author && (!merged.author || /LimitReset/.test(merged.author))) {
    merged.author = incoming.author;
  }

  // Prefer timestamp with seconds precision
  if (!hasSecondsPrecision(existing.publishedAt) && hasSecondsPrecision(incoming.publishedAt)) {
    merged.publishedAt = incoming.publishedAt;
  }

  // Canonical ID prefers tweetId
  if (merged.tweetId) merged.id = `x:${merged.tweetId}`;

  return merged;
}

function toLocalYmd(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dayDiffFromYmd(laterYmd, earlierYmd) {
  const a = Date.parse(`${laterYmd}T00:00:00Z`);
  const b = Date.parse(`${earlierYmd}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.round((a - b) / 86400000));
}

function mergeRadarSources({ twtools, userToday, limitReset } = {}, nowMs = Date.now()) {
  const byKey = new Map();
  const orderedInputs = [
    ...(twtools?.events || []),
    ...(limitReset?.events || []),
    ...(userToday?.events || []),
  ];

  for (const ev of orderedInputs) {
    if (!ev || !ev.publishedAt) continue;
    const key = makeDedupKey(ev);
    if (!byKey.has(key)) {
      byKey.set(key, { ...ev, sources: [...(ev.sources || [])] });
    } else {
      byKey.set(key, mergeEventPair(byKey.get(key), ev));
    }
  }

  const items = Array.from(byKey.values())
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 40)
    .map(({ kindConfidence, ...rest }) => rest);

  // Build recency list from userToday, refreshed with any newer landed event date from merged sources
  const todayYmd = toLocalYmd(nowMs);
  const recencyMap = new Map();
  for (const r of userToday?.recency || []) {
    if (!r || !r.name) continue;
    recencyMap.set(r.provider === "other" ? r.name.toLowerCase() : r.provider, { ...r });
  }

  for (const ev of items) {
    if (ev.kind !== "landed") continue;
    if (ev.provider === "other") continue;
    const evMs = Date.parse(ev.publishedAt);
    if (!Number.isFinite(evMs)) continue;
    const evYmd = toLocalYmd(evMs);
    const cur = recencyMap.get(ev.provider);
    if (!cur) {
      recencyMap.set(ev.provider, {
        provider: ev.provider,
        name: ev.productLabel,
        latestDate: evYmd,
        daysSince: dayDiffFromYmd(todayYmd, evYmd),
        totalCount: 1,
      });
    } else if (!cur.latestDate || evYmd > cur.latestDate) {
      cur.latestDate = evYmd;
      cur.daysSince = dayDiffFromYmd(todayYmd, evYmd);
    } else {
      cur.daysSince = dayDiffFromYmd(todayYmd, cur.latestDate);
    }
  }

  if (twtools?.lastLandedDate) {
    const cur = recencyMap.get("codex");
    if (cur && (!cur.latestDate || twtools.lastLandedDate > cur.latestDate)) {
      cur.latestDate = twtools.lastLandedDate;
      cur.daysSince = dayDiffFromYmd(todayYmd, twtools.lastLandedDate);
    }
  }

  // Recompute daysSince relative to local today for consistency
  for (const r of recencyMap.values()) {
    if (r.latestDate) {
      const diff = dayDiffFromYmd(todayYmd, r.latestDate);
      if (diff !== null) r.daysSince = diff;
    }
  }

  const priority = { codex: 1, antigravity: 2, claude: 3 };
  const recency = Array.from(recencyMap.values()).sort((a, b) => {
    const pa = priority[a.provider] || 9;
    const pb = priority[b.provider] || 9;
    if (pa !== pb) return pa - pb;
    return (a.daysSince ?? 9999) - (b.daysSince ?? 9999);
  });

  return { items, recency };
}

function computeActiveAlerts(items, nowMs = Date.now()) {
  if (!Array.isArray(items) || !items.length) return [];
  const todayYmd = toLocalYmd(nowMs);
  const byFamily = new Map();

  for (const ev of items) {
    if (!ev || !ev.publishedAt) continue;
    const fam = providerToRadarFamily(ev.provider);
    if (!byFamily.has(fam)) byFamily.set(fam, []);
    byFamily.get(fam).push(ev);
  }

  const alerts = [];
  for (const [fam, list] of byFamily.entries()) {
    const landed = list
      .filter(e => e.kind === "landed")
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
    const latestLanded = landed[0] || null;
    const latestLandedMs = latestLanded ? Date.parse(latestLanded.publishedAt) : 0;

    // Rule 1: upcoming (within 36h or scheduled window not expired >12h, and no newer landed > +15m)
    const upcomings = list
      .filter(e => e.kind === "upcoming")
      .filter(e => {
        const ms = Date.parse(e.publishedAt);
        if (!Number.isFinite(ms)) return false;
        const scheduleThrough = Date.parse(e.schedule?.through || e.estimate?.through || "");
        const withinAge = nowMs - ms <= 36 * 3600 * 1000 && ms <= nowMs + 6 * 3600 * 1000;
        const withinWindow = Number.isFinite(scheduleThrough) && nowMs <= scheduleThrough + 12 * 3600 * 1000;
        if (!withinAge && !withinWindow) return false;
        if (latestLandedMs > ms + 15 * 60 * 1000) return false;
        return true;
      })
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

    if (upcomings.length > 0) {
      const ev = upcomings[0];
      alerts.push({
        alertKey: `${fam}:upcoming:${ev.id}`,
        level: "upcoming",
        provider: fam,
        productLabel: ev.productLabel || fam,
        eventId: ev.id,
        publishedAt: ev.publishedAt,
        schedule: ev.schedule || null,
        estimate: ev.estimate || null,
        text: ev.text || "",
        translation: ev.translation || null,
        url: ev.url || null,
        sources: ev.sources || [],
      });
    }

    // Rule 2: landed_today (within 18h or same local calendar day)
    if (latestLanded) {
      const lMs = Date.parse(latestLanded.publishedAt);
      const isFresh = nowMs - lMs <= 18 * 3600 * 1000 || toLocalYmd(lMs) === todayYmd;
      if (isFresh && lMs <= nowMs + 6 * 3600 * 1000) {
        alerts.push({
          alertKey: `${fam}:landed:${latestLanded.id}`,
          level: "landed_today",
          likely: Boolean(latestLanded.likely),
          provider: fam,
          productLabel: latestLanded.productLabel || fam,
          eventId: latestLanded.id,
          publishedAt: latestLanded.publishedAt,
          schedule: latestLanded.schedule || null,
          estimate: latestLanded.estimate || null,
          text: latestLanded.text || "",
          translation: latestLanded.translation || null,
          url: latestLanded.url || null,
          sources: latestLanded.sources || [],
        });
      }
    }

    // Rule 3: banked (within 48h)
    const banked = list
      .filter(e => e.kind === "banked")
      .filter(e => {
        const ms = Date.parse(e.publishedAt);
        return Number.isFinite(ms) && nowMs - ms <= 48 * 3600 * 1000 && ms <= nowMs + 6 * 3600 * 1000;
      })
      .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));

    if (banked.length > 0) {
      const ev = banked[0];
      alerts.push({
        alertKey: `${fam}:banked:${ev.id}`,
        level: "banked",
        provider: fam,
        productLabel: ev.productLabel || fam,
        eventId: ev.id,
        publishedAt: ev.publishedAt,
        schedule: null,
        estimate: null,
        text: ev.text || "",
        translation: ev.translation || null,
        url: ev.url || null,
        sources: ev.sources || [],
      });
    }
  }

  const levelWeight = { upcoming: 3, landed_today: 2, banked: 1 };
  return alerts.sort((a, b) => {
    const dw = (levelWeight[b.level] || 0) - (levelWeight[a.level] || 0);
    if (dw !== 0) return dw;
    return Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
  });
}

async function fetchTextWithTimeout(fn, url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fn(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "AionUI-QuotaSidebar/1.2",
        Accept: "application/json, application/atom+xml, text/html, */*",
      },
    });
    if (!res || !res.ok) {
      throw new Error(`HTTP ${res ? res.status : "NO_RESPONSE"}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchResetRadar({ fetchFn, fallbackFetchFn, timeoutMs = 12000, nowMs = Date.now() } = {}) {
  const primary = fetchFn || (typeof globalThis.fetch === "function" ? globalThis.fetch : null);
  if (!primary) {
    return {
      ok: false,
      items: [],
      recency: [],
      alerts: [],
      sourceStatus: {
        twtools: { ok: false, error: "fetch unavailable" },
        userToday: { ok: false, error: "fetch unavailable" },
        limitReset: { ok: false, error: "fetch unavailable" },
      },
      updatedAt: new Date(nowMs).toISOString(),
    };
  }

  async function pull(url) {
    try {
      return await fetchTextWithTimeout(primary, url, timeoutMs);
    } catch (e) {
      if (fallbackFetchFn) {
        return await fetchTextWithTimeout(fallbackFetchFn, url, timeoutMs);
      }
      throw e;
    }
  }

  const [rTw, rUt, rLr] = await Promise.allSettled([
    pull(SOURCE_URLS.twtools).then(txt => parseTwtoolsPayload(JSON.parse(txt))),
    pull(SOURCE_URLS.userToday).then(html => parseUserTodayHtml(html, nowMs)),
    pull(SOURCE_URLS.limitResetFeed).then(xml => parseLimitResetAtom(xml)),
  ]);

  const sourceStatus = {
    twtools: rTw.status === "fulfilled"
      ? { ok: true, count: rTw.value.events.length, updatedAt: rTw.value.sourceUpdatedAt }
      : { ok: false, error: rTw.reason?.message || String(rTw.reason || "error") },
    userToday: rUt.status === "fulfilled"
      ? { ok: true, count: rUt.value.events.length, updatedAt: rUt.value.sourceUpdatedAt }
      : { ok: false, error: rUt.reason?.message || String(rUt.reason || "error") },
    limitReset: rLr.status === "fulfilled"
      ? { ok: true, count: rLr.value.events.length, updatedAt: rLr.value.sourceUpdatedAt }
      : { ok: false, error: rLr.reason?.message || String(rLr.reason || "error") },
  };

  const { items, recency } = mergeRadarSources({
    twtools: rTw.status === "fulfilled" ? rTw.value : null,
    userToday: rUt.status === "fulfilled" ? rUt.value : null,
    limitReset: rLr.status === "fulfilled" ? rLr.value : null,
  }, nowMs);

  const alerts = computeActiveAlerts(items, nowMs);

  return {
    ok: items.length > 0,
    items,
    recency,
    alerts,
    sourceStatus,
    updatedAt: new Date(nowMs).toISOString(),
  };
}

module.exports = {
  SOURCE_URLS,
  SOURCE_META,
  ALLOWED_EXTERNAL_HOSTS,
  isAllowedExternalUrl,
  providerToRadarFamily,
  compactEtaLabel,
  extractTweetId,
  parseTwtoolsPayload,
  parseUserTodayHtml,
  parseLimitResetAtom,
  mergeRadarSources,
  computeActiveAlerts,
  fetchResetRadar,
};
