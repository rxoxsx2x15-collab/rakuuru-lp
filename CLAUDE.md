# らくうる新規LP（静的HTML）

札幌の不動産買取「らくうる」の新規ランディングページ。静的HTML＋CSS＋JSで構築し、Cloudflare Pages で公開予定。既存の広告運用（Google広告）の計測を壊さないことが最優先。

## 構成
- 公開されるのは `public/` の中だけ（Cloudflare Pages の出力ディレクトリ）。CLAUDE.md・改訂メモ・プレビュー版は公開対象外
- `public/index.html` — LP本体（全10セクション＋会社情報フッター＋下部固定CTAバー）
- `public/thanks.html` — フォーム送信後のサンクス（noindex）
- `public/privacy.html` — プライバシーポリシー（本文は暫定、正式本文待ち）
- `public/assets/style.css` / `main.js` / `config.js`（GA4測定IDなどの設定値は config.js に集約。GA4は旧LPと同じ G-3L027JHR8Q。計測は本番ドメイン lp.rakuuru.site でだけ動く）
- `public/_headers` — 仮URL確認中の全ページ noindex（本番切り替え時に外す）
- `functions/api/contact.js` — フォーム送信用の Cloudflare Pages Functions（リポジトリ直下に置く）。入力チェック→Turnstile確認→Google Apps Script へ転送。環境変数が未設定の間は503を返して電話誘導を表示
- `gas/Code.gs` — フォームの受け取り口（Apps Script。スプレッドシート記録＋rakuuru201@gmail.com へ通知）。合言葉はコードに書かずスクリプトプロパティへ
- `FORM-SETUP.md` — フォーム接続の手順（ユーザーが行う作業。未実施）
- `tools/build-preview.py` — preview-single.html の再生成（`python3 tools/build-preview.py`）
- `preview-single.html` — CSS／JS／画像をインライン化した単一ファイルのプレビュー版（本体を変更したら再生成すること）
- `preview-font-a/b/c.html` — フォント比較案（保留中。本体には未反映）
- `REVISION-MEMO-*.md` — 各改訂の記録（変更理由と検証内容）
- `DEPLOY.md` — Cloudflare Pages の接続設定と公開手順

## 絶対に守ること
- 計測：電話リンクのクリックで GA4 に `tel_click` を送る設計。既存プロパティへ同名イベントを送ることが前提（別プロパティにすると広告のコンバージョン学習がリセットされる）
- CTAの並びは全箇所「電話／LINE／フォーム」で統一。電話 `tel:0120785228`、LINE `https://lin.ee/uckEzbt`
  - フォーム直下には電話／LINEボタンを置かない（2026-12-10 ユーザー決定）。フォームの後の電話・LINEのCTAはフッターのCTAブロックに一本化する。並び（電話→LINE）はフッターでも維持
- 宅建免許番号は「北海道知事 石狩（3）第8215号」（8125は誤り）
- 実在しない数字（残り枠・カウントダウン・申し込み通知など）は使わない。「最大50%」という表現は使わない（先渡しの割合は約束しない方針）
- 文案の確定事項を勝手に変えない。主見出しは「提示額が、そのまま手残りです。」、信頼数字は「グループ全体で、昨年（1月〜12月）買取決済 138件」
- 価格・広告設定・公開（デプロイ）に関する変更は、必ずユーザーの確認を取ってから

## デザインの確定事項
- フォントは当面 Noto Sans JP のまま（柔らかいフォントへの差し替えは2026-12-04に「一旦ステイ」で保留。比較案は preview-font-a/b/c.html）
- 本文17px・行間1.8、数字は tabular-nums。補助グレーのコントラストは design-defaults 基準（4.5:1以上）を守る
- 動きは REVISION-MEMO-2026-12-03-2.md の採用範囲のみ（カウントアップ、試算バー、滑らかなアコーディオン、改良版フェードアップ、FVのブロブ）。派手な背景アニメや点滅・脈動は入れない。全てに prefers-reduced-motion 対応とフォールバックを付ける
- スマホ幅（360〜430px）の改行制御：文節スパン `.ph` と数字保護 `.nb` の仕組みを崩さない（REVISION-MEMO-2026-12-03-3.md 参照）

## 現在の状態と残作業
- 制作は完了し、改訂第3弾まで反映済み（git履歴参照）
- 残りはユーザー側の素材・確認待ち：買取事例3件の元データ（旧LPの買取実績9件から選ぶか検討中）、買取エリアを旧LP（千歳・小樽・当別・道内各地まで）に合わせるか、プライバシーポリシー正式本文
- 公開手順（未実施）：Cloudflare Pages へデプロイ → 仮URLで最終確認 → フォーム実送信の接続（FORM-SETUP.md の手順。コードは用意済み）→ DNS設定で lp.rakuuru.site を向ける → 旧LPとA/Bテスト（50/50・2〜4週間）
- 関連計画：コラムSEO施策は別途計画中（~/workspace/google_ads/lp-column-seo-plan-2026-12-04.md、本体とは分離）

## 作業の進め方
- 修正は対象セクションに閉じて行い、修正後に preview-single.html を再生成する
- 変更は git コミットで履歴を残す（コミットメッセージは日本語で変更内容が分かるように）
- 大きな方針変更（構成・文案・デザインの方向）は、先にユーザーへ相談してから着手する
- 調べ物（Web調査・事例調査・仕様確認など）は必ずサブエージェントで行う
- 送信（git push・公開・メール等）の後は、必ず送信結果を読み直して再確認する
- `.claude/settings.json` の hook：全ツール呼び出しの前に別AIが上記「絶対に守ること」に照らしてチェックし、git push の後には別AIが送信内容を再確認する
