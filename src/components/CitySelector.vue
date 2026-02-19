<script setup lang="ts">
import { ref } from 'vue'
import { CITIES, type City } from '../constants/cities'

const emit = defineEmits<{
	'city-select': [city: City]
}>()

const selectedIndex = ref<string>('')

const handleChange = (event: Event) => {
	const target = event.target as HTMLSelectElement
	const index = Number(target.value)
	if (!Number.isNaN(index) && CITIES[index]) {
		emit('city-select', CITIES[index])
	}
}
</script>

<template>
  <div class="city-selector">
    <select
      v-model="selectedIndex"
      aria-label="都市を選択"
      @change="handleChange"
    >
      <option value="" disabled>都市を選択</option>
      <option
        v-for="(city, index) in CITIES"
        :key="city.name"
        :value="index"
      >
        {{ city.nameJa }} ({{ city.name }})
      </option>
    </select>
  </div>
</template>

<style scoped>
.city-selector {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 100;
}

.city-selector select {
  padding: 8px 12px;
  border-radius: 6px;
  border: none;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  font-size: 14px;
  cursor: pointer;
  outline: none;
  min-width: 180px;
}

.city-selector select:hover {
  background: rgba(0, 0, 0, 0.85);
}

.city-selector select option {
  background: #333;
  color: white;
}

@media (max-width: 600px) {
  .city-selector {
    top: 8px;
    right: 8px;
  }

  .city-selector select {
    font-size: 12px;
    padding: 6px 10px;
    min-width: 150px;
  }
}
</style>
