// ============================================================
// らくうる新規LP 設定値（計測まわりはここ1か所に集約）
// GA4測定ID：旧LPと同じ既存プロパティ。GA_ALLOWED_HOSTS 以外のドメインでは gtag を読み込まない。
// ============================================================
window.LP_CONFIG = {
  GA_MEASUREMENT_ID: "G-3L027JHR8Q", // 旧LP（rakuuru.site/lp/sapporo/）と同じ既存プロパティ（2026-12-10 ユーザー確認）
  // 計測を動かすドメイン。仮URL（*.pages.dev）での確認操作が広告のコンバージョンに混ざらないよう、本番ドメインだけに限定する
  GA_ALLOWED_HOSTS: ["lp.rakuuru.site"],
  TEL_NUMBER_DISPLAY: "0120-785-228",
  TEL_LINK: "tel:0120785228",
  LINE_URL: "https://lin.ee/uckEzbt",
  FORM_ENDPOINT: "/api/contact",
  // Turnstile（迷惑送信対策）のサイトキー。公開してよい値。空の間は読み込まない。
  TURNSTILE_SITE_KEY: ""
};
