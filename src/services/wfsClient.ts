import type { BuildingFeatureCollection } from '../types/building'

/**
 * GlobalBuildingAtlas WFS API ベースURL
 */
const WFS_BASE_URL = 'https://tubvsig-so2sat-vm1.srv.mwn.de/geoserver/ows'

/**
 * デフォルトのフィーチャータイプ名
 * GetCapabilitiesで確認: global3D:lod1_global
 */
const DEFAULT_TYPE_NAME = 'global3D:lod1_global'

/**
 * リクエストタイムアウト（ミリ秒）
 */
const REQUEST_TIMEOUT = 30000

/**
 * WFSクライアントエラー
 */
export class WFSClientError extends Error {
	constructor(
		message: string,
		public readonly code: string,
		public readonly cause?: unknown
	) {
		super(message)
		this.name = 'WFSClientError'
	}
}

/**
 * WFS GetFeature リクエストを実行して建物データを取得
 *
 * @param bbox - バウンディングボックス文字列 "minLng,minLat,maxLng,maxLat"
 * @param typeName - フィーチャータイプ名（デフォルト: gba:LoD1）
 * @param count - 取得件数上限（オプション）
 * @returns GeoJSON FeatureCollection
 */
export async function getFeatures(
	bbox: string,
	typeName: string = DEFAULT_TYPE_NAME,
	count?: number
): Promise<BuildingFeatureCollection> {
	const params = new URLSearchParams({
		service: 'WFS',
		version: '2.0.0',
		request: 'GetFeature',
		typeName,
		outputFormat: 'application/json',
		srsName: 'EPSG:4326',
		bbox: `${bbox},EPSG:4326`,
	})

	if (count !== undefined) {
		params.set('count', count.toString())
	}

	const url = `${WFS_BASE_URL}?${params.toString()}`

	const controller = new AbortController()
	const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)

	try {
		const response = await fetch(url, {
			method: 'GET',
			headers: {
				Accept: 'application/json',
			},
			signal: controller.signal,
		})

		if (!response.ok) {
			throw new WFSClientError(
				`WFS request failed: ${response.status} ${response.statusText}`,
				'HTTP_ERROR'
			)
		}

		const data = (await response.json()) as BuildingFeatureCollection

		// GeoJSON FeatureCollection の基本検証
		if (data.type !== 'FeatureCollection') {
			throw new WFSClientError('Invalid response: expected FeatureCollection', 'INVALID_RESPONSE')
		}

		return data
	} catch (error) {
		if (error instanceof WFSClientError) {
			throw error
		}

		if (error instanceof DOMException && error.name === 'AbortError') {
			throw new WFSClientError('Request timeout', 'TIMEOUT', error)
		}

		throw new WFSClientError(
			'Network error occurred',
			'NETWORK_ERROR',
			error instanceof Error ? error : new Error(String(error))
		)
	} finally {
		clearTimeout(timeoutId)
	}
}

/**
 * WFSクライアント
 */
export const wfsClient = {
	getFeatures,
	WFS_BASE_URL,
	DEFAULT_TYPE_NAME,
}

export default wfsClient
