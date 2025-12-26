import type { LngLatBounds } from 'maplibre-gl'
import { type Ref, ref } from 'vue'
import { getFeatures, WFSClientError } from '../services/wfsClient'
import type { BuildingFeatureCollection } from '../types/building'

/**
 * useWFS composable の戻り値
 */
interface UseWFSReturn {
	/** 建物データを取得 */
	fetchBuildings: (bounds: LngLatBounds) => Promise<BuildingFeatureCollection>
	/** ローディング状態 */
	isLoading: Ref<boolean>
	/** エラー状態 */
	error: Ref<Error | null>
	/** エラーをクリア */
	clearError: () => void
}

/**
 * LngLatBounds を WFS bbox 文字列に変換
 */
function boundsToBbox(bounds: LngLatBounds): string {
	const sw = bounds.getSouthWest()
	const ne = bounds.getNorthEast()
	return `${sw.lng},${sw.lat},${ne.lng},${ne.lat}`
}

/**
 * WFS データ取得 composable
 */
export function useWFS(): UseWFSReturn {
	const isLoading = ref(false)
	const error = ref<Error | null>(null)

	// リクエストIDで競合状態を管理
	let currentRequestId = 0

	const fetchBuildings = async (bounds: LngLatBounds): Promise<BuildingFeatureCollection> => {
		const requestId = ++currentRequestId
		isLoading.value = true
		error.value = null

		try {
			const bbox = boundsToBbox(bounds)
			const data = await getFeatures(bbox)

			// 古いリクエストの結果は無視
			if (requestId !== currentRequestId) {
				return { type: 'FeatureCollection', features: [] }
			}

			return data
		} catch (e) {
			// 古いリクエストのエラーは無視
			if (requestId !== currentRequestId) {
				return { type: 'FeatureCollection', features: [] }
			}

			if (e instanceof WFSClientError) {
				error.value = e
			} else {
				error.value = e instanceof Error ? e : new Error(String(e))
			}
			return { type: 'FeatureCollection', features: [] }
		} finally {
			if (requestId === currentRequestId) {
				isLoading.value = false
			}
		}
	}

	const clearError = () => {
		error.value = null
	}

	return {
		fetchBuildings,
		isLoading,
		error,
		clearError,
	}
}
