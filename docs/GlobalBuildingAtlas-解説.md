# GlobalBuildingAtlas 詳細解説

> ミュンヘン工科大学（TUM）が公開した、地球上27.5億棟の建物を網羅する世界初の包括的LoD1 3Dモデルデータセット

## 目次

1. [概要](#概要)
2. [プロジェクトの背景と意義](#プロジェクトの背景と意義)
3. [データセット構成](#データセット構成)
4. [技術的手法](#技術的手法)
5. [リポジトリ構造](#リポジトリ構造)
6. [データアクセス方法](#データアクセス方法)
7. [精度と評価](#精度と評価)
8. [応用分野](#応用分野)
9. [ライセンス](#ライセンス)
10. [参考リンク](#参考リンク)

---

## 概要

**GlobalBuildingAtlas（GBA）** は、ドイツのミュンヘン工科大学（Technical University of Munich, TUM）の研究チームが開発・公開した、世界規模の建物データセットです。2025年にEarth System Science Data（ESSD）誌に発表されました。

### 主要な数値

| 項目 | 数値 |
|------|------|
| 総建物数 | **27.5億棟**（2.75 billion） |
| LoD1 3Dモデル数 | 26.8億棟（97%） |
| 総建物面積 | 5,066.4億 m² |
| 総建物体積 | 2.85兆 m³ |
| 空間解像度 | 3m × 3m |
| 基準年 | 2019年 |

従来の最大のグローバルデータセット（約17億棟）を**10億棟以上**上回り、解像度も**30倍**向上しています。

---

## プロジェクトの背景と意義

### なぜ建物の3Dデータが重要か

建物データは、以下の分野で不可欠な基盤情報です：

- **気候研究**: 都市のヒートアイランド効果、エネルギー消費推定
- **防災計画**: 地震・洪水被害予測、避難計画策定
- **都市計画**: インフラ整備、人口密度分析
- **持続可能な開発目標（SDGs）**: 指標11「住み続けられるまちづくり」の評価

### 従来の課題

これまでのグローバル建物データセットには以下の制約がありました：

1. **不完全なカバレッジ**: 発展途上国や農村部のデータ欠損
2. **低解像度**: 90m解像度が一般的で、個別建物の識別が困難
3. **高さ情報の欠如**: 2D footprintのみで体積推定が不可能
4. **データソースの不統一**: 品質にばらつき

GlobalBuildingAtlasはこれらの課題を機械学習で解決しました。

---

## データセット構成

GBAは3つのコンポーネントで構成されています：

### 1. GBA.Polygon（建物ポリゴン）

建物のフットプリント（2D輪郭）を提供します。

- **形式**: GeoJSON, Shapefile
- **座標系**: WGS84 (EPSG:4326)
- **属性情報**:
  - 建物ID
  - 面積（m²）
  - データソース（OSM, Google, Microsoft等）
  - 品質スコア

### 2. GBA.Height（高さマップ）

建物の高さ情報をラスター形式で提供します。

- **形式**: GeoTIFF
- **解像度**: 3m × 3m
- **単位**: メートル（m）
- **特徴**: 光学衛星画像からの単眼深度推定により生成

### 3. GBA.LoD1（3D建物モデル）

**LoD1（Level of Detail 1）** とは、建物の3D表現における詳細度レベルの一つです。

```
LoD0: 2Dフットプリントのみ
LoD1: フットプリント + 高さ（直方体モデル） ← GBAはこれ
LoD2: 屋根形状を含む詳細モデル
LoD3: 壁面・窓・ドアの詳細
LoD4: 内部構造を含む完全モデル
```

LoD1モデルは、建物のフットプリントを高さ方向に押し出した「直方体」として表現されます。シンプルですが、体積計算や都市スケールの分析には十分な精度を持ちます。

- **形式**: GeoJSON（3D座標付き）
- **建物数**: 26.8億棟
- **カバレッジ**: 高さ情報付き建物の97%以上

---

## 技術的手法

### データソース

- **衛星画像**: PlanetScope Surface Reflectance（PSR）
- **シーン数**: 80万シーン以上
- **クラウドカバー**: 10%未満のみ使用
- **時期**: 2019年

### 処理パイプライン

GBAの生成は以下の5段階で行われます：

```
┌─────────────────┐
│ 1. im2bf        │ 衛星画像 → 建物ポリゴン抽出
│   (UPerNet +    │ 深層学習によるセグメンテーション
│    ConvNeXt)    │ 正則化・簡略化処理
└────────┬────────┘
         ↓
┌─────────────────┐
│ 2. im2bh        │ 衛星画像 → 高さマップ推定
│   (HTC-DC Net + │ 単眼深度推定モデル
│    EfficientNet)│ 不確実性定量化（TTA）
└────────┬────────┘
         ↓
┌─────────────────┐
│ 3. fuse_bf      │ 品質ベースのポリゴン融合
│                 │ OSM, Google, Microsoft等との統合
│                 │ 行政境界ごとの最適化
└────────┬────────┘
         ↓
┌─────────────────┐
│ 4. infer_height │ グローバル推論
│                 │ 不確実性定量化
│                 │ 品質フィルタリング
└────────┬────────┘
         ↓
┌─────────────────┐
│ 5. make_lod1    │ LoD1 3Dモデル生成
│                 │ ポリゴン + 高さ → 3D
└─────────────────┘
```

### 主要な深層学習モデル

#### 建物抽出（UPerNet）
- **バックボーン**: ConvNeXt-Tiny
- **タスク**: セマンティックセグメンテーション
- **後処理**: 正則化ネットワークによるポリゴン整形

#### 高さ推定（HTC-DC Net）
- **バックボーン**: EfficientNet-B5
- **手法**: Hierarchical Task-Conditioned Dense Connection Network
- **不確実性**: テスト時増強（Test-Time Augmentation）による定量化

### 品質統合戦略

GBAは生成したポリゴンと既存の公開データを品質スコアに基づいて融合します：

| データソース | 特徴 |
|-------------|------|
| OpenStreetMap | 高品質だが不完全 |
| Google Open Buildings | 広域カバレッジ |
| Microsoft Buildings | 北米・欧州に強い |
| CLSM | 中国特化 |
| GBA生成 | 完全カバレッジ |

各行政区域で最高品質のソースを基盤層として選択し、欠損部分を補助層で補完します。

---

## リポジトリ構造

[GitHub: zhu-xlab/GlobalBuildingAtlas](https://github.com/zhu-xlab/GlobalBuildingAtlas)

```
GlobalBuildingAtlas/
├── im2bf/           # 建物ポリゴン抽出・正則化・簡略化
├── im2bh/           # 単眼高さ推定（HTC-DC Net）
├── infer_height/    # グローバル推論・不確実性定量化
├── fuse_bf/         # 品質ベースのポリゴン融合
├── make_lod1/       # LoD1 3Dモデル生成
├── make_plots/      # 可視化・論文図版生成
└── README.md
```

### プログラミング言語構成

- Python: 54.3%
- HTML: 36.2%
- CSS: 4.4%
- C++: 2.7%
- JavaScript: 1.3%

---

## データアクセス方法

### 1. Web Feature Service（WFS）

GISソフトウェア（QGIS, ArcGIS）から直接アクセス可能です。

**WFS URL**:
```
https://tubvsig-so2sat-vm1.srv.mwn.de/geoserver/ows?
```

**QGISでの接続手順**:
1. レイヤ → レイヤの追加 → WFS レイヤの追加
2. 新規接続を作成し、上記URLを入力
3. レイヤを選択して追加

### 2. Webビューアー

インタラクティブな3D地図ビューアーが公開されています。

**URL**: https://tubvsig-so2sat-vm1.srv.mwn.de/

**機能**:
- ズームレベル0〜18で世界中を閲覧
- 複数の基本地図（Google Map, OpenStreetMap, CartoDB）
- 住所検索による特定地点への移動
- ズームレベル16以上で建物の高さを色分け表示
- 建物クリックで高さ情報をポップアップ表示

**事前定義された都市**:
ミュンヘン、フライブルク、和歌山、ブエノスアイレス等13都市

### 3. フルデータダウンロード

**mediaTUM**（TUMのメディア・出版サーバー）から全データをダウンロード可能です。

- **DOI**: 10.14459/2025mp1782307
- **形式**: GeoTIFF（高さマップ）, GeoJSON（ポリゴン・LoD1）

**ODbLライセンスコンポーネント**:
- **Hugging Face**: DOI: 10.57967/hf/6771

---

## 精度と評価

### 検証方法

28都市（アジア、欧州、北米、南米、オセアニア）を対象に評価。

### 評価指標

| 指標 | 説明 |
|------|------|
| IoU | 建物領域の交差比（Intersection over Union） |
| AP50poly | IoU閾値0.5でのポリゴン平均精度 |
| RMSE | 高さ・体積の二乗平均平方根誤差 |
| N-ratio | 検出建物数と真値の比率 |

### 地域別精度

#### 高さRMSE（m）

| 地域 | RMSE |
|------|------|
| オセアニア | 1.5（最良） |
| 欧州 | 4.1 |
| 北米 | 5.3 |
| アジア | 5.9 |
| 南米 | 8.9（最悪） |

#### 体積RMSE（m³/100m²）

| 地域 | RMSE |
|------|------|
| オセアニア | 46.8（最良） |
| 北米 | 135.5 |
| 欧州 | 150.9 |
| アジア | 247.7 |
| 南米 | 586.8（最悪） |

南米の精度が低い原因は、建物構造の多様性と参照データの品質に起因します。

---

## 応用分野

### 大陸別建物統計

| 大陸 | 建物数 | 総体積 |
|------|--------|--------|
| アジア | 12.2億棟 | 1.27兆m³ |
| アフリカ | 5.4億棟 | 小規模構造が多い |
| 欧州 | 4.03億棟 | - |
| 北米 | 2.95億棟 | - |

### SDGs指標としての活用

GBAデータは持続可能な開発目標の評価に有効です。

**発見**:
- 建物体積と人口に強い正の相関
- 1人あたり建物体積とGDPの相関係数: **0.85**
  - 建物面積ベース（0.76）より優れた開発指標
- フィンランドの1人あたり建物体積はギリシャの6倍

### 具体的な応用例

1. **都市化モニタリング**: スプロール化の検出
2. **エネルギー需要推定**: 建物体積から暖房・冷房需要を計算
3. **災害リスク評価**: 地震・洪水の被害シミュレーション
4. **不動産評価**: 自動建物価値推定
5. **通信インフラ計画**: 5Gアンテナ配置最適化

---

## ライセンス

### コード（GitHub）

**MIT License with Commons Clause**

MITライセンスをベースに、商用利用を制限する「Commons Clause」が付加されています。

```
許可:
- 使用、複製、修正、配布
- 非商用目的での利用

制限:
- 製品やサービスとして販売することは禁止
- 商用利用には別途許諾が必要
```

### データ

**Creative Commons Attribution-NonCommercial 4.0 (CC BY-NC 4.0)**

- 帰属表示が必要
- 非商用目的でのみ利用可能
- 商用利用には著者への連絡が必要

---

## 参考リンク

### 公式リソース

- **GitHub**: https://github.com/zhu-xlab/GlobalBuildingAtlas
- **論文（ESSD）**: https://essd.copernicus.org/articles/17/6647/2025/
- **arXiv**: https://arxiv.org/abs/2506.04106
- **Webビューアー**: https://tubvsig-so2sat-vm1.srv.mwn.de/
- **データ（mediaTUM）**: DOI: 10.14459/2025mp1782307

### ニュース記事

- [TUM公式プレスリリース](https://www.tum.de/en/news-and-events/all-news/press-releases/details/all-the-worlds-buildings-available-as-3d-models-for-the-first-time)
- [XenoSpectrum日本語記事](https://xenospectrum.com/global-building-atlas-3d-map-tum-ai/)

### 関連データカタログ

- [Google Earth Engine Community Catalog](https://gee-community-catalog.org/projects/gba/)
- [Taylor Geospatial Engine Labs](https://source.coop/tge-labs/globalbuildingatlas-lod1)

---

## 引用

```bibtex
@article{zhu2025globalbuildingatlas,
  title={GlobalBuildingAtlas: an open global and complete dataset of building
         polygons, heights and LoD1 3D models},
  author={Zhu, X. X. and Chen, S. and Zhang, F. and Shi, Y. and Wang, Y.},
  journal={Earth System Science Data},
  volume={17},
  pages={6647--6668},
  year={2025},
  doi={10.5194/essd-17-6647-2025}
}
```

---

*最終更新: 2025年12月26日*
