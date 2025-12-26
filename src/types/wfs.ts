import type { BuildingFeatureCollection } from './building'

/**
 * WFS GetFeature リクエストパラメータ
 */
export interface WFSGetFeatureParams {
	/** サービスタイプ（固定: WFS） */
	service: 'WFS'
	/** WFSバージョン */
	version: '2.0.0'
	/** リクエストタイプ（固定: GetFeature） */
	request: 'GetFeature'
	/** フィーチャータイプ名 */
	typeName: string
	/** 出力フォーマット */
	outputFormat: 'application/json'
	/** 座標参照系 */
	srsName: 'EPSG:4326'
	/** バウンディングボックス（minLng,minLat,maxLng,maxLat） */
	bbox?: string
	/** 取得件数上限 */
	count?: number
}

/**
 * WFS GetFeature レスポンス
 * GlobalBuildingAtlas からの応答は GeoJSON FeatureCollection 形式
 */
export type WFSResponse = BuildingFeatureCollection

/**
 * WFSエラーレスポンス
 */
export interface WFSError {
	/** エラーコード */
	code: string
	/** エラーメッセージ */
	message: string
}

/**
 * WFS レイヤー情報
 */
export interface WFSLayerInfo {
	/** レイヤー名 */
	name: string
	/** 表示名 */
	title: string
	/** 説明 */
	abstract?: string
}
