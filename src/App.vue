<script setup lang="ts">
import { ref } from 'vue'
import Attribution from './components/Attribution.vue'
import BuildingPopup from './components/BuildingPopup.vue'
import MapView from './components/MapView.vue'
import type { BuildingFeature } from './types/building'

// 選択中の建物
const selectedBuilding = ref<BuildingFeature | null>(null)
const popupPosition = ref({ x: 0, y: 0 })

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
      @building-click="handleBuildingClick"
    />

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
