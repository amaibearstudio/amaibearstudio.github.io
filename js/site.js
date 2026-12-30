// ふうしんぼう official site: three languages (ja / zh-Hant / zh-Hans) picked by visitor country, with a manual switch.
// Game names, skills, boss lines and artifact text come from data.js (generated from the game's locale files);
// UI copy for Chinese comes from i18n.js; Japanese is the HTML default and is captured from the page at load.

const LANGS = ["ja", "zh-Hant", "zh-Hans"];
const ASSET = { ja: "ja", "zh-Hant": "zh", "zh-Hans": "hans" };   // image suffix per language
const SHOT = { ja: "ja", "zh-Hant": "zh", "zh-Hans": "zh" };       // gameplay captures exist in ja / zh-Hant only
const VIDEO = { ja: "ja", "zh-Hant": "zh", "zh-Hans": "zh" };
const LOGO = { ja: "img/logo.webp", "zh-Hant": "img/logo.webp", "zh-Hans": "img/logo_hans.webp" };
const UI = {
  ja: { skill: "スキル", prev: "前へ", next: "次へ", sending: "送信中…", formOk: "登録リクエストを送信しました。", formBad: "メールアドレスと同意のチェックをご確認ください。", formFail: "送信できませんでした。時間をおいて再度お試しください。" },
  "zh-Hant": { skill: "技能", prev: "上一則", next: "下一則", sending: "傳送中…", formOk: "已送出預約申請。", formBad: "請確認 Email 與同意勾選。", formFail: "送出失敗，請稍後再試。" },
  "zh-Hans": { skill: "技能", prev: "上一条", next: "下一条", sending: "提交中…", formOk: "已提交预约申请。", formBad: "请确认 Email 与同意勾选。", formFail: "提交失败，请稍后再试。" },
};
// Weapons are not in the artifact locale files, so their copy lives here.
const WEAPONS = [
  { name: { ja: "火尖槍", "zh-Hant": "火尖槍", "zh-Hans": "火尖枪" }, desc: { ja: "哪吒の専用武器。", "zh-Hant": "哪吒的專屬武器。", "zh-Hans": "哪吒的专属武器。" } },
  { name: { ja: "打神鞭", "zh-Hant": "打神鞭", "zh-Hans": "打神鞭" }, desc: { ja: "姜牙の専用武器。ボスへのダメージ2倍、さらに2秒間逆走させる。", "zh-Hant": "姜牙的專屬武器。對 Boss 傷害 2 倍，並讓它倒退 2 秒。", "zh-Hans": "姜牙的专属武器。对 Boss 伤害 2 倍，并让它倒退 2 秒。" } },
];
const KIND = {
  weapon: { ja: "専用武器", "zh-Hant": "專屬武器", "zh-Hans": "专属武器" },
  artifact: { ja: "宝貝", "zh-Hant": "法寶", "zh-Hans": "法宝" },
};
// Visitor country -> language. Anything not listed falls back to the browser language, then Japanese.
// Pre-registration goes to the amaibearstudio Google Form "瘋神榜_官網預約" (email / lang / consent).
const PREREG_FORM = {
  action: "https://docs.google.com/forms/d/e/1FAIpQLSdviuxRx08Wsg_S4zryzW_JQF3ZFsZM-NaL38wdhk3Kxmd1DQ/formResponse",
  email: "entry.84643820", lang: "entry.259430682", consent: "entry.272563530",
};
const COUNTRY_LANG = { JP: "ja", TW: "zh-Hant", HK: "zh-Hant", MO: "zh-Hant", CN: "zh-Hans", SG: "zh-Hans", MY: "zh-Hans" };

const pages = [];
const JA = {};
const jaTitle = document.title;
const description = document.querySelector('meta[name="description"]');
const jaDescription = description.content;
let lang = "ja";
let currentHero = 0;

