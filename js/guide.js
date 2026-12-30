const languages = ["ja", "zh-Hant", "zh-Hans"];
const back = { ja: "攻略一覧に戻る", "zh-Hant": "回首頁攻略區", "zh-Hans": "回首页攻略区" };
const footerLinks = document.querySelectorAll("[data-key]");
const japanese = Array.from(footerLinks, link => link.textContent);

function pick(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll("section[data-lang]").forEach(s => s.hidden = s.dataset.lang !== lang);
  document.querySelectorAll("[data-set-lang]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.setLang === lang)));
  const dict = lang === "zh-Hant" ? ZH_HANT : lang === "zh-Hans" ? ZH_HANS : null;
  const logo = document.querySelector("[data-logo]");
  logo.src = lang === "zh-Hans" ? "img/logo_hans.webp" : "img/logo.webp";
  logo.alt = dict ? dict.brand : "ふうしんぼう";
  document.title = document.querySelector("section:not([hidden]) h1").textContent + "｜" + logo.alt;
  footerLinks.forEach((link, i) => {
    link.textContent = dict ? dict["l." + link.dataset.key] : japanese[i];
  });
  document.querySelector("[data-home]").textContent = back[lang];
  document.querySelectorAll("a").forEach(link => link.search = "?lang=" + lang);
}

document.querySelectorAll("[data-set-lang]").forEach(button => button.addEventListener("click", () => {
  const lang = button.dataset.setLang;
  pick(lang);
  try { localStorage.setItem("fsb-lang", lang); } catch (e) { /* storage blocked */ }
}));
const query = new URLSearchParams(location.search).get("lang");
let saved;
try { saved = localStorage.getItem("fsb-lang"); } catch (e) { /* storage blocked */ }
const nav = navigator.language.toLowerCase();
const guess = nav.startsWith("zh") ? (/tw|hk|mo|hant/.test(nav) ? "zh-Hant" : "zh-Hans") : "ja";
pick([query, saved, guess].find(lang => languages.includes(lang)));
