# 公開手順（Cloudflare Pages・GitHub連携）

## 1. Cloudflare 側の接続設定（ユーザー作業）

Cloudflare ダッシュボード → Workers & Pages → 作成 → Pages → 「Git に接続」→ このリポジトリ（rxoxsx2x15-collab/rakuuru-lp）を選択し、以下を設定する。

| 項目 | 値 |
|---|---|
| プロジェクト名 | 例：`rakuuru-lp`（仮URLが `rakuuru-lp.pages.dev` になる） |
| 本番ブランチ | `main` |
| フレームワーク プリセット | なし（None） |
| ビルドコマンド | `exit 0`（公式の静的HTML手順の推奨値。Functions を確実に有効にするため） |
| ビルド出力ディレクトリ | `public` |
| ルートディレクトリ | 空欄（リポジトリ直下。`functions/` を読み込むため） |
| 環境変数 | 今は不要（フォーム接続時に3つ追加。FORM-SETUP.md 参照） |

- `main` 以外のブランチは「プレビュー」としてデプロイされ、`<ブランチ名>.<プロジェクト名>.pages.dev` で確認できる
- `public/` が `main` に入るまでは本番デプロイは失敗する（出力ディレクトリが無いため）。内部ファイルが誤って公開されることはない

## 2. 仮URLでの最終確認（チェックリスト）

- [ ] スマホ実機（iPhone／Android）で全セクションの表示・改行
- [ ] 電話ボタン（FV・各CTA・固定バー）で発信画面が開く
- [ ] LINEボタンで友だち追加画面が開く
- [ ] フォーム送信 → 現状は「送信できませんでした…お電話で」表示になる（未接続のため正常）
- [ ] プライバシーポリシー／サンクスページへのリンク
- [ ] レスポンスヘッダーに `X-Robots-Tag: noindex, nofollow` が付いている
- [ ] GA4の計測は本番ドメイン lp.rakuuru.site でだけ動く（仮URLでは送信されないのが正常）。本番切り替え後に GA4 リアルタイム／DebugView で `tel_click` が既存プロパティ（G-3L027JHR8Q）に届くことを確認

## 3. 本番切り替え前にやること

- GA4測定IDは設定済み（G-3L027JHR8Q）。本番ドメインを変える場合は `config.js` の `GA_ALLOWED_HOSTS` も合わせて変える
- フォーム実送信の接続（Google Apps Script＋Turnstile。手順は FORM-SETUP.md）
- `public/_headers` の noindex 2行を削除
- Cloudflare Pages のカスタムドメインに `lp.rakuuru.site` を追加 → DNS設定
- 旧LPとの A/B テスト（50/50・2〜4週間）の設定

## ローカル確認（制作側）

```bash
npx wrangler pages dev public
```

`http://localhost:8788` で、`_headers` と `functions/` を含めて本番相当の動作を確認できる。

## 2026-12-09 ローカル検証結果

- wrangler pages dev で確認：`/`・thanks・privacy・CSS／JS／画像すべて200。`X-Robots-Tag: noindex, nofollow` 付与を確認
- CLAUDE.md・改訂メモ・preview-*.html・functions のソースは配信されない（存在しないパスは index.html を返す）
- `/thanks.html` は Cloudflare の仕様で `/thanks` へ 308 リダイレクト（フォーム送信後の遷移も問題なし）
- `/api/contact`：必須項目なし→422、正常入力→503（未接続）、画面に電話誘導のエラー文が表示される
- Chromium 360px／1280px：JSエラーなし、横はみ出しなし、画像の読み込み失敗なし
