// らくうる新規LP メインスクリプト（最小構成・ライブラリ不使用）
(function () {
  "use strict";
  var cfg = window.LP_CONFIG || {};
  window.dataLayer = window.dataLayer || [];

  // --- GA4 初期化（実IDが設定され、かつ本番ドメインの場合のみ gtag を読み込む） ---
  var gaId = cfg.GA_MEASUREMENT_ID || "";
  var gaHosts = cfg.GA_ALLOWED_HOSTS || [];
  if (/^G-[A-Z0-9]{4,}$/.test(gaId) && gaId.indexOf("XXXX") === -1 && gaHosts.indexOf(location.hostname) !== -1) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gaId);
    document.head.appendChild(s);
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", gaId);
  }

  // イベント送信：gtag.js では gtag("event", …) の形で送らないと GA4 に届かない（旧LPの tel_click も同じ形）。
  // gtag が無い環境（仮URL・ローカル）では dataLayer に積むだけ（どこにも送信されない）。
  function pushEvent(name, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params || {});
      return;
    }
    var payload = { event: name };
    if (params) {
      for (var k in params) payload[k] = params[k];
    }
    window.dataLayer.push(payload);
  }

  // --- tel_click / line_click ---
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("tel:") === 0) {
      pushEvent("tel_click", { link_url: href, link_text: (a.textContent || "").trim() });
    } else if (href.indexOf("https://lin.ee/") === 0) {
      pushEvent("line_click", { link_url: href, link_text: (a.textContent || "").trim() });
    }
  });

  // --- 動き（信頼系に適合するものだけ・全て滑らかさ優先） ---
  // 方針：JSが無効／未対応でも最終状態がそのまま見える作りにする。
  // 初期状態の「隠す」処理は必ずJS側で行い、HTMLには最終値を静的に書く。
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = typeof window.IntersectionObserver === "function";
  var EASE_OUT = function (t) { return 1 - Math.pow(1 - t, 3); };

  // カウントアップ（信頼帯138件／試算例72万6,000円の2か所だけ）
  function formatCount(v, format) {
    v = Math.round(v);
    if (format === "yen-man") {
      var man = Math.floor(v / 10000);
      var rest = v % 10000;
      if (man > 0) return man + "万" + (rest > 0 ? rest.toLocaleString("ja-JP") + "円" : "円");
      return v.toLocaleString("ja-JP") + "円";
    }
    return v.toLocaleString("ja-JP");
  }
  var counted = new WeakSet();
  function runCountUp(el) {
    if (counted.has(el)) return;
    counted.add(el);
    var target = parseFloat(el.getAttribute("data-count-up")) || 0;
    var format = el.getAttribute("data-format") || "";
    if (reduceMotion || !window.requestAnimationFrame) {
      el.textContent = formatCount(target, format);
      return;
    }
    var DURATION = 1200;
    var start = null;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / DURATION, 1);
      el.textContent = formatCount(target * EASE_OUT(p), format);
      if (p < 1) window.requestAnimationFrame(frame);
      else el.textContent = formatCount(target, format);
    }
    window.requestAnimationFrame(frame);
  }

  // 金額バー（試算例：画面に入ったら幅を伸ばす。初期幅はHTMLの最終値）
  var barred = new WeakSet();
  function runBar(el) {
    if (barred.has(el)) return;
    barred.add(el);
    el.style.width = (el.getAttribute("data-bar") || "0") + "%";
  }

  // 出現（フェード＋小さな移動12px・0.9秒・イージング長め。FV内は対象外）
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".rv"));
  revealEls.forEach(function (el) {
    // 同じ親の中では順番に少しずつ遅らせる（スタッガー）
    var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) {
      return c.classList && c.classList.contains("rv");
    });
    var idx = sibs.indexOf(el);
    el.setAttribute("data-rv-delay", String(Math.min(idx, 3) * 70));
  });
  var revealed = new WeakSet();
  function reveal(el) {
    if (revealed.has(el)) return;
    revealed.add(el);
    el.style.transitionDelay = (el.getAttribute("data-rv-delay") || "0") + "ms";
    el.style.opacity = "1";
    el.style.transform = "translateY(0)";
    window.setTimeout(function () {
      el.style.transition = "";
      el.style.transitionDelay = "";
      el.style.transform = "";
    }, 1100);
  }

  var countEls = Array.prototype.slice.call(document.querySelectorAll("[data-count-up]"));
  var barEls = Array.prototype.slice.call(document.querySelectorAll("[data-bar]"));

  function activate(el) {
    if (el.classList && el.classList.contains("rv")) reveal(el);
    if (el.hasAttribute && el.hasAttribute("data-count-up")) runCountUp(el);
    if (el.hasAttribute && el.hasAttribute("data-bar")) runBar(el);
    // 信頼帯など、子要素にカウント対象を持つ場合
    el.querySelectorAll && el.querySelectorAll("[data-count-up]").forEach(runCountUp);
    el.querySelectorAll && el.querySelectorAll("[data-bar]").forEach(runBar);
  }

  if (reduceMotion || !hasIO) {
    // 動きを止める設定／未対応環境では、最初から最終状態を表示する
    countEls.forEach(runCountUp);
    barEls.forEach(runBar);
  } else {
    // JSが動く場合だけ初期状態を隠す（JS無効時は最初から見える）
    revealEls.forEach(function (el) {
      el.style.opacity = "0";
      el.style.transform = "translateY(12px)";
      el.style.transition = "opacity .9s cubic-bezier(.22,.61,.36,1), transform .9s cubic-bezier(.22,.61,.36,1)";
    });
    barEls.forEach(function (el) { el.style.width = "0%"; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          activate(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    var watched = new WeakSet();
    revealEls.concat(countEls, barEls).forEach(function (el) {
      // バー・数字は、それ自体か rv な親のどちらかで監視する
      var target = el;
      if (!el.classList.contains("rv")) {
        var p = el.closest(".rv");
        if (p) target = p;
      }
      if (!watched.has(target)) { watched.add(target); io.observe(target); }
      // 監視対象が数字・バー自体でない場合は、親の activate で拾う
      if (target !== el && !watched.has(el)) { /* 親経由で activate される */ }
    });
    // 保険：プレビュー環境などで IO が発火しなくても、数秒後には全て最終状態へ
    window.setTimeout(function () {
      revealEls.forEach(reveal);
      countEls.forEach(runCountUp);
      barEls.forEach(runBar);
    }, 3000);
  }

  // --- FAQアコーディオン（高さを滑らかに開閉。JS無効時は details の標準動作） ---
  if (!reduceMotion) {
    document.querySelectorAll(".faq details").forEach(function (details) {
      var summary = details.querySelector("summary");
      var panel = details.querySelector(".a");
      if (!summary || !panel) return;
      var animating = false;
      summary.addEventListener("click", function (e) {
        e.preventDefault();
        if (animating) return;
        animating = true;
        panel.style.overflow = "hidden";
        if (!details.open) {
          details.open = true;
          panel.style.height = "0px";
          void panel.offsetHeight;
          panel.style.transition = "height .38s cubic-bezier(.22,.61,.36,1)";
          panel.style.height = panel.scrollHeight + "px";
          panel.addEventListener("transitionend", function te() {
            panel.removeEventListener("transitionend", te);
            panel.style.height = "";
            panel.style.transition = "";
            panel.style.overflow = "";
            animating = false;
          });
        } else {
          panel.style.height = panel.scrollHeight + "px";
          void panel.offsetHeight;
          panel.style.transition = "height .38s cubic-bezier(.22,.61,.36,1)";
          panel.style.height = "0px";
          panel.addEventListener("transitionend", function te() {
            panel.removeEventListener("transitionend", te);
            details.open = false;
            panel.style.height = "";
            panel.style.transition = "";
            panel.style.overflow = "";
            animating = false;
          });
        }
      });
    });
  }

  // --- Turnstile（迷惑送信対策）：サイトキーが設定されている場合だけ読み込む ---
  var tsBox = document.getElementById("turnstile-box");
  var tsWidget = null;
  if (tsBox && cfg.TURNSTILE_SITE_KEY) {
    window.onTurnstileLoad = function () {
      tsWidget = window.turnstile.render(tsBox, {
        sitekey: cfg.TURNSTILE_SITE_KEY,
        appearance: "interaction-only", // 確認が必要な人にだけ枠を表示する
        language: "ja"
      });
    };
    var ts = document.createElement("script");
    ts.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad";
    ts.async = true;
    ts.defer = true;
    document.head.appendChild(ts);
  }

  // --- フォーム送信 ---
  var form = document.getElementById("consult-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var btn = form.querySelector(".submit-btn");
      btn.disabled = true;
      btn.textContent = "送信中…";

      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });

      fetch(cfg.FORM_ENDPOINT || "/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (res) {
          if (!res.ok) throw new Error("send failed");
          sessionStorage.setItem("lp_form_submitted", "1");
          window.location.href = "thanks.html";
        })
        .catch(function () {
          // 送信基盤が未接続の環境（ローカル確認等）でも流れを確認できるよう、
          // 実接続まではエラー表示にする。接続後はこの分岐に入らない。
          btn.disabled = false;
          btn.textContent = "送信する";
          if (tsWidget !== null && window.turnstile) window.turnstile.reset(tsWidget);
          var err = document.getElementById("form-error");
          if (err) err.hidden = false;
        });
    });
  }

  // --- サンクスページ：送信フローを経た場合のみ form_submit を発火 ---
  if (document.body && document.body.classList.contains("thanks-page")) {
    if (sessionStorage.getItem("lp_form_submitted") === "1") {
      pushEvent("form_submit", { form_id: "consult-form" });
      sessionStorage.removeItem("lp_form_submitted");
    }
  }
})();
