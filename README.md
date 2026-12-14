# Server Pro B2B - 法人・AIサーバー販売 Shopify テーマ

法人・AI開発者・医療機関向けの、サーバー／ワークステーション専門EC用 Shopify Online Store 2.0 テーマです。

## 構成
| 種別 | ファイル | 内容 |
|---|---|---|
| LP | `sections/server-hero-banner.liquid` | ファーストビュー・3つの強みバッジ・CTA・クラウドGPU 2年コスト比較 |
| LP | `sections/server-ranking.liquid` + `snippets/ranking-card.liquid` | 用途別3タブのランキング |
| LP | `sections/server-support-info.liquid` | センドバック／オンサイト保守・保守フロー・エージング実施証明 |
| LP | `sections/server-faq.liquid` / `sections/server-cta.liquid` | 稟議FAQ・見積相談CTA |
| 商品 | `sections/main-server-product.liquid` | 構成カスタマイズ・リアルタイム合計（税抜/税込）・消費電力・見積モーダル |
| JS | `assets/server-configurator.js` | 金額・電力・型番計算、カート投入 |
| JS | `assets/quote-generator.js` | 御見積書（社内稟議用）の生成・印刷／PDF |
| JS | `assets/theme.js` | ナビ・タブ・コスト比較・ギャラリー |
| カート | `sections/main-cart.liquid` + `snippets/b2b-payment-notice.liquid` | 税抜/税込表示・請求書払い／ボリュームディスカウント案内 |

| 節税 | `sections/tax-simulator.liquid` + `assets/tax-simulator.js` | 中小企業経営強化税制（A類型）節税シミュレーター |

テンプレート：`index.json` / `page.server-lp.json` / `page.tax-simulator.json` / `product.json`（カタログ機種・固定構成）/ `product.server-ai.json`（AIサーバーカスタマイズ）/ `product.server-business.json`（基幹・病院カスタマイズ）/ `product.server-ws.json`（CAE/3DCG カスタマイズ）ほか。

**カタログ商品の登録：`products_import/README.md` を参照してください（CSV・画像・メタフィールド定義の手順）。**

## セットアップ
1. `shopify theme push --unpublished` でアップロード
2. テーマ設定 →「見積書・発行元情報」で会社名・住所・登録番号・社印を設定
3. テーマ設定 →「法人取引・お支払い」で窓口情報を設定
4. ランキングの各タブにコレクションを割り当て（未設定の間はデモデータを表示）
5. 商品に用途別テンプレートを割り当て、カスタマイズ ブロックの選択肢を編集
   - 書式：`ラベル | 追加価格(税抜) | 消費電力W | 型番コード | アドオンバリアントID`
   - **アドオンバリアントIDを設定すると、オプション価格が正しくチェックアウト金額に反映されます**（未設定時は差額を注文プロパティに記載）
6. 任意のメタフィールド：`custom.spec_summary`（カードのスペック・複数行）、`custom.spec_table`（`項目|内容` 複数行）、`custom.lead_time`（納期）、`custom.max_watts`（最大消費電力W）
7. 商品タグ：`tax-incentive`（A類型 証明書取得済）、`tax-incentive-pending`（取得予定）、`quote-only`（価格お見積り・メール依頼）、`badge:売れ筋No.1`（カードバッジ）
8. 節税シミュレーター：ページ（ハンドル `tax-simulator`）を作成し、テンプレート `page.tax-simulator` を割り当て

## 検証
```bash
shopify theme check --path .
```
```bash
node --check assets/*.js
```

詳細な設計判断は `DECISIONS.md` を参照してください。
