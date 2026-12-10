// ============================================================
// らくうる新規LP フォーム送信処理（Cloudflare Pages Functions）
// パス: /api/contact
//
// 流れ：入力チェック → Turnstile（迷惑送信対策）の検証 → Google Apps Script へ転送
//       （Apps Script 側で rakuuru201@gmail.com へメール送信＋スプレッドシートに記録）
//
// Cloudflare Pages の「設定 → 変数とシークレット」に次の3つを登録すると動き出す。
//   GAS_WEBHOOK_URL      … Apps Script を「ウェブアプリ」として公開したときの URL
//   GAS_SHARED_SECRET    … Apps Script 側と同じ合言葉（長いランダム文字列）
//   TURNSTILE_SECRET_KEY … Turnstile のシークレットキー
// 3つのどれかが無い間は、これまでどおり 503 を返し、画面には電話への案内が出る。
// 手順の詳細は FORM-SETUP.md を参照。
// ============================================================

const AREAS = ["札幌市", "北広島市", "恵庭市", "江別市", "石狩市", "その他"];
const TYPES = ["マンション", "戸建て", "土地", "その他"];
const TIMES = ["", "午前中", "午後", "夕方", "いつでもよい"];

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function str(v, max) {
  return String(v == null ? "" : v).replace(/\r\n?/g, "\n").trim().slice(0, max);
}

// 入力を整え、不正なら理由の一覧を返す
function normalize(raw) {
  const d = {
    name: str(raw.name, 100),
    phone: str(raw.phone, 30),
    area: str(raw.area, 20),
    type: str(raw.type, 20),
    contact_time: str(raw.contact_time, 20),
    message: str(raw.message, 2000)
  };
  const errors = [];
  if (!d.name) errors.push("name");
  if (!/^[0-9０-９+\-－ー() （）]{8,30}$/.test(d.phone)) errors.push("phone");
  if (!AREAS.includes(d.area)) errors.push("area");
  if (!TYPES.includes(d.type)) errors.push("type");
  if (!TIMES.includes(d.contact_time)) errors.push("contact_time");
  return { d, errors };
}

async function verifyTurnstile(token, secret, ip) {
  if (!token) return false;
  const body = new FormData();
  body.append("secret", secret);
  body.append("response", token);
  if (ip) body.append("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const out = await res.json();
    return out.success === true;
  } catch (e) {
    return false;
  }
}

async function forwardToGas(env, d) {
  const submittedAt = new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    // Apps Script のウェブアプリは応答前に別URLへ転送（リダイレクト）するため、follow で受け取る
    const res = await fetch(env.GAS_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret: env.GAS_SHARED_SECRET, submitted_at: submittedAt, ...d }),
      redirect: "follow",
      signal: ctrl.signal
    });
    if (!res.ok) return false;
    const out = await res.json().catch(() => null);
    return !!(out && out.ok === true);
  } catch (e) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let raw;
  try {
    raw = await request.json();
  } catch (e) {
    return json({ ok: false, error: "invalid_json" }, 400);
  }
  if (!raw || typeof raw !== "object") return json({ ok: false, error: "invalid_json" }, 400);

  const { d, errors } = normalize(raw);
  if (errors.length) return json({ ok: false, error: "invalid_fields", fields: errors }, 422);

  // 未接続（設定が揃っていない）間は、これまでどおり電話へ案内する
  if (!env.GAS_WEBHOOK_URL || !env.GAS_SHARED_SECRET || !env.TURNSTILE_SECRET_KEY) {
    return json({ ok: false, error: "mail_not_connected" }, 503);
  }

  const human = await verifyTurnstile(
    str(raw["cf-turnstile-response"], 2048),
    env.TURNSTILE_SECRET_KEY,
    request.headers.get("CF-Connecting-IP")
  );
  if (!human) return json({ ok: false, error: "turnstile_failed" }, 403);

  const sent = await forwardToGas(env, d);
  if (!sent) return json({ ok: false, error: "send_failed" }, 502);

  return json({ ok: true }, 200);
}
