import type { LngLatBounds, Map } from 'maplibre-gl'
import maplibregl from 'maplibre-gl'
import { onMounted, onUnmounted, type Ref, ref, type ShallowRef, shallowRef } from 'vue'

/**
 * MapLibre GL JS の地図スタイル設定
 */
const MAP_STYLE: maplibregl.StyleSpecification = {
	version: 8,
	sources: {
		osm: {
			type: 'raster',
			tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
			tileSize: 256,
			attribution:
				'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
		},
	},
	layers: [
		{
			id: 'osm-tiles',
			type: 'raster',
			source: 'osm',
			minzoom: 0,
			maxzoom: 19,
		},
	],
}

/**
 * 地図初期設定
 */
interface MapOptions {
	/** 初期中心座標 [lng, lat] */
	center?: [number, number]
	/** 初期ズームレベル */
	zoom?: number
	/** 初期ピッチ（傾き） */
	pitch?: number
	/** 初期方位角 */
	bearing?: number
}

/**
 * useMap composable の戻り値
 */
interface UseMapReturn {
	/** MapLibre Map インスタンス */
	map: ShallowRef<Map | null>
	/** マップ読み込み完了フラグ */
	isLoaded: Ref<boolean>
	/** 指定座標にアニメーション移動 */
	flyTo: (center: [number, number], zoom?: number) => void
	/** 現在のズームレベルを取得 */
	getZoom: () => number
	/** 現在のバウンディングボックスを取得 */
	getBounds: () => LngLatBounds | null
	/** moveend イベントコールバック登録 */
	onMoveEnd: (callback: () => void) => void
	/** zoomend イベントコールバック登録 */
	onZoomEnd: (callback: () => void) => void
	/** click イベントコールバック登録 */
	onClick: (callback: (e: maplibregl.MapMouseEvent) => void) => void
}

/**
 * MapLibre GL JS 地図管理 composable
 *
 * @param container - 地図コンテナ要素のref
 * @param options - 地図初期設定オプション
 */
export function useMap(container: Ref<HTMLElement | null>, options: MapOptions = {}): UseMapReturn {
	const map = shallowRef<Map | null>(null)
	const isLoaded = ref(false)

	const { center = [139.7, 35.7], zoom = 10, pitch = 45, bearing = 0 } = options

	const moveEndCallbacks: Array<() => void> = []
	const zoomEndCallbacks: Array<() => void> = []
	const clickCallbacks: Array<(e: maplibregl.MapMouseEvent) => void> = []

	onMounted(() => {
		if (!container.value) return

		const mapInstance = new maplibregl.Map({
			container: container.value,
			style: MAP_STYLE,
			center,
			zoom,
			pitch,
			bearing,
			maxPitch: 70,
		})

		mapInstance.addControl(new maplibregl.NavigationControl(), 'top-left')

		mapInstance.on('load', () => {
			isLoaded.value = true
		})

		mapInstance.on('moveend', () => {
			for (const callback of moveEndCallbacks) {
				callback()
			}
		})

		mapInstance.on('zoomend', () => {
			for (const callback of zoomEndCallbacks) {
				callback()
			}
		})

		mapInstance.on('click', (e) => {
			for (const callback of clickCallbacks) {
				callback(e)
			}
		})

		map.value = mapInstance
	})

	onUnmounted(() => {
		if (map.value) {
			map.value.remove()
			map.value = null
		}
	})

	const flyTo = (targetCenter: [number, number], targetZoom?: number) => {
		if (!map.value) return
		map.value.flyTo({
			center: targetCenter,
			zoom: targetZoom ?? 16,
			duration: 2000,
		})
	}

	const getZoom = (): number => {
		if (!map.value) return 0
		return map.value.getZoom()
	}

	const getBounds = (): LngLatBounds | null => {
		if (!map.value) return null
		return map.value.getBounds()
	}

	const onMoveEnd = (callback: () => void) => {
		moveEndCallbacks.push(callback)
	}

	const onZoomEnd = (callback: () => void) => {
		zoomEndCallbacks.push(callback)
	}

	const onClick = (callback: (e: maplibregl.MapMouseEvent) => void) => {
		clickCallbacks.push(callback)
	}

	return {
		map,
		isLoaded,
		flyTo,
		getZoom,
		getBounds,
		onMoveEnd,
		onZoomEnd,
		onClick,
	}
}
