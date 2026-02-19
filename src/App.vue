<script setup lang="ts">
import { ref } from 'vue'
import Attribution from './components/Attribution.vue'
import BuildingPopup from './components/BuildingPopup.vue'
import CitySelector from './components/CitySelector.vue'
import MapView from './components/MapView.vue'
import type { City } from './constants/cities'
import type { BuildingFeature } from './types/building'

// MapView への参照
const mapViewRef = ref<InstanceType<typeof MapView> | null>(null)

// 選択中の建物
const selectedBuilding = ref<BuildingFeature | null>(null)
const popupPosition = ref({ x: 0, y: 0 })

// 都市選択ハンドラ
const handleCitySelect = (city: City) => {
	mapViewRef.value?.flyTo(city.center, city.zoom)
	selectedBuilding.value = null
}

// 建物クリックハンドラ
const handleBuildingClick = (feature: BuildingFeature, position: { x: number; y: number }) => {
	selectedBuilding.value = feature
	popupPosition.value = position
}

// ポップアップ閉じるハンドラ
const handlePopupClose = () => {
	selectedBuilding.value = null
}
</script>

<template>
  <div class="app">
    <!-- 3D地図 -->
    <MapView
      ref="mapViewRef"
      @building-click="handleBuildingClick"
    />

    <!-- 都市選択 -->
    <CitySelector @city-select="handleCitySelect" />

    <!-- 建物情報ポップアップ -->
    <BuildingPopup
      :feature="selectedBuilding"
      :position="popupPosition"
      @close="handlePopupClose"
    />

    <!-- 帰属表示 -->
    <Attribution />
  </div>
</template>

<style scoped>
.app {
  width: 100%;
  height: 100%;
  position: relative;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
</style>
