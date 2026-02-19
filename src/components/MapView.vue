<script setup lang="ts">
import type { MapMouseEvent } from 'maplibre-gl'
import { ref, watch } from 'vue'
import { useBuildingLayer } from '../composables/useBuildingLayer'
import { useMap } from '../composables/useMap'
import type { BuildingFeature } from '../types/building'

/**
 * Props
 */
interface Props {
	initialCenter?: [number, number]
	initialZoom?: number
}

const props = withDefaults(defineProps<Props>(), {
	initialCenter: () => [141.3508, 43.0687], // JR札幌駅
	initialZoom: 16,
})

/**
 * Emits
 */
const emit = defineEmits<{
	'building-click': [feature: BuildingFeature, position: { x: number; y: number }]
	'map-move': [center: [number, number], zoom: number]
}>()

// 地図コンテナ
const mapContainer = ref<HTMLElement | null>(null)

// 地図インスタンス
const { map, isLoaded, flyTo, getZoom, getBounds, onMoveEnd, onZoomEnd, onClick } = useMap(
	mapContainer,
	{
		center: props.initialCenter,
		zoom: props.initialZoom,
	}
)

// 建物レイヤー
const { updateBuildings, isLoading, error } = useBuildingLayer(map)

// ズームレベル状態
const currentZoom = ref(props.initialZoom)
const canShowBuildings = ref(props.initialZoom >= 16)

// デバウンスタイマー
let debounceTimer: ReturnType<typeof setTimeout> | null = null

/**
 * デバウンス付き建物更新
 * 地図移動中の過剰なAPIリクエストを防止
 */
const debouncedUpdateBuildings = (bounds: ReturnType<typeof getBounds>, zoom: number) => {
	if (debounceTimer) {
		clearTimeout(debounceTimer)
	}
	debounceTimer = setTimeout(() => {
		if (bounds && zoom >= 16) {
			updateBuildings(bounds, zoom)
		}
	}, 300) // 300ms 待機
}

// 建物更新の共通処理
const handleMapUpdate = () => {
	const bounds = getBounds()
	const zoom = getZoom()
	currentZoom.value = zoom
	canShowBuildings.value = zoom >= 16

	if (bounds) {
		const center = map.value?.getCenter()
		if (center) {
			emit('map-move', [center.lng, center.lat], zoom)
		}
		// デバウンス付きで建物を更新
		debouncedUpdateBuildings(bounds, zoom)
	}
}

// 地図読み込み後に建物を更新
watch(isLoaded, (loaded) => {
	if (loaded) {
		handleMapUpdate()
	}
})

// 地図移動時に建物を更新
onMoveEnd(handleMapUpdate)

// ズーム変更時に建物を更新
onZoomEnd(handleMapUpdate)

// 親コンポーネントに公開
defineExpose({ flyTo })

// 建物クリック
onClick((e: MapMouseEvent) => {
	if (!map.value) return

	const features = map.value.queryRenderedFeatures(e.point, {
		layers: ['buildings-3d'],
	})

	if (features.length > 0) {
		const feature = features[0] as unknown as BuildingFeature
		emit('building-click', feature, { x: e.point.x, y: e.point.y })
	}
})
</script>

<template>
  <div class="map-wrapper">
    <div ref="mapContainer" class="map-container" />

    <!-- ズームインジケーター（左上） -->
    <div class="zoom-indicator" :class="{ 'zoom-active': canShowBuildings }">
      <span class="zoom-label">Zoom</span>
      <span class="zoom-value">{{ currentZoom.toFixed(1) }}</span>
      <span v-if="!canShowBuildings" class="zoom-hint">16+ で建物表示</span>
    </div>

    <!-- ローディング -->
    <div v-if="isLoading" class="loading-indicator">
      建物データを読み込み中...
    </div>

    <!-- エラー -->
    <div v-if="error" class="error-message">
      {{ error.message }}
    </div>
  </div>
</template>

<style scoped>
.map-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
}

.map-container {
  width: 100%;
  height: 100%;
}

.zoom-indicator {
  position: absolute;
  top: 10px;
  left: 50px;
  background: rgba(0, 0, 0, 0.7);
  color: #999;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s ease;
}

.zoom-indicator.zoom-active {
  background: rgba(39, 174, 96, 0.9);
  color: white;
}

.zoom-label {
  font-weight: 500;
  opacity: 0.8;
}

.zoom-value {
  font-weight: 700;
  font-size: 14px;
  color: white;
}

.zoom-hint {
  font-size: 10px;
  opacity: 0.7;
  border-left: 1px solid rgba(255, 255, 255, 0.3);
  padding-left: 8px;
}

.loading-indicator {
  position: absolute;
  bottom: 60px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(52, 152, 219, 0.9);
  color: white;
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 12px;
  z-index: 100;
}

.error-message {
  position: absolute;
  bottom: 60px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(231, 76, 60, 0.9);
  color: white;
  padding: 8px 16px;
  border-radius: 4px;
  font-size: 12px;
  z-index: 100;
}
</style>
