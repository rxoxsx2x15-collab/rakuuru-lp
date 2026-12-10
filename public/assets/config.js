// ============================================================
// らくうる新規LP 設定値（計測まわりはここ1か所に集約）
// GA4測定ID：既存プロパティの流用確定時に、実IDへ差し替えること。
// プレースホルダのままでは gtag は読み込まれない（計測だけ無効な状態）。
// ============================================================
window.LP_CONFIG = {
  GA_MEASUREMENT_ID: "G-XXXXXXXXXX", // ← 実IDに差し替え（例: G-ABC1234567）
  TEL_NUMBER_DISPLAY: "0120-785-228",
  TEL_LINK: "tel:0120785228",
  LINE_URL: "https://lin.ee/uckEzbt",
  FORM_ENDPOINT: "/api/contact",
  // Turnstile（迷惑送信対策）のサイトキー。公開してよい値。空の間は読み込まない。
  TURNSTILE_SITE_KEY: ""
};
