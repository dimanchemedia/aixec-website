/*!
 * AI Executive — cookie consent + LinkedIn Insight Tag
 *
 * One file for www.aiexecutivemedia.com and brief.aiexecutivemedia.com (Ghost).
 * - Shows a small bilingual (EN/FR) banner until the visitor chooses.
 * - The LinkedIn Insight Tag loads ONLY after "Accept" (Québec Law 25: tracking
 *   technologies off by default). "Decline" is as easy as "Accept".
 * - The choice is stored in a first-party cookie shared by both subdomains,
 *   so visitors choose once. It lasts 13 months, then we ask again.
 * - Any link to "#cookie-settings" (or element with data-cookie-settings)
 *   reopens the banner so the choice can be changed at any time.
 *
 * Usage:
 *   <script src="https://www.aiexecutivemedia.com/assets/consent.js" defer></script>
 * The partner ID lives in DEFAULT_PARTNER_ID below (one place for both sites).
 * With no partner ID, the banner still works and no tag is loaded.
 */
(function () {
  "use strict";

  var COOKIE = "aix_consent";
  var MAX_AGE = 60 * 60 * 24 * 395; // ~13 months
  var PRIVACY_URL = "https://brief.aiexecutivemedia.com/privacy-policy/";
  // LinkedIn Insight Tag partner ID (Campaign Manager > Data > Signals manager > Insight Tag).
  // Empty = banner only, no tag. A data-linkedin-partner-id attribute overrides it.
  var DEFAULT_PARTNER_ID = "10537756";

  var script = document.currentScript;
  var partnerId = ((script && script.getAttribute("data-linkedin-partner-id")) || DEFAULT_PARTNER_ID).trim();
  if (!/^\d+$/.test(partnerId)) partnerId = "";

  var fr = /^fr\b/i.test(navigator.language || "");
  var T = fr
    ? {
        label: "Témoins",
        text: "Nous utilisons l'Insight Tag de LinkedIn pour mesurer nos publicités, seulement si vous l'acceptez. Nos statistiques d'audience n'utilisent pas de témoins.",
        accept: "Accepter",
        decline: "Refuser",
        privacy: "Politique de confidentialité",
      }
    : {
        label: "Cookies",
        text: "We use the LinkedIn Insight Tag to measure our ads, only if you accept. Our audience statistics use no cookies.",
        accept: "Accept",
        decline: "Decline",
        privacy: "Privacy policy",
      };

  function cookieDomain() {
    var h = location.hostname;
    return /(^|\.)aiexecutivemedia\.com$/.test(h) ? "; domain=.aiexecutivemedia.com" : "";
  }

  function getChoice() {
    var m = document.cookie.match(new RegExp("(?:^|; )" + COOKIE + "=(granted|denied)"));
    return m ? m[1] : null;
  }

  function setChoice(value) {
    document.cookie =
      COOKIE + "=" + value + "; max-age=" + MAX_AGE + "; path=/; SameSite=Lax" +
      cookieDomain() + (location.protocol === "https:" ? "; Secure" : "");
  }

  // Remove first-party cookies the Insight Tag may have set on our domain.
  function clearLinkedInCookies() {
    var names = document.cookie.split("; ").map(function (c) { return c.split("=")[0]; });
    var host = location.hostname;
    var domains = ["", "; domain=" + host, "; domain=." + host, cookieDomain()];
    names.forEach(function (n) {
      if (/^(li_|_li|lms_|li_fat_id|AnalyticsSyncHistory|UserMatchHistory)/.test(n)) {
        domains.forEach(function (d) {
          document.cookie = n + "=; max-age=0; path=/" + d;
        });
      }
    });
  }

  var tagLoaded = false;
  function loadInsightTag() {
    if (!partnerId || tagLoaded) return;
    tagLoaded = true;
    window._linkedin_partner_id = partnerId;
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
    window._linkedin_data_partner_ids.push(partnerId);
    if (!window.lintrk) {
      window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); };
      window.lintrk.q = [];
    }
    var s = document.createElement("script");
    s.type = "text/javascript";
    s.async = true;
    s.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
    document.head.appendChild(s);
  }

  // ---------- Banner ----------
  var banner = null;

  function injectStyles() {
    if (document.getElementById("aix-consent-css")) return;
    var css =
      "#aix-consent{position:fixed;z-index:2147483000;left:16px;right:16px;bottom:16px;max-width:560px;margin:0 auto;" +
      "background:#1c1c1c;color:#f4f2ec;border:1px solid rgba(224,219,199,.22);border-radius:18px;" +
      "padding:18px 20px;box-shadow:0 12px 40px rgba(0,0,0,.45);" +
      "font:500 14px/1.5 Manrope,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
      "#aix-consent p{margin:0 0 14px}" +
      "#aix-consent a{color:#a2c1c4;text-decoration:underline}" +
      "#aix-consent .aix-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}" +
      "#aix-consent button{flex:1 1 120px;min-height:44px;border-radius:999px;border:0;cursor:pointer;" +
      "font:700 14px/1 Manrope,system-ui,sans-serif;padding:0 18px}" +
      "#aix-consent .aix-accept{background:#f45235;color:#141414}" +
      "#aix-consent .aix-decline{background:#e0dbc7;color:#141414}" +
      "#aix-consent button:focus-visible,#aix-consent a:focus-visible{outline:2px solid #a2c1c4;outline-offset:2px}" +
      "#aix-consent .aix-privacy{flex-basis:100%;font-size:13px}";
    var style = document.createElement("style");
    style.id = "aix-consent-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  function closeBanner() {
    if (banner) { banner.remove(); banner = null; }
  }

  function choose(value) {
    var previous = getChoice();
    setChoice(value);
    closeBanner();
    if (value === "granted") {
      loadInsightTag();
    } else {
      clearLinkedInCookies();
      // If the tag already ran on this page, reload so it stops.
      if (previous === "granted" && tagLoaded) location.reload();
    }
  }

  function openBanner() {
    if (banner) return;
    injectStyles();
    banner = document.createElement("div");
    banner.id = "aix-consent";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", T.label);
    banner.innerHTML =
      "<p>" + T.text + "</p>" +
      '<div class="aix-row">' +
      '<button type="button" class="aix-accept">' + T.accept + "</button>" +
      '<button type="button" class="aix-decline">' + T.decline + "</button>" +
      '<a class="aix-privacy" href="' + PRIVACY_URL + '">' + T.privacy + "</a>" +
      "</div>";
    banner.querySelector(".aix-accept").addEventListener("click", function () { choose("granted"); });
    banner.querySelector(".aix-decline").addEventListener("click", function () { choose("denied"); });
    document.body.appendChild(banner);
  }

  function wantsSettings() {
    return location.hash === "#cookie-settings";
  }

  function init() {
    var choice = getChoice();
    if (choice === "granted") loadInsightTag();
    if (!choice || wantsSettings()) openBanner();

    document.addEventListener("click", function (e) {
      var el = e.target.closest && e.target.closest('a[href$="#cookie-settings"],[data-cookie-settings]');
      if (el) { e.preventDefault(); openBanner(); }
    });
    window.addEventListener("hashchange", function () { if (wantsSettings()) openBanner(); });
  }

  window.aixConsent = { open: openBanner, get: getChoice };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
