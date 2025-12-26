import type { LngLatBounds, Map } from 'maplibre-gl'
import { type ShallowRef, watch } from 'vue'
import { useWFS } from './useWFS'

/**
 * 建物レイヤーの最小表示ズームレベル
 */
const MIN_ZOOM_LEVEL = 16

/**
 * 建物ソースID
 */
const BUILDING_SOURCE_ID = 'buildings'

/**
 * 建物レイヤーID
 */
const BUILDING_LAYER_ID = 'buildings-3d'

/**
 * useBuildingLayer composable の戻り値
 */
interface UseBuildingLayerReturn {
	/** 建物データを更新 */
	updateBuildings: (bounds: LngLatBounds, zoom: number) => Promise<void>
	/** レイヤーの表示/非表示を設定 */
	setVisibility: (visible: boolean) => void
	/** ローディング状態 */
	isLoading: ReturnType<typeof useWFS>['isLoading']
	/** エラー状態 */
	error: ReturnType<typeof useWFS>['error']
}

/**
 * 3D建物レイヤー管理 composable
 *
 * @param map - MapLibre Map インスタンスの ShallowRef
 */
export function useBuildingLayer(map: ShallowRef<Map | null>): UseBuildingLayerReturn {
	const { fetchBuildings, isLoading, error } = useWFS()

	/**
	 * ソースとレイヤーを初期化
	 */
	const initializeLayer = (mapInstance: Map) => {
		// ソースが存在しない場合は作成
		if (!mapInstance.getSource(BUILDING_SOURCE_ID)) {
			mapInstance.addSource(BUILDING_SOURCE_ID, {
				type: 'geojson',
				data: { type: 'FeatureCollection', features: [] },
			})
		}

		// レイヤーが存在しない場合は作成
		if (!mapInstance.getLayer(BUILDING_LAYER_ID)) {
			mapInstance.addLayer({
				id: BUILDING_LAYER_ID,
				type: 'fill-extrusion',
				source: BUILDING_SOURCE_ID,
				paint: {
					'fill-extrusion-color': [
						'interpolate',
						['linear'],
						['get', 'height'],
						0,
						'#d4e4ed',
						20,
						'#7fb3d5',
						50,
						'#3498db',
						100,
						'#2c3e50',
					],
					'fill-extrusion-height': ['get', 'height'],
					'fill-extrusion-base': 0,
					'fill-extrusion-opacity': 0.8,
				},
			})
		}
	}

	/**
	 * 建物データを更新
	 */
	const updateBuildings = async (bounds: LngLatBounds, zoom: number): Promise<void> => {
		const mapInstance = map.value
		if (!mapInstance) return

		// ズームレベルが低い場合は更新しない
		if (zoom < MIN_ZOOM_LEVEL) {
			// データをクリア
			const source = mapInstance.getSource(BUILDING_SOURCE_ID) as
				| maplibregl.GeoJSONSource
				| undefined
			if (source) {
				source.setData({ type: 'FeatureCollection', features: [] })
			}
			return
		}

		// レイヤーを初期化
		initializeLayer(mapInstance)

		// データを取得して更新
		const data = await fetchBuildings(bounds)
		const source = mapInstance.getSource(BUILDING_SOURCE_ID) as maplibregl.GeoJSONSource | undefined
		if (source) {
			source.setData(data)
		}
	}

	/**
	 * レイヤーの表示/非表示を設定
	 */
	const setVisibility = (visible: boolean) => {
		const mapInstance = map.value
		if (!mapInstance) return

		const layer = mapInstance.getLayer(BUILDING_LAYER_ID)
		if (layer) {
			mapInstance.setLayoutProperty(BUILDING_LAYER_ID, 'visibility', visible ? 'visible' : 'none')
		}
	}

	// マップ変更時にレイヤーを初期化
	watch(
		() => map.value,
		(mapInstance) => {
			if (mapInstance?.isStyleLoaded()) {
				initializeLayer(mapInstance)
			}
		}
	)

	return {
		updateBuildings,
		setVisibility,
		isLoading,
		error,
	}
}
