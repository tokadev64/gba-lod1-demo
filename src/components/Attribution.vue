<script setup lang="ts">
/**
 * 帰属表示コンポーネント
 *
 * GlobalBuildingAtlas: MIT with Commons Clause (商用利用禁止)
 * https://github.com/zhu-xlab/GlobalBuildingAtlas
 *
 * 引用論文:
 * Zhu, X. X. et al. (2025). GlobalBuildingAtlas: an open global and complete
 * dataset of building polygons, heights and LoD1 3D models.
 * Earth System Science Data, 17(12), 6647-6668.
 * DOI: 10.5194/essd-17-6647-2025
 */
</script>

<template>
  <div class="attribution">
    <div class="attribution-content">
      <span class="data-source">
        Data:
        <a
          href="https://github.com/zhu-xlab/GlobalBuildingAtlas"
          target="_blank"
          rel="noopener noreferrer"
          title="GlobalBuildingAtlas - GitHub"
        >
          GlobalBuildingAtlas
        </a>
        <span class="license-badge">(MIT with Commons Clause)</span>
      </span>
      <span class="separator">|</span>
      <span class="map-source">
        Map: ©
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
        >OpenStreetMap</a> contributors
      </span>
      <span class="separator">|</span>
      <span class="license-note">Non-commercial use only</span>
    </div>
  </div>
</template>

<style scoped>
.attribution {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(255, 255, 255, 0.9);
  padding: 6px 12px;
  font-size: 11px;
  color: #333;
  z-index: 150;
}

.attribution-content {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.separator {
  color: #999;
  margin: 0 4px;
}

.attribution a {
  color: #3498db;
  text-decoration: none;
}

.attribution a:hover {
  text-decoration: underline;
}

.license-badge {
  color: #666;
  font-size: 10px;
}

.license-note {
  color: #e74c3c;
  font-weight: 500;
}

@media (max-width: 600px) {
  .attribution {
    font-size: 10px;
    padding: 4px 8px;
  }

  .separator {
    display: none;
  }

  .attribution-content {
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
  }
}
</style>
