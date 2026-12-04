(() => {
  "use strict";

  /* STR is assembled from data/i18n-{pt,en,ru}.js, each of which does
     MCLA.ui.STR = Object.assign(MCLA.ui.STR || {}, STR). Loaded in that
     order before this file. */
  const STR = MCLA.ui.STR;


  function t(k, ...args) {
    const lang = MCLA.state.lang;
    let s = (STR[lang] && STR[lang][k]) || STR.en[k] || k;
    args.forEach((arg, i) => { s = s.replace("{" + i + "}", arg); });
    return s;
  }

  function nf(n) {
    const lang = MCLA.state.lang;
    const loc = lang === "pt" ? "pt-BR" : (lang === "ru" ? "ru-RU" : "en-US");
    return Number(n).toLocaleString(loc);
  }

  function pickLang() {
    try {
      const saved = localStorage.getItem("mcla.lang");
      if (saved === "pt" || saved === "en" || saved === "ru") return saved;
    } catch (err) {}
    const nav = (navigator.language || "").toLowerCase();
    if (nav.startsWith("pt")) return "pt";
    if (nav.startsWith("ru")) return "ru";
    return "en";
  }

  Object.assign(MCLA.ui, { STR, t, nf, pickLang });
})();
