import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson'

/**
 * 建物の属性情報
 * GlobalBuildingAtlas WFS レスポンスの実際の構造に基づく
 */
export interface BuildingProperties {
	/** 建物の高さ（メートル） */
	height: number
	/** 地域コード（例: "JPN", "DEU"） */
	region: string
	/** OGC Feature ID */
	ogc_fid?: number
	/** データソース（例: "osm"） */
	source?: string
	/** 建物ID */
	id?: string
	/** 高さの分散 */
	var?: number
}

/**
 * 建物のGeoJSON Feature
 */
export type BuildingFeature = Feature<Polygon | MultiPolygon, BuildingProperties>

/**
 * 建物のGeoJSON FeatureCollection
 */
export type BuildingFeatureCollection = FeatureCollection<
	Polygon | MultiPolygon,
	BuildingProperties
>
