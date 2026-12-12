// ふうしんぼう official site: three languages (ja / zh-Hant / zh-Hans) picked by visitor country, with a manual switch.
// Game names, skills, boss lines and artifact text come from data.js (generated from the game's locale files);
// UI copy for Chinese comes from i18n.js; Japanese is the HTML default and is captured from the page at load.

const LANGS = ["ja", "zh-Hant", "zh-Hans"];
const ASSET = { ja: "ja", "zh-Hant": "zh", "zh-Hans": "hans" };   // image suffix per language
const SHOT = { ja: "ja", "zh-Hant": "zh", "zh-Hans": "zh" };       // gameplay captures exist in ja / zh-Hant only
const VIDEO = { ja: "ja", "zh-Hant": "zh", "zh-Hans": "zh" };
const LOGO = { ja: "img/logo.webp", "zh-Hant": "img/logo.webp", "zh-Hans": "img/logo_hans.webp" };
const UI = {
  ja: { skill: "スキル", formOk: "事前登録ありがとうございます！配信開始時にメールでお知らせします。", formBad: "メールアドレスと同意のチェックをご確認ください。", formFail: "送信できませんでした。時間をおいて再度お試しください。" },
  "zh-Hant": { skill: "技能", formOk: "預約成功！上架時會寄 Email 通知你。", formBad: "請確認 Email 與同意勾選。", formFail: "送出失敗，請稍後再試。" },
  "zh-Hans": { skill: "技能", formOk: "预约成功！上架时会寄 Email 通知你。", formBad: "请确认 Email 与同意勾选。", formFail: "提交失败，请稍后再试。" },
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

const JA = {};
let lang = "ja";
let currentHero = 0;

function applyLang(next) {
  lang = LANGS.includes(next) ? next : "ja";
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (!(key in JA)) JA[key] = el.innerHTML;
    const dict = lang === "zh-Hant" ? ZH_HANT : lang === "zh-Hans" ? ZH_HANS : null;
    el.innerHTML = dict && key in dict ? dict[key] : JA[key];
  });
  document.querySelectorAll("[data-set-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setLang === lang)));
  document.querySelectorAll("img[data-logo]").forEach((img) => { img.src = LOGO[lang]; });
  document.querySelectorAll("img[data-shot]").forEach((img) => { img.src = `img/f/${img.dataset.shot}_${SHOT[lang]}.webp`; });
  document.querySelectorAll(".movie__item").forEach((fig) => {
    const v = fig.querySelector("video");
    v.poster = `video/${fig.dataset.clip}_${VIDEO[lang]}.webp`;
    if (v.dataset.loaded) { v.pause(); v.removeAttribute("src"); v.load(); delete v.dataset.loaded; fig.classList.remove("is-playing"); }
  });
  renderHeroList();
  selectHero(currentHero);
  renderBosses();
  renderArms();
}

function renderHeroList() {
  const list = document.querySelector(".chars__list");
  list.innerHTML = "";
  GAME.heroes.forEach((h, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.textContent = h.name[lang];
    b.setAttribute("aria-selected", String(i === currentHero));
    b.addEventListener("click", () => selectHero(i));
    li.append(b);
    list.append(li);
  });
}

function selectHero(i) {
  currentHero = i;
  const h = GAME.heroes[i];
  document.querySelectorAll(".chars__glyphs img").forEach((img, k) => {
    const fresh = img.cloneNode();   // replacing the node restarts the entrance animation
    fresh.src = `img/h/${h.id}_${ASSET[lang]}_${k ? "b" : "a"}.webp`;
    img.replaceWith(fresh);
  });
  document.querySelector(".chars__name").textContent = h.name[lang];
  document.querySelector(".chars__skill").textContent = `${UI[lang].skill}｜${h.skill[lang]}`;
  document.querySelector(".chars__rarity").textContent = h.rarity;
  document.querySelectorAll(".chars__list button").forEach((btn, k) => btn.setAttribute("aria-selected", String(k === i)));
}

function renderBosses() {
  document.querySelector(".bosses__strip").innerHTML = GAME.bosses.map((b) => `
    <article class="boss">
      <img src="img/b/${b.id}_${ASSET[lang]}.webp" alt="${b.name[lang]}" width="1100" height="477" decoding="async">
      <h4>${b.name[lang]}</h4><span class="skill">${UI[lang].skill}｜${b.skill[lang]}</span>
      <p>「${b.line[lang]}」</p>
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

function setupMovies() {
  document.querySelectorAll(".movie__item").forEach((fig) => {
    const v = fig.querySelector("video");
    fig.addEventListener("click", () => {
      if (v.dataset.loaded) return;
      v.src = `video/${fig.dataset.clip}_${VIDEO[lang]}.mp4`;
      v.dataset.loaded = "1";
      fig.classList.add("is-playing");
      v.play().catch(() => { /* autoplay refused: the native controls stay visible for a manual tap */ });
    });
  });
}

function setupForm() {
  const form = document.getElementById("prereg-form");
  const note = form.querySelector(".form-note");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = form.email.validity.valid && form.consent.checked;
    if (!ok) { note.textContent = UI[lang].formBad; return; }
    const body = new URLSearchParams({
      [PREREG_FORM.email]: form.email.value.trim(),
      [PREREG_FORM.lang]: lang,
      [PREREG_FORM.consent]: "yes " + new Date().toISOString(),
    });
    form.querySelector("button[type=submit]").disabled = true;
    // Google Forms answers cross-origin posts opaquely (no-cors), so success is assumed once the request leaves.
    fetch(PREREG_FORM.action, { method: "POST", mode: "no-cors", body })
      .then(() => { note.textContent = UI[lang].formOk; form.reset(); })
      .catch(() => { note.textContent = UI[lang].formFail; })
      .finally(() => { form.querySelector("button[type=submit]").disabled = false; });
  });
}

function setupScrollEffects() {
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  const header = document.querySelector(".site-header");
  const cta = document.querySelector(".float-cta");
  new IntersectionObserver(([en]) => {
    header.classList.toggle("is-solid", !en.isIntersecting);
    cta.classList.toggle("is-shown", !en.isIntersecting);
  }, { threshold: 0.1 }).observe(document.querySelector(".hero"));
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
setupMovies();
setupForm();
setupScrollEffects();

const forced = new URLSearchParams(location.search).get("lang");
const remembered = savedLang();
applyLang(LANGS.includes(forced) ? forced : remembered || browserLang() || "ja");
if (!LANGS.includes(forced) && !remembered) {
  countryLang().then((byIp) => { if (byIp && byIp !== lang) applyLang(byIp); });
}
