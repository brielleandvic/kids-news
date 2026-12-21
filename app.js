"use strict";

const UI = {
  zh: {
    title: "小朋友新聞台",
    subtitle: "每日香港和世界新聞，簡單易懂",
    speakerBanner: "🔊 聽新聞前，請先打開喇叭，關閉靜音",
    updateNote: "🕗 新聞每日晚上8點更新",
    date: "日期",
    hk: "香港新聞",
    world: "世界新聞",
    monthly: "每月十大新聞", jumpToday: "📰 今天新聞", jumpMonthly: "🏆 每月10大新聞",
    listen: "聽新聞",
    stop: "停止",
    source: "新聞來源",
    footer: "小朋友新聞台 Kids News · 新聞內容附來源連結",
    loading: "載入中…",
    loadError: "暫時未能載入新聞，請稍後再試。",
    noCantonese: "這部裝置沒有廣東話聲音，所以不會用普通話代替讀出。",
    noEnglish: "這部裝置沒有英文聲音，暫時未能讀出。",
    editionMeta: (hk, world) => `香港 ${hk} 則 · 世界 ${world} 則`,
    monthlyMeta: (month) => `${month} · 暫定排名`,
    monthlyEmpty: "每月十大新聞準備中。",
    prev: "前一天",
    next: "後一天"
  },
  en: {
    title: "Kids News",
    subtitle: "Daily Hong Kong and world news, made simple",
    speakerBanner: "🔊 Turn on your speaker and turn off silent mode before listening",
    updateNote: "🕗 News updates daily at 8pm",
    date: "Date",
    hk: "Hong Kong News",
    world: "World News",
    monthly: "Top 10 News of the Month", jumpToday: "📰 Today's News", jumpMonthly: "🏆 Monthly Top 10",
    listen: "Listen",
    stop: "Stop",
    source: "Source",
    footer: "Kids News 小朋友新聞台 · Every story links to its source",
    loading: "Loading…",
    loadError: "News could not be loaded. Please try again later.",
    noCantonese: "This device has no Cantonese voice, so the story will not be read in Mandarin instead.",
    noEnglish: "This device has no English voice, so the story cannot be read aloud.",
    editionMeta: (hk, world) => `${hk} Hong Kong · ${world} World`,
    monthlyMeta: (month) => `${month} · provisional ranking`,
    monthlyEmpty: "The monthly top 10 is being prepared.",
    prev: "Previous day",
    next: "Next day"
  }
};

let lang = localStorage.getItem("kidsNewsLang") === "en" ? "en" : "zh";
let data = null;
let selectedDate = null;
let speakingBtn = null;
let speechToken = 0;
let speechTimer = null;

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function text(field) {
  if (!field) return "";
  return field[lang] || field.zh || field.en || "";
}

function showToast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => { t.hidden = true; }, 6000);
}

function stopSpeech() {
  speechToken += 1;
  if (speechTimer) { clearTimeout(speechTimer); speechTimer = null; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  if (speakingBtn) {
    speakingBtn.classList.remove("playing");
    speakingBtn.querySelector(".listen-label").textContent = UI[lang].listen;
    speakingBtn = null;
  }
}

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  if (lang === "zh") {
    // Cantonese only: zh-HK or yue. Never fall back to Mandarin (zh-CN/zh-TW/zh).
    return voices.find((v) => /^zh[-_]HK/i.test(v.lang) || /^yue/i.test(v.lang) ||
      /cantonese|粵語|廣東話|sinji/i.test(v.name)) || null;
  }
  return voices.find((v) => /^en[-_]GB/i.test(v.lang)) ||
         voices.find((v) => /^en[-_]US/i.test(v.lang)) ||
         voices.find((v) => /^en/i.test(v.lang)) || null;
}

function speak(story, btn) {
  if (!("speechSynthesis" in window)) {
    showToast(lang === "zh" ? UI.zh.noCantonese : UI.en.noEnglish);
    return;
  }
  if (speakingBtn === btn) { stopSpeech(); return; }
  stopSpeech();
  const voice = pickVoice();
  if (!voice) {
    showToast(lang === "zh" ? UI.zh.noCantonese : UI.en.noEnglish);
    return;
  }
  // Read the headline, pause, then read the body sentence by sentence
  // with a short pause between sentences so it does not run together.
  const headlinePause = lang === "en" ? 1000 : 800;
  const sentencePause = lang === "en" ? 600 : 450;
  const sentences = (text(story.body).match(/[^.!?。！？]+[.!?。！？]*/g) || [])
    .map((s) => s.trim()).filter(Boolean);
  const parts = [text(story.headline), ...sentences].filter(Boolean);
  speakingBtn = btn;
  btn.classList.add("playing");
  btn.querySelector(".listen-label").textContent = UI[lang].stop;
  const token = speechToken;
  const speakPart = (i) => {
    if (token !== speechToken || speakingBtn !== btn) return;
    if (i >= parts.length) { stopSpeech(); return; }
    const u = new SpeechSynthesisUtterance(parts[i]);
    u.voice = voice;
    u.lang = lang === "zh" ? "zh-HK" : voice.lang;
    u.rate = lang === "en" ? 0.8 : 0.9;
    u.onend = () => {
      if (token !== speechToken || speakingBtn !== btn) return;
      const pause = i === 0 ? headlinePause : sentencePause;
      speechTimer = setTimeout(() => { speechTimer = null; speakPart(i + 1); }, pause);
    };
    u.onerror = () => { if (token === speechToken && speakingBtn === btn) stopSpeech(); };
    speechSynthesis.speak(u);
  };
  speakPart(0);
}

