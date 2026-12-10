/**
 * らくうる新規LP 相談フォームの受け取り口（Google Apps Script）
 *
 * 役割：LP（Cloudflare）から届いた相談内容を
 *   1. このスプレッドシートの「相談一覧」シートに1行ずつ記録し
 *   2. 通知先アドレスへメールで知らせる
 *
 * 設置方法は FORM-SETUP.md を参照。
 * 合言葉はこのファイルに直接書かず、「プロジェクトの設定 → スクリプト プロパティ」に
 *   SHARED_SECRET … Cloudflare 側の GAS_SHARED_SECRET と同じ値
 * として登録する（このコードを人に見せても合言葉が漏れないようにするため）。
 */

var NOTIFY_TO = "rakuuru201@gmail.com";
var SHEET_NAME = "相談一覧";
var HEADERS = ["受付日時", "お名前", "電話番号", "物件のエリア", "物件の種別", "連絡希望の時間帯", "相談内容"];

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var secret = PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
    if (!secret || data.secret !== secret) {
      return reply_({ ok: false, error: "unauthorized" });
    }

    var row = [
      data.submitted_at || new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }),
      data.name, data.phone, data.area, data.type, data.contact_time || "指定なし", data.message || "なし"
    ].map(safeCell_);

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet_().appendRow(row);
    } finally {
      lock.releaseLock();
    }

    MailApp.sendEmail({
      to: NOTIFY_TO,
      subject: "【LP相談】" + (data.name || "") + " 様（" + (data.area || "") + "・" + (data.type || "") + "）",
      body: [
        "らくうる新規LPの無料相談フォームから送信がありました。",
        "",
        "受付日時：" + row[0],
        "お名前：" + data.name,
        "電話番号：" + data.phone,
        "物件のエリア：" + data.area,
        "物件の種別：" + data.type,
        "連絡希望の時間帯：" + (data.contact_time || "指定なし"),
        "相談内容：",
        data.message || "なし",
        "",
        "※記録はスプレッドシート「" + SpreadsheetApp.getActiveSpreadsheet().getName() + "」にもあります。"
      ].join("\n")
    });

    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: "server_error" });
  }
}

// 動作確認用：スクリプトエディタで実行すると、テスト行の記録とテストメールの送信を行う
function testSend() {
  var secret = PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
  var res = doPost({ postData: { contents: JSON.stringify({
    secret: secret, name: "テスト 太郎", phone: "090-0000-0000", area: "札幌市", type: "戸建て",
    contact_time: "午前中", message: "これはテスト送信です。"
  }) } });
  Logger.log(res.getContent());
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

// 「=」などで始まる値が数式として動かないようにする
function safeCell_(v) {
  var s = String(v == null ? "" : v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
