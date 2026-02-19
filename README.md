# GlobalBuildingAtlas LoD1 Demo Map

GlobalBuildingAtlas の WFS API から LoD1 建物データを取得し、MapLibre GL JS で 3D 表示するデモアプリケーション。

## 技術スタック

- **ランタイム**: Deno
- **フロントエンド**: Vue 3 + Vite + MapLibre GL JS
- **サーバー**: Hono (Deno Deploy)
- **テスト**: Deno test + fast-check (PBT)
- **リンター/フォーマッター**: Biome
- **パッケージ管理**: Devbox

## 開発環境の構築

### 前提条件

[Devbox](https://www.jetify.com/devbox) がインストールされていること。

```bash
# macOS / Linux
curl -fsSL https://get.jetify.com/devbox | bash
```

### セットアップ

```bash
# リポジトリをクローン
git clone https://github.com/tokadev64/gba-lod1-demo.git
cd gba-lod1-demo

# Devbox シェルに入る（Deno + Biome が自動で使用可能になる）
devbox shell

# 依存パッケージをインストール
deno install
```

### 開発サーバーの起動

```bash
# Devbox シェル内で
deno task dev
```

`http://localhost:3000` でアプリが起動します。
開発時は Vite の proxy 機能により `/api/wfs` → GeoServer への転送が自動で行われます。

### 利用可能なコマンド

```bash
# 開発サーバー
deno task dev

# プロダクションビルド
deno task build

# プロダクションサーバー（ビルド後）
deno task serve

# テスト実行
deno task test

# リンター
deno task lint

# リンター（自動修正）
deno task lint:fix

# フォーマッター
deno task fmt
```

Devbox のスクリプトでも同じコマンドを実行できます:

```bash
devbox run dev
devbox run test
devbox run lint
```

## アーキテクチャ

```
ブラウザ → GitHub Pages (静的ファイル配信)
             └── fetch('/api/wfs')
                    ↓ CORS
                 Deno Deploy (Hono WFS プロキシ)
                    ↓
                 GeoServer (WFS API)
```

- **フロントエンド**: GitHub Pages で Vue 3 静的ファイルを配信
- **バックエンド**: Deno Deploy で Hono WFS プロキシを配信（CORS 対応済み）
- **開発時**: Vite の dev server proxy で `/api/wfs` → GeoServer へ直接転送（CORS 不要）

## テスト

fast-check によるプロパティベーステスト (PBT) を採用しています。

```bash
deno task test
```

| テスト対象 | テスト内容 |
|-----------|-----------|
| `buildWfsParams` | WFS パラメータ構築の不変条件 |
| `getCacheKey` | キャッシュキーの冪等性・精度 |
| `buildProxyTargetUrl` | プロキシ URL 構築の正しさ |
| `validateWfsParams` | WFS リクエスト種別の検証 |
| `checkRateLimit` | IP ベースのレート制限 |

## ライセンス

MIT
