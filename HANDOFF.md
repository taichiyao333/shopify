# 法人・AIサーバーEC テーマ 整理資料（2026-12-13 時点）

## 1. 現在の状態
- Shopify OS 2.0 テーマとして完成（`shopify theme check` エラー0件、JS構文チェックOK、表示・動作テスト107項目合格、375／430／1200px で横はみ出しなし）
- 納品物：`Sever_shopify.zip`（テーマ一式＋商品CSV＋商品画像＋各種資料）
- GitHub（taichiyao333/shopify）へのプッシュは権限エラー（403）で未完了。Claude の GitHub アプリにリポジトリへのアクセス許可が必要

## 2. 販売者情報（テーマ設定 → 販売者情報 で変更可）
| 項目 | 内容 |
|---|---|
| 会社名 | メタデータラボ株式会社 |
| 住所 | 〒541-0052 大阪府大阪市中央区安土町1丁目7番20号 新トヤマビル新館4F |
| 問い合わせ | info@metadatalab.net（メールのみ。電話は非表示） |
| お支払い | 請求書払い（銀行振込・前払い）／クレジットカード。掛け払いは非対応 |
| 納期 | ご発注から3〜4週間が目安（パーツの入手状況により変動） |
| 電話番号・インボイス登録番号 | 未入力（空欄の間は表示されません） |
| 見積書 | 有効期限14日、番号の頭文字「QT」、消費税10% |

## 3. 商品一覧（13商品・29バリエーション）
### 価格掲載あり（カートに入れられる）
| 型番 | GPU | CPU | メモリ | ストレージ | 電源 | 税抜 | 税込 |
|---|---|---|---|---|---|---|---|
| MDL-AM5-9950X3D-S1 | RTX PRO 6000 Max-Q ×1 | Ryzen 9 9950X3D | 96GB DDR5 | 4TB NVMe | 1200W | 3,983,080円 | 4,381,388円 |
| MDL-AM5-9950X3D | RTX PRO 6000 Max-Q ×2 | Ryzen 9 9950X3D | 192GB DDR5（96GB×2） | 8TB NVMe（4TB×2） | 1200W | 7,573,060円 | 8,330,366円 |
| MDL-WRX90-9975WX-A | RTX PRO 6000 WS Edition ×1 | Threadripper PRO 9975WX | 256GB DDR5 ECC（64GB×4） | 2TB＋4TB NVMe | 1200W | 6,312,903円 | 6,944,193円 |
| MDL-WRX90-9975WX-B | RTX PRO 6000 WS Edition ×2 | Threadripper PRO 9975WX | 512GB DDR5 ECC（64GB×8） | 2TB＋8TB NVMe | 1200W ×2（計2400W） | 11,061,014円 | 12,167,115円 |

### お見積り（価格「お見積り」表示・見積依頼メールボタン）
| 商品 | 内容 | 税制 |
|---|---|---|
| MDL-AM5-9950X3D-W1 | RTX PRO 6000 WS Edition ×1／10GbE | 証明書取得済 |
| KR9288-E3-MD1 | HGX B300 8GPU・EPYC 9555 ×2・10U | 証明書取得済 |
| SYS-822GS-NB3RT-MD1 | HGX B300 8GPU・Xeon 6700 ×2・8U | 証明書取得済 |
| PRサーバー シリーズ | RTX PRO 6000 Server Edition ×4／×8・6U（Intel/AMD × 3グレード × GPU4/8 = 12構成） | 取得予定 |
| MDL-GB10-AS／GB／MS／HP／DL | GB10 Grace Blackwell。ベース機のメーカー別に5商品（ASUS／GIGABYTE／MSI／HP／Dell）、それぞれ統合メモリ 128GB／64GB を選択 | 取得予定 |

## 4. サイト構成
| ページ | 主な内容 |
|---|---|
| トップ（index） | ヒーロー（バッジ3つ・CTA2つ・クラウドGPUとの2年コスト比較）、POINT01 節税（シミュレーターへのリンク）、POINT02 国内自社ラボ組立の安心、用途別ランキング（タブ3つ）、保守・サポート（センドバック3年・オンサイト・エージング証明）、FAQ、CTA |
| 商品ページ | スペック表、保守プラン選択、税抜/税込の合計と消費電力をリアルタイム表示、見積書PDF発行（宛名入力・A4印刷）、請求書払い・銀行振込・ボリュームディスカウントの案内 |
| カスタマイズデモ（product.server-ai／server-business／server-ws） | CPU・GPU枚数・ECCメモリ・RAID1 SSD・データ用ストレージ・OS（WS2025+CAL／Ubuntu+Docker/CUDA）・保守を選べるカスタマイズUI |
| カート | 税抜・消費税・税込の内訳、オプションを本体の下にまとめて表示、法人向け支払い案内 |
| ローカルLLM特設ページ（/pages/local-llm） | ローカルLLMとは（クラウドAIとの比較）、96GBの意味（AIの大きさと必要メモリ）、できること6例、検証事例（ブロックで追加）、おすすめ4機種、導入の流れ、FAQ |
| 節税シミュレーター（/pages/tax-simulator） | 即時償却と税額控除（10%／7%）の比較、機種のプリセット、商品ページから価格を引き継ぎ |

## 5. Shopify への導入手順
1. テーマ：「オンラインストア → テーマ → テーマを追加 → ZIPファイルをアップロード」
2. メタフィールド定義を4つ作成（spec_table／spec_summary／lead_time／max_watts）※詳細は `products_import/README.md`
3. `products_import/products.csv` をインポート（既に取り込み済みなら「上書き」にチェック）
4. `products_import/images/` の画像を各商品に登録
5. タグ条件の自動コレクションを作り、ランキングのタブに割り当て（AI推論／CG・映像／GPUサーバー）
6. ページ「節税シミュレーター」をハンドル `tax-simulator`、テンプレート `page.tax-simulator` で作成
7. ページ「RTX PRO 6000 Blackwell でできること」をハンドル `local-llm`、テンプレート `page.local-llm` で作成

## 6. 要確認事項
- インボイス登録番号が未入力（見積書・カートに表示したい場合は入力してください）
- 保守期間の表記：カタログの WRX90 は「初年度無償保証」、サイトは「センドバック3年標準」
- カタログとの差：WRX90 の GPU 表記（Workstation／Server Edition）、AM5 の OS（Windows 11 Home）とメモリ構成
- 電源ユニットのメーカー・型番は未記載（採用機種が決まれば追記）
- 「最短5営業日出荷」の表記はサイト全体から削除済み
- ローカルLLM特設ページの検証事例（gpurental.jp の X 記事）が未入力
- GitHub への反映（アクセス許可後にプッシュ）
