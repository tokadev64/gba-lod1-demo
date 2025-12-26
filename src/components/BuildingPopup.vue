<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { type AddressInfo, reverseGeocode } from '../services/geocodeClient'
import type { BuildingFeature } from '../types/building'

/**
 * Props
 */
interface Props {
	feature: BuildingFeature | null
	position: { x: number; y: number }
}

const props = defineProps<Props>()

// feature 変更時のタイムスタンプ（外部クリック誤検出防止）
let featureSetTime = 0

// 住所情報
const addressInfo = ref<AddressInfo | null>(null)
const isLoadingAddress = ref(false)

/**
 * ジオメトリの中心座標を取得
 */
const getFeatureCenter = (feature: BuildingFeature): [number, number] | null => {
	const geometry = feature.geometry
	if (!geometry) return null

	// MultiPolygon または Polygon の最初の座標から中心を計算
	let coords: number[][][]
	if (geometry.type === 'MultiPolygon') {
		coords = geometry.coordinates[0]
	} else if (geometry.type === 'Polygon') {
		coords = geometry.coordinates
	} else {
		return null
	}

	// 外側リングの座標から中心を計算
	const ring = coords[0]
	if (!ring || ring.length === 0) return null

	let sumLng = 0
	let sumLat = 0
	for (const coord of ring) {
		sumLng += coord[0]
		sumLat += coord[1]
	}
	return [sumLng / ring.length, sumLat / ring.length]
}

// feature 変更時に住所を取得
watch(
	() => props.feature,
	async (newFeature) => {
		if (newFeature) {
			featureSetTime = Date.now()
			addressInfo.value = null
			isLoadingAddress.value = true

			const center = getFeatureCenter(newFeature)
			if (center) {
				const [lng, lat] = center
				addressInfo.value = await reverseGeocode(lat, lng)
			}
			isLoadingAddress.value = false
		} else {
			addressInfo.value = null
		}
	},
	{ immediate: true }
)

/**
 * Emits
 */
const emit = defineEmits<{
	close: []
}>()

// ポップアップ要素
const popupRef = ref<HTMLElement | null>(null)

// 調整済みの位置
const adjustedPosition = computed(() => {
	if (!props.feature) return { left: '0px', top: '0px' }

	const padding = 20
	const popupWidth = 240
	const popupHeight = 120

	let x = props.position.x + 10
	let y = props.position.y + 10

	// 右端での調整
	if (x + popupWidth + padding > window.innerWidth) {
		x = props.position.x - popupWidth - 10
	}

	// 下端での調整
	if (y + popupHeight + padding > window.innerHeight) {
		y = props.position.y - popupHeight - 10
	}

	return {
		left: `${x}px`,
		top: `${y}px`,
	}
})

// 高さのフォーマット
const formattedHeight = computed(() => {
	if (!props.feature?.properties?.height) return '不明'
	return `${props.feature.properties.height.toFixed(1)} m`
})

// 地域（住所情報があれば詳細表示）
const locationText = computed(() => {
	if (addressInfo.value) {
		const parts: string[] = []
		if (addressInfo.value.neighbourhood) parts.push(addressInfo.value.neighbourhood)
		if (addressInfo.value.city) parts.push(addressInfo.value.city)
		if (addressInfo.value.state) parts.push(addressInfo.value.state)
		if (parts.length > 0) return parts.join(', ')
	}
	// フォールバック: region コード
	return props.feature?.properties?.region || '不明'
})

// 建物名
const buildingName = computed(() => {
	return addressInfo.value?.buildingName || null
})

// ポップアップ外クリックで閉じる
const handleOutsideClick = (event: MouseEvent) => {
	// feature セット直後のクリックは無視（同一クリックイベントの伝播防止）
	const timeSinceSet = Date.now() - featureSetTime
	if (timeSinceSet < 200) {
		return
	}

	if (popupRef.value && !popupRef.value.contains(event.target as Node)) {
		emit('close')
	}
}

onMounted(() => {
	// 少し遅延させてイベント登録（クリックイベントとの競合回避）
	setTimeout(() => {
		document.addEventListener('click', handleOutsideClick)
	}, 100)
})

onUnmounted(() => {
	document.removeEventListener('click', handleOutsideClick)
})
</script>

<template>
  <Transition name="fade">
    <div
      v-if="feature"
      ref="popupRef"
      class="building-popup"
      :style="adjustedPosition"
    >
      <button class="close-button" @click="emit('close')" aria-label="閉じる">
        ×
      </button>
      <h3 class="popup-title">
        {{ buildingName || '建物情報' }}
      </h3>
      <dl class="popup-content">
        <dt>高さ</dt>
        <dd>{{ formattedHeight }}</dd>
        <dt>所在地</dt>
        <dd>
          <span v-if="isLoadingAddress" class="loading-text">取得中...</span>
          <span v-else>{{ locationText }}</span>
        </dd>
      </dl>
    </div>
  </Transition>
</template>

<style scoped>
.building-popup {
  position: fixed;
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
  padding: 16px;
  min-width: 200px;
  z-index: 300;
}

.close-button {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  border: none;
  background: rgba(255, 255, 255, 0.95);
  font-size: 18px;
  color: #666;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
  z-index: 10;
}

.close-button:hover {
  background: #f0f0f0;
  color: #333;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.popup-title {
  margin: 0 0 12px 0;
  padding-right: 36px;
  font-size: 14px;
  font-weight: 600;
  color: #2c3e50;
  padding-bottom: 8px;
  border-bottom: 1px solid #eee;
  word-break: break-word;
}

.popup-content {
  margin: 0;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 12px;
}

.popup-content dt {
  font-size: 12px;
  color: #666;
  font-weight: 500;
}

.popup-content dd {
  font-size: 14px;
  color: #333;
  margin: 0;
  font-weight: 600;
}

.loading-text {
  color: #999;
  font-style: italic;
  font-weight: 400;
}

/* トランジション */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
