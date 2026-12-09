// ============================================================
// らくうる新規LP フォーム送信処理（Cloudflare Pages Functions）
// パス: /api/contact
//
// スケルトン。実送信は未接続。
// 本番接続時に行うこと:
// 1. Turnstile のトークン検証（env.TURNSTILE_SECRET_KEY）
// 2. メール送信（送信先は rakuuru201@gmail.com）
// - 例: Resend / MailChannels 等の送信サービスを env 経由で呼ぶ
// 送信処理は sendNotification() の中身を差し替えるだけで接続できる形にしてある。
// ============================================================

const NOTIFY_TO = "rakuuru201@gmail.com";

async function sendNotification(env, data) {
// TODO: ここに実送信を実装する（未接続の間は false を返す）
// 例（Resend想定）:
// const res = await fetch("https://api.resend.com/emails", {
// method: "POST",
// headers: {
// "Authorization": `Bearer ${env.RESEND_API_KEY}`,
// "Content-Type": "application/json"
//},
// body: JSON.stringify({
// from: env.MAIL_FROM,
// to: [NOTIFY_TO],
// subject: "無料相談フォームからの送信",
// text: formatBody(data)
//})
//});
// return res.ok;
return false;
}

function formatBody(d) {
return [
"お名前: " + (d.name || ""),
"電話番号: " + (d.phone || ""),
"物件のエリア: " + (d.area || ""),
"物件の種別: " + (d.type || ""),
"連絡希望の時間帯: " + (d.contact_time || "指定なし"),
"相談内容: " + (d.message || "なし")
].join("\n");
}

export async function onRequestPost(context) {
const { request, env} = context;
let data;
try {
data = await request.json();
} catch (e) {
return new Response(JSON.stringify({ ok: false, error: "invalid_json"}), {
status: 400, headers: { "Content-Type": "application/json"}
});
}

// 必須4項目のサーバー側チェック
const required = ["name", "phone", "area", "type"];
const missing = required.filter((k) =>!data[k] || String(data[k]).trim() === "");
if (missing.length) {
return new Response(JSON.stringify({ ok: false, error: "missing_fields", fields: missing}), {
status: 422, headers: { "Content-Type": "application/json"}
});
}

const sent = await sendNotification(env, data);
if (!sent) {
// 未接続時はこちら。接続後は送信成功で 200 を返す。
return new Response(JSON.stringify({ ok: false, error: "mail_not_connected"}), {
status: 503, headers: { "Content-Type": "application/json"}
});
}
return new Response(JSON.stringify({ ok: true}), {
status: 200, headers: { "Content-Type": "application/json"}
});
}