const SPEAKER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';

function storyCard(story, opts = {}) {
  const card = document.createElement("article");
  card.className = "card" + (opts.lead ? " lead" : "");

  const media = document.createElement("figure");
  media.className = "card-media";
  media.style.margin = "0";
  if (story.imageUrl) {
    const img = document.createElement("img");
    img.src = story.imageUrl;
    img.alt = text(story.imageCaption) || text(story.headline);
    img.loading = "lazy";
    media.appendChild(img);
    if (text(story.imageCaption)) {
      const cap = document.createElement("figcaption");
      cap.textContent = text(story.imageCaption);
      media.appendChild(cap);
    }
  } else {
    const ph = document.createElement("div");
    ph.className = "topic-placeholder";
    ph.textContent = text(story.topicText) || text(story.headline);
    media.appendChild(ph);
  }
  card.appendChild(media);

  const body = document.createElement("div");
  body.className = "card-body";
  let html = "";
  if (opts.rank) html += `<span class="rank-badge">#${opts.rank}</span>`;
  if (opts.showDate && story.date) html += `<span class="story-date">${esc(story.date)}</span>`;
  html += `<h3>${esc(text(story.headline))}</h3><p class="body">${esc(text(story.body))}</p>`;
  body.innerHTML = html;

  const foot = document.createElement("div");
  foot.className = "card-foot";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "listen-btn";
  btn.innerHTML = `${SPEAKER_SVG}<span class="listen-label">${esc(UI[lang].listen)}</span>`;
  btn.addEventListener("click", () => speak(story, btn));
  foot.appendChild(btn);
  if (story.sourceUrl) {
    const a = document.createElement("a");
    a.className = "source-link";
    a.href = story.sourceUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = `${UI[lang].source}：${story.sourceName || ""}`;
    foot.appendChild(a);
  } else if (story.sourceName) {
    const s = document.createElement("span");
    s.className = "source-link";
    s.textContent = `${UI[lang].source}：${story.sourceName}`;
    foot.appendChild(s);
  }
  body.appendChild(foot);
  card.appendChild(body);
  return card;
}

function monthlyRow(story, rank) {
  const row = document.createElement("details");
  row.className = "monthly-row";
  const summary = document.createElement("summary");
  summary.className = "monthly-summary";
  let thumb = "";
  if (story.imageUrl) {
    thumb = `<img class="monthly-thumb" src="${esc(story.imageUrl)}" alt="" loading="lazy">`;
  } else {
    thumb = `<span class="monthly-thumb monthly-thumb-text">${esc(text(story.topicText) || text(story.headline))}</span>`;
  }
  summary.innerHTML =
    `<span class="rank-badge">#${rank}</span>${thumb}` +
    `<span class="monthly-headline">${esc(text(story.headline))}</span>` +
    (story.date ? `<span class="story-date">${esc(story.date)}</span>` : "");
  row.appendChild(summary);

  const detail = document.createElement("div");
  detail.className = "monthly-detail";
  let html = "";
  if (text(story.imageCaption)) html += `<p class="monthly-caption">${esc(text(story.imageCaption))}</p>`;
  html += `<p class="body">${esc(text(story.body))}</p>`;
  detail.innerHTML = html;
  const foot = document.createElement("div");
  foot.className = "card-foot";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "listen-btn";
  btn.innerHTML = `${SPEAKER_SVG}<span class="listen-label">${esc(UI[lang].listen)}</span>`;
  btn.addEventListener("click", () => speak(story, btn));
  foot.appendChild(btn);
  if (story.sourceUrl) {
    const a = document.createElement("a");
    a.className = "source-link";
    a.href = story.sourceUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = `${UI[lang].source}：${story.sourceName || ""}`;
    foot.appendChild(a);
  } else if (story.sourceName) {
    const s = document.createElement("span");
    s.className = "source-link";
    s.textContent = `${UI[lang].source}：${story.sourceName}`;
    foot.appendChild(s);
  }
  detail.appendChild(foot);
  row.appendChild(detail);
  return row;
}