function applyLang(next) {
  lang = LANGS.includes(next) ? next : "ja";
  document.documentElement.lang = lang;
  const dict = next === "en" ? BETA_EN : lang === "zh-Hant" ? ZH_HANT : lang === "zh-Hans" ? ZH_HANS : null;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (!(key in JA)) JA[key] = el.innerHTML;
    if (key in BETA_EN) el.lang = next === "en" ? "en" : lang;
    el.innerHTML = dict && key in dict ? dict[key] : JA[key];
  });
  const title = { ja: jaTitle, "zh-Hant": "瘋神榜官網｜封神演義直式塔防手遊", "zh-Hans": "疯神榜官网｜封神演义直式塔防手游" };
  document.title = title[lang];
  description.content = lang === "ja" ? jaDescription :
    document.querySelector(".hero__sub").textContent + document.querySelector("#prereg-h").textContent + "。";
  document.querySelectorAll('a[href$=".html"], a[href*=".html?lang="]').forEach((a) => {
    a.setAttribute("href", a.getAttribute("href").split("?")[0] + "?lang=" + lang);
  });
  const note = document.querySelector(".form-note");
  if (note.dataset.status) note.textContent = UI[lang][note.dataset.status];
  document.querySelectorAll("[data-set-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setLang === lang)));
  document.querySelectorAll("img[data-logo]").forEach((img) => {
    img.src = LOGO[lang];
    img.alt = lang === "ja" ? "ふうしんぼう（瘋神榜）" : lang === "zh-Hant" ? "瘋神榜" : "疯神榜";
  });
  document.querySelectorAll("img[data-shot]").forEach((img) => {
    img.alt = img.closest(".feature").querySelector("h3").textContent;
    img.src = `img/f/${img.dataset.shot}_${SHOT[lang]}.webp`;
  });
  document.querySelectorAll(".movie__item").forEach((fig) => {
    const v = fig.querySelector("video");
    if (fig.dataset.near) v.poster = `video/${fig.dataset.clip}_${VIDEO[lang]}.webp`;
    if (v.dataset.loaded) {
      v.pause();
      v.controls = false;
      v.removeAttribute("src");
      v.load();
      delete v.dataset.loaded;
      fig.classList.remove("is-playing");
    }
  });
  renderHeroList();
  selectHero(currentHero);
  renderBosses();
  renderArms();
  pages.forEach((refresh) => refresh());
}

function renderHeroList() {
  const list = document.querySelector(".chars__list");
  list.innerHTML = "";
  GAME.heroes.forEach((h, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = h.name[lang];
    b.setAttribute("aria-pressed", String(i === currentHero));
    b.addEventListener("click", () => selectHero(i));
    li.append(b);
    list.append(li);
  });
}

function selectHero(i) {
  currentHero = i;
  const h = GAME.heroes[i];
  document.querySelectorAll(".chars__glyphs img").forEach((img, k) => {
    img.src = `img/h/${h.id}_${ASSET[lang]}_${k ? "b" : "a"}.webp`;
  });
  document.querySelector(".chars__name").textContent = h.name[lang];
  document.querySelector(".chars__skill").textContent = `${UI[lang].skill}｜${h.skill[lang]}`;
  document.querySelector(".chars__rarity").textContent = h.rarity;
  document.querySelectorAll(".chars__list button").forEach((btn, k) => btn.setAttribute("aria-pressed", String(k === i)));
}

function renderBosses() {
  document.querySelector(".bosses__strip").innerHTML = GAME.bosses.map((b) => `
    <article class="boss">
      <img src="img/b/${b.id}_${ASSET[lang]}.webp" alt="${b.name[lang]}" width="1100" height="477" loading="lazy" decoding="async">
      <div><h4>${b.name[lang]}</h4><span class="skill">${UI[lang].skill}｜${b.skill[lang]}</span>
      <p>「${b.line[lang]}」</p></div>
    </article>`).join("");
}

function renderArms() {
  const cards = [
    ...WEAPONS.map((wp) => ({ kind: "weapon", name: wp.name[lang], desc: wp.desc[lang] })),
    ...Object.values(GAME.artifacts).map((a) => ({ kind: "artifact", name: a.name[lang], desc: a.desc[lang] })),
  ];
  const secret = document.querySelector(".arm--secret");
  document.querySelectorAll(".arm:not(.arm--secret)").forEach((el) => el.remove());
  cards.forEach((c) => {
    const el = document.createElement("article");
    el.className = "arm";
    el.innerHTML = `<span class="arm__kind${c.kind === "weapon" ? " arm__kind--weapon" : ""}">${KIND[c.kind][lang]}</span><h4></h4><p></p>`;
    el.querySelector("h4").textContent = c.name;
    el.querySelector("p").textContent = c.desc;
    secret.before(el);
  });
}

// Keep all panels in the document. Only the compact movie layout needs paging.
function setupPager(selector, compactOnly = false) {
  const list = document.querySelector(selector);
  const wide = matchMedia("(min-width: 700px)");
  const controls = document.createElement("div");
  controls.className = "pager";
  controls.innerHTML = '<button type="button"></button><span></span><button type="button"></button>';
  const [prev, next] = controls.querySelectorAll("button");
  list.after(controls);
  let index = 0;
  function refresh(delta = 0) {
    const count = list.children.length;
    const showAll = compactOnly && wide.matches;
    controls.hidden = showAll;
    index = (index + delta + count) % count;
    Array.from(list.children).forEach((item, i) => {
      item.hidden = !showAll && i !== index;
      if (item.hidden && compactOnly) item.querySelector("video").pause();
    });
    controls.querySelector("span").textContent = (index + 1) + " / " + count;
    prev.setAttribute("aria-label", UI[lang].prev);
    next.setAttribute("aria-label", UI[lang].next);
  }
  prev.addEventListener("click", () => refresh(-1));
  next.addEventListener("click", () => refresh(1));
  if (compactOnly) wide.addEventListener("change", () => refresh());
  pages.push(refresh);
  refresh();
}

