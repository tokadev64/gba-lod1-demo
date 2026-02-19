# CORS プロキシ設計と Cloudflare Workers 実装

**作成日:** 2026-01-27
**セッション:** GitHub Pages で発生した CORS エラーの調査と Cloudflare Workers プロキシによる解決

## 要約

GlobalBuildingAtlas LoD1 Demo（`tokadev64.github.io/gba-lod1-demo`）で「Network error occurred」エラーが発生。Chrome DevTools で調査した結果、GeoServer（`tubvsig-so2sat-vm1.srv.mwn.de`）が CORS ヘッダーを返さないことが原因と判明。Cloudflare Workers を使用した CORS プロキシを設計・実装し、問題を解決するアーキテクチャを構築した。

## 学んだこと（TIL）

### 1. CORS エラーの診断方法

Chrome DevTools MCP を使用してリモートでブラウザのコンソールとネットワークリクエストを確認できる。CORSエラーは `fetch()` 内で `TypeError` として発生し、スタックトレースには「CORS」という文字が出ないため、コンソールのエラーメッセージを直接確認することが重要。

```
Access to fetch at '...' from origin '...' has been blocked by CORS policy:
No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

### 2. Cloudflare Workers の利点

| 項目 | 詳細 |
|------|------|
| 無料枠 | 100,000 リクエスト/日（日次リセット） |
| 実行環境 | V8 ベース、Web 標準 API をそのまま使用可能 |
| レイテンシ | グローバルエッジ実行で低遅延 |
| デプロイ | `wrangler deploy` で即時反映 |

Vercel Functions（月次 100,000 req）より無料枠に余裕がある。

### 3. CORS プロキシの設計パターン

```
[クライアント] → [プロキシ] → [オリジンサーバー]
                    ↓
           CORS ヘッダー付与
```

セキュリティ考慮事項：
- 許可オリジンのホワイトリスト化
- 許可メソッドの制限（GET のみ）
- パス制限（`/geoserver` のみ中継）

### 4. Vite の環境変数

- `VITE_` プレフィックスで定義
- `import.meta.env.VITE_XXX` でアクセス
- 型定義は `vite-env.d.ts` の `ImportMetaEnv` インターフェースに追加

## 決定事項

- [x] Cloudflare Workers を CORS プロキシとして採用
- [x] 環境変数 `VITE_WFS_PROXY_URL` でプロキシ URL を設定可能に
- [x] 開発環境では直接 GeoServer にアクセス（ブラウザ拡張等で回避）

## 次のアクション

- [ ] Cloudflare アカウント作成
- [ ] `wrangler login` で認証
- [ ] `cd worker && npm install && npm run deploy` でデプロイ
- [ ] デプロイ後の URL を `.env` に設定
- [ ] 再ビルドして GitHub Pages にデプロイ
- [ ] 動作確認

## メモ

- GeoServer は TUM（ミュンヘン工科大学）が運営しており、CORS 設定の変更依頼は現実的ではない
- Worker の `observability.enabled = true` でログ監視が容易
- 将来的にデータ量が増えた場合は Cloudflare Workers 有料プラン（$5/月〜）への移行を検討

## 関連ファイル

- `docs/design-cors-proxy.md` - 設計書
- `worker/src/index.ts` - プロキシ実装
- `src/services/wfsClient.ts` - クライアント側修正
