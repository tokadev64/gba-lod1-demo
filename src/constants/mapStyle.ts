import type { StyleSpecification } from 'maplibre-gl'

/**
 * MapLibre GL JS の地図スタイル設定
 *
 * ベースマップ: OpenStreetMap ラスタタイル
 */
export const MAP_STYLE: StyleSpecification = {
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