function setupMedia() {
  const near = new IntersectionObserver((entries) => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      near.unobserve(target);
      if (!target.dataset.clip) {
        target.classList.add("is-near");
        continue;
      }
      target.dataset.near = "1";
      target.querySelector("video").poster = `video/${target.dataset.clip}_${VIDEO[lang]}.webp`;
    }
  }, { rootMargin: "250px" });
  document.querySelectorAll(".story, .prereg").forEach((section) => near.observe(section));
  document.querySelectorAll(".movie__item").forEach((fig) => {
    const v = fig.querySelector("video");
    near.observe(fig);
    fig.querySelector("button").addEventListener("click", () => {
      v.src = `video/${fig.dataset.clip}_${VIDEO[lang]}.mp4`;
      v.controls = true;
      v.dataset.loaded = "1";
      fig.classList.add("is-playing");
      v.focus();
      v.play().catch(() => { /* Native controls remain available. */ });
    });
    v.addEventListener("play", () => {
      document.querySelectorAll(".movie video").forEach((other) => {
        if (other !== v) other.pause();
      });
    });
  });
}

function setupForm() {
  const form = document.getElementById("prereg-form");
  const note = form.querySelector(".form-note");
  const submit = form.querySelector("button[type=submit]");
  const report = (key) => {
    note.dataset.status = key;
    note.textContent = UI[lang][key];
  };
  submit.disabled = false;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    if (!form.email.validity.valid || !form.consent.checked) {
      report("formBad");
      (form.email.validity.valid ? form.consent : form.email).focus();
      return;
    }
    const body = new URLSearchParams({
      [PREREG_FORM.email]: form.email.value.trim(),
      [PREREG_FORM.lang]: lang,
      [PREREG_FORM.consent]: "yes " + new Date().toISOString(),
    });
    submit.disabled = true;
    report("sending");
    // An opaque response confirms the request was sent, not that Google accepted it.
    fetch(PREREG_FORM.action, { method: "POST", mode: "no-cors", body })
      .then(() => {
        report("formOk");
        form.reset();
        // GA4 conversion: language only, never the email address.
        if (typeof gtag === "function") gtag("event", "generate_lead", { form: "prereg", lang });
      })
      .catch(() => report("formFail"))
      .finally(() => { submit.disabled = false; });
  });
}

function setupHeader() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".site-nav");
  const close = () => toggle.setAttribute("aria-expanded", "false");
  toggle.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
  });
  document.addEventListener("click", (e) => { if (!toggle.contains(e.target)) close(); });
  document.addEventListener("focusin", (e) => {
    if (!nav.contains(e.target) && e.target !== toggle) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      close();
      toggle.focus();
    }
  });

  const button = document.querySelector(".theme");
  const system = matchMedia("(prefers-color-scheme: dark)");
  const root = document.documentElement;
  function sync() {
    button.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  }
  button.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("fsb-theme", root.dataset.theme); } catch {}
    sync();
  });
  system.addEventListener("change", () => {
    try { if (localStorage.getItem("fsb-theme")) return; } catch {}
    root.dataset.theme = system.matches ? "dark" : "light";
    sync();
  });
  sync();
}

function savedLang() {
  try { return localStorage.getItem("fsb-lang"); } catch (e) { return null; }   // storage blocked: fall through to detection
}
function browserLang() {
  const l = (navigator.language || "").toLowerCase();
  if (l.startsWith("ja")) return "ja";
  if (l.startsWith("zh")) return /tw|hk|mo|hant/.test(l) ? "zh-Hant" : "zh-Hans";
  return null;
}
async function countryLang() {
  // Free country lookup by IP; the page never waits more than 1.5 s for it.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1500);
  try {
    const res = await fetch("https://get.geojs.io/v1/ip/country.json", { signal: ctrl.signal });
    const { country } = await res.json();
    return COUNTRY_LANG[country] || null;
  } catch (e) {
    return null;   // lookup blocked or slow: browser language decides instead
  } finally {
    clearTimeout(timer);
  }
}

document.querySelectorAll("[data-set-lang]").forEach((b) => b.addEventListener("click", () => {
  applyLang(b.dataset.setLang);
  try { localStorage.setItem("fsb-lang", lang); } catch (e) { /* storage blocked: choice just isn't remembered */ }
}));
setupMedia();
setupForm();
setupHeader();

const forced = new URLSearchParams(location.search).get("lang");
const hasForcedLang = LANGS.includes(forced) || forced === "en";
const remembered = savedLang();
applyLang(hasForcedLang ? forced : remembered || browserLang() || "ja");
setupPager("#news ul");
setupPager(".movie__grid", true);
setupPager(".feature-list");
setupPager(".bosses__strip");
if (!hasForcedLang && !remembered) {
  countryLang().then((byIp) => { if (byIp && byIp !== lang) applyLang(byIp); });
}