function editionsSorted() {
  return [...(data.editions || [])].sort((a, b) => b.date.localeCompare(a.date));
}

function render() {
  const ui = UI[lang];
  document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
  document.title = lang === "zh" ? "小朋友新聞台 Kids News" : "Kids News 小朋友新聞台";
  $("site-title").textContent = ui.title;
  $("site-subtitle").textContent = ui.subtitle;
  $("speaker-banner").textContent = ui.speakerBanner;
  $("update-note").textContent = ui.updateNote;
  $("date-label-text").textContent = ui.date;
  $("hk-heading").textContent = ui.hk;
  $("world-heading").textContent = ui.world;
  $("monthly-heading").textContent = ui.monthly;
  $("jump-today").textContent = ui.jumpToday;
  $("jump-monthly").textContent = ui.jumpMonthly;
  $("footer-text").textContent = ui.footer;
  $("prev-day").setAttribute("aria-label", ui.prev);
  $("next-day").setAttribute("aria-label", ui.next);
  $("lang-zh").classList.toggle("active", lang === "zh");
  $("lang-en").classList.toggle("active", lang === "en");
  if (!data) { $("loading").textContent = ui.loading; return; }
  $("loading").hidden = true;

  const editions = editionsSorted();
  const select = $("date-select");
  select.innerHTML = "";
  editions.forEach((e) => {
    const o = document.createElement("option");
    o.value = e.date;
    o.textContent = e.date;
    select.appendChild(o);
  });
  if (!editions.some((e) => e.date === selectedDate)) {
    selectedDate = editions.length ? editions[0].date : null;
  }
  select.value = selectedDate;
  const idx = editions.findIndex((e) => e.date === selectedDate);
  $("prev-day").disabled = idx < 0 || idx >= editions.length - 1;
  $("next-day").disabled = idx <= 0;

  const edition = editions[idx];
  const stories = edition ? edition.stories || [] : [];
  const hk = stories.filter((s) => s.section === "hk");
  const world = stories.filter((s) => s.section === "world");
  $("edition-meta").textContent = edition ? ui.editionMeta(hk.length, world.length) : "";

  const leadBox = $("lead");
  leadBox.innerHTML = "";
  const hkBox = $("hk-stories");
  hkBox.innerHTML = "";
  const worldBox = $("world-stories");
  worldBox.innerHTML = "";

  if (stories.length) leadBox.appendChild(storyCard(stories[0], { lead: true }));
  hk.slice(stories[0] && stories[0].section === "hk" ? 1 : 0)
    .forEach((s) => hkBox.appendChild(storyCard(s)));
  world.slice(stories[0] && stories[0].section === "world" ? 1 : 0)
    .forEach((s) => worldBox.appendChild(storyCard(s)));

  const monthly = data.monthly || {};
  $("monthly-meta").textContent = monthly.month ? ui.monthlyMeta(monthly.month) : "";
  const mBox = $("monthly-stories");
  mBox.innerHTML = "";
  const items = monthly.items || [];
  if (!items.length) {
    mBox.innerHTML = `<p class="empty-note">${esc(ui.monthlyEmpty)}</p>`;
  } else {
    items.forEach((s, i) => mBox.appendChild(monthlyRow(s, i + 1)));
  }
}

function setLang(next) {
  stopSpeech();
  lang = next;
  localStorage.setItem("kidsNewsLang", lang);
  render();
}

$("lang-zh").addEventListener("click", () => setLang("zh"));
$("lang-en").addEventListener("click", () => setLang("en"));
$("date-select").addEventListener("change", (e) => { stopSpeech(); selectedDate = e.target.value; render(); });
$("prev-day").addEventListener("click", () => {
  const editions = editionsSorted();
  const idx = editions.findIndex((e) => e.date === selectedDate);
  if (idx >= 0 && idx < editions.length - 1) { stopSpeech(); selectedDate = editions[idx + 1].date; render(); }
});
$("next-day").addEventListener("click", () => {
  const editions = editionsSorted();
  const idx = editions.findIndex((e) => e.date === selectedDate);
  if (idx > 0) { stopSpeech(); selectedDate = editions[idx - 1].date; render(); }
});

if ("speechSynthesis" in window) speechSynthesis.getVoices();

render();
fetch("data.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((json) => { data = json; render(); })
  .catch(() => { $("loading").textContent = UI[lang].loadError; });

document.getElementById("jump-monthly").addEventListener("click", () => {
  document.getElementById("monthly-heading").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("jump-today").addEventListener("click", () => {
  document.getElementById("lead").scrollIntoView({ behavior: "smooth" });
});
